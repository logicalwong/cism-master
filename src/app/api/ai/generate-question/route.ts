import { NextResponse } from 'next/server';
import { z } from 'zod';
import { DOMAINS } from '@/data/domains';
import { getActiveAiStatus, runAiCompletion } from '@/lib/ai';
import { checkRateLimit, getClientIdentifier } from '@/lib/gemini';
import type { CismQuestion, DomainId } from '@/types/cism';

const GenerateRequestSchema = z.object({
  domain: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  topic: z.string().max(120).optional(),
  difficulty: z.enum(['standard', 'hard']).default('hard'),
  focusNote: z.string().max(300).optional(),
});

const GeneratedQuestionSchema = z.object({
  topic: z.string().min(2).max(100),
  q: z.string().min(25).max(1200),
  options: z.tuple([z.string().min(3), z.string().min(3), z.string().min(3), z.string().min(3)]),
  answer: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  whyRight: z.string().min(15).max(900),
  whyWrong: z.tuple([z.string().min(8), z.string().min(8), z.string().min(8)]),
});

const JSON_SCHEMA = {
  type: 'object',
  properties: {
    topic: { type: 'string', description: 'Concise 2-4 word CISM sub-topic' },
    q: {
      type: 'string',
      description:
        'Realistic enterprise CISM scenario question ending with a clear managerial qualifier (FIRST, BEST, MOST, PRIMARY)',
    },
    options: {
      type: 'array',
      items: { type: 'string' },
      minItems: 4,
      maxItems: 4,
      description: 'Exactly 4 plausible answer choices (A, B, C, D)',
    },
    answer: {
      type: 'integer',
      minimum: 0,
      maximum: 3,
      description: '0-based index of the single best CISM managerial option',
    },
    whyRight: {
      type: 'string',
      description: 'Concise CISM manager-mindset explanation for why the correct option wins',
    },
    whyWrong: {
      type: 'array',
      items: { type: 'string' },
      minItems: 3,
      maxItems: 3,
      description:
        'Exactly 3 explanations corresponding in order to the 3 incorrect options (excluding the answer index)',
    },
  },
  required: ['topic', 'q', 'options', 'answer', 'whyRight', 'whyWrong'],
};

const SYSTEM_INSTRUCTION = `You author 100% original, exam-grade ISACA CISM practice questions aligned to the Nov 3, 2026 CISM Exam Content Outline.
Write realistic managerial scenarios with plausible distractors (including tempting technical "Doer Trap" options).
Return ONLY a single raw JSON object (no markdown fences, no extra prose) with these exact keys:
{
  "topic": "2-4 word sub-topic",
  "q": "Enterprise scenario question ending with FIRST/BEST/MOST/PRIMARY",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "answer": 0,
  "whyRight": "Why the correct option wins from a CISM manager perspective",
  "whyWrong": ["Why 1st incorrect option is wrong", "Why 2nd incorrect option is wrong", "Why 3rd incorrect option is wrong"]
}
Ensure whyWrong contains EXACTLY 3 entries corresponding in exact index order to the 3 options that are NOT answer.`;

export const maxDuration = 60;

export async function POST(request: Request) {
  const rate = checkRateLimit(`genq:${getClientIdentifier(request)}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Please try again in ${rate.retryAfterSecs}s.` },
      { status: 429 }
    );
  }

  if (!getActiveAiStatus().configured) {
    return NextResponse.json(
      {
        error:
          'No AI API key configured yet. Add OPENROUTER_API_KEY (or GEMINI_API_KEY) to .env.local and restart the dev server.',
        code: 'MISSING_API_KEY',
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = GenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid generator options.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { domain, topic, difficulty, focusNote } = parsed.data;
  const meta = DOMAINS[domain as DomainId];
  const preferredSlot = Math.floor(Math.random() * 4);

  const prompt = [
    `Create 1 original, ${difficulty === 'hard' ? 'challenging exam-hard' : 'standard exam-level'} CISM multiple-choice question for ${meta.full} (${meta.weightLabel}).`,
    topic?.trim() ? `Target sub-topic: ${topic.trim()}` : 'Pick a high-yield 2026 CISM sub-topic.',
    focusNote?.trim() ? `Additional focus: ${focusNote.trim()}` : '',
    `Place the correct option at index ${preferredSlot} (0=A, 1=B, 2=C, 3=D) and make all 3 distractors realistic.`,
    `Return ONLY valid JSON matching the required keys.`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const result = await runAiCompletion({
      systemInstruction: SYSTEM_INSTRUCTION,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      maxOutputTokens: 1000,
      jsonMode: true,
      jsonSchema: JSON_SCHEMA,
    });

    const cleaned = result.text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    const jsonSlice =
      firstBrace !== -1 && lastBrace > firstBrace ? cleaned.slice(firstBrace, lastBrace + 1) : cleaned;

    let json: unknown;
    try {
      json = JSON.parse(jsonSlice);
    } catch {
      return NextResponse.json(
        { error: 'AI returned non-JSON output. Please try generating again.' },
        { status: 502 }
      );
    }

    const validated = GeneratedQuestionSchema.safeParse(json);
    if (!validated.success) {
      return NextResponse.json(
        { error: 'Generated question did not match CISM schema. Please retry.' },
        { status: 502 }
      );
    }

    const question: CismQuestion = {
      id: `ai_${Date.now()}`,
      domain: domain as DomainId,
      topic: validated.data.topic.trim(),
      q: validated.data.q.trim(),
      options: validated.data.options.map((o) => o.trim()) as [string, string, string, string],
      answer: validated.data.answer,
      whyRight: validated.data.whyRight.trim(),
      whyWrong: validated.data.whyWrong.map((w) => w.trim()),
      source: 'ai',
    };

    return NextResponse.json({
      question,
      provider: result.provider,
      model: result.model,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI scenario generation failed.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
