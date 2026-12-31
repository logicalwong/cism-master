import { GoogleGenAI } from '@google/genai';
import { extractInteractionText } from '@/lib/gemini';

export type AiProvider = 'openrouter' | 'gemini' | 'none';

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiCallOptions {
  systemInstruction: string;
  messages: AiChatMessage[];
  temperature?: number;
  maxOutputTokens?: number;
  jsonMode?: boolean;
  jsonSchema?: Record<string, unknown>;
  previousInteractionId?: string;
}

export interface AiCallResult {
  text: string;
  provider: Exclude<AiProvider, 'none'>;
  model: string;
  interactionId?: string;
}

const DEFAULT_OPENROUTER_MODEL = process.env.OPENROUTER_MODEL?.trim() || 'openrouter/free';
const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-helium';

// Verified fast, active OpenRouter free models (used when OPENROUTER_MODEL is openrouter/free or :free)
const VERIFIED_FREE_MODELS = [
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'z-ai/glm-5.3:free',
  'google/gemma-4-26b-a4b-it:free',
  'openrouter/free',
];

function hasValidKey(val: string | undefined): boolean {
  const trimmed = val?.trim();
  return Boolean(trimmed && !trimmed.startsWith('your-'));
}

export function getActiveAiStatus(): {
  configured: boolean;
  provider: AiProvider;
  model: string;
} {
  if (hasValidKey(process.env.OPENROUTER_API_KEY)) {
    return {
      configured: true,
      provider: 'openrouter',
      model: DEFAULT_OPENROUTER_MODEL,
    };
  }
  if (hasValidKey(process.env.GEMINI_API_KEY)) {
    return {
      configured: true,
      provider: 'gemini',
      model: DEFAULT_GEMINI_MODEL,
    };
  }
  return {
    configured: false,
    provider: 'none',
    model: DEFAULT_OPENROUTER_MODEL,
  };
}

interface OpenRouterPayload {
  choices?: Array<{
    finish_reason?: string;
    message?: {
      content?: string | Array<{ type?: string; text?: string }> | null;
      reasoning?: string | null;
    };
  }>;
  model?: string;
  error?: { message?: string; code?: number | string };
}

function extractOpenRouterText(payload: OpenRouterPayload | null): string {
  const rawContent = payload?.choices?.[0]?.message?.content;
  if (typeof rawContent === 'string' && rawContent.trim()) {
    return rawContent.trim();
  }
  if (Array.isArray(rawContent)) {
    const joined = rawContent
      .map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join('\n')
      .trim();
    if (joined) return joined;
  }
  return '';
}

async function callSingleOpenRouterModel(
  apiKey: string,
  model: string,
  opts: AiCallOptions,
  useJsonFormat: boolean
): Promise<{ text: string; model: string; retryableError?: string }> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const maxTokens = Math.max(opts.maxOutputTokens ?? 1200, 1800);

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: opts.systemInstruction },
      ...opts.messages.map((m) => ({ role: m.role, content: m.content })),
    ],
    temperature: opts.temperature ?? 0.4,
    max_tokens: maxTokens,
  };

  if (useJsonFormat && opts.jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  let res: Response;
  try {
    res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(35000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': appUrl,
        'X-Title': 'CISM Master - Daily Revision Studio',
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Request timed out';
    return { text: '', model, retryableError: `${model}: ${msg}` };
  }

  const payload = (await res.json().catch(() => null)) as OpenRouterPayload | null;

  if (!res.ok) {
    const errMsg = payload?.error?.message || `OpenRouter HTTP ${res.status}`;
    // Retry without response_format if this specific upstream model rejects json_object
    if (res.status === 400 && useJsonFormat && opts.jsonMode) {
      return callSingleOpenRouterModel(apiKey, model, opts, false);
    }
    // Auth / billing errors should surface directly
    if (res.status === 401 || res.status === 402 || res.status === 403) {
      throw new Error(errMsg);
    }
    return { text: '', model, retryableError: `${model}: ${errMsg}` };
  }

  const text = extractOpenRouterText(payload);
  if (!text) {
    const finishReason = payload?.choices?.[0]?.finish_reason || 'empty';
    return {
      text: '',
      model: payload?.model || model,
      retryableError: `${payload?.model || model} returned empty content (${finishReason})`,
    };
  }

  return {
    text,
    model: payload?.model || model,
  };
}

async function callOpenRouter(opts: AiCallOptions): Promise<AiCallResult> {
  const apiKey = process.env.OPENROUTER_API_KEY!.trim();
  const primary = DEFAULT_OPENROUTER_MODEL;

  let candidates: string[];
  if (primary === 'openrouter/free') {
    // Prefer verified fast free models before falling back to openrouter/free auto-router
    candidates = [...VERIFIED_FREE_MODELS];
  } else if (primary.endsWith(':free')) {
    candidates = [...new Set([primary, ...VERIFIED_FREE_MODELS])];
  } else {
    candidates = [primary];
  }

  let lastErr = 'OpenRouter returned an empty response. Please try again.';

  for (const candidate of candidates) {
    const attempt = await callSingleOpenRouterModel(apiKey, candidate, opts, true);
    if (attempt.text) {
      return {
        text: attempt.text,
        provider: 'openrouter',
        model: attempt.model,
      };
    }
    if (attempt.retryableError) {
      lastErr = attempt.retryableError;
    }
  }

  throw new Error(`${lastErr}. Please try again in a few seconds.`);
}

async function callGeminiDirect(opts: AiCallOptions): Promise<AiCallResult> {
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const ai = new GoogleGenAI({ apiKey });
  const latestUserText = opts.messages[opts.messages.length - 1]?.content || '';

  const interaction = await ai.interactions.create({
    model: DEFAULT_GEMINI_MODEL,
    system_instruction: opts.systemInstruction,
    input: latestUserText,
    ...(opts.previousInteractionId
      ? { previous_interaction_id: opts.previousInteractionId }
      : {}),
    ...(opts.jsonMode && opts.jsonSchema
      ? {
          response_mime_type: 'application/json',
          response_format: opts.jsonSchema,
        }
      : {}),
    generation_config: {
      temperature: opts.temperature ?? 0.4,
      max_output_tokens: opts.maxOutputTokens ?? 1200,
    },
  });

  const text = extractInteractionText(interaction);
  if (!text) {
    throw new Error('Gemini returned an empty response. Please try again.');
  }

  return {
    text,
    provider: 'gemini',
    model: DEFAULT_GEMINI_MODEL,
    interactionId: interaction.id,
  };
}

export async function runAiCompletion(opts: AiCallOptions): Promise<AiCallResult> {
  const status = getActiveAiStatus();
  if (status.provider === 'openrouter') {
    return callOpenRouter(opts);
  }
  if (status.provider === 'gemini') {
    return callGeminiDirect(opts);
  }
  throw new Error('MISSING_API_KEY');
}
