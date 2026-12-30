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

async function callOpenRouter(opts: AiCallOptions): Promise<AiCallResult> {
  const apiKey = process.env.OPENROUTER_API_KEY!.trim();
  const model = DEFAULT_OPENROUTER_MODEL;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: opts.systemInstruction },
      ...opts.messages.map((m) => ({ role: m.role, content: m.content })),
    ],
    temperature: opts.temperature ?? 0.4,
    max_tokens: opts.maxOutputTokens ?? 900,
  };

  if (opts.jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': appUrl,
      'X-Title': 'CISM Master - Daily Revision Studio',
    },
    body: JSON.stringify(body),
  });

  const payload = (await res.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>;
    model?: string;
    error?: { message?: string };
  } | null;

  if (!res.ok) {
    const errMsg = payload?.error?.message || `OpenRouter error (HTTP ${res.status})`;
    throw new Error(errMsg);
  }

  const rawContent = payload?.choices?.[0]?.message?.content;
  let text = '';
  if (typeof rawContent === 'string') {
    text = rawContent.trim();
  } else if (Array.isArray(rawContent)) {
    text = rawContent
      .map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join('\n')
      .trim();
  }

  if (!text) {
    throw new Error('OpenRouter returned an empty response. Please try again.');
  }

  return {
    text,
    provider: 'openrouter',
    model: payload?.model || model,
  };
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
      max_output_tokens: opts.maxOutputTokens ?? 900,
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
