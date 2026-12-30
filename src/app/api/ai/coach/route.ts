import { NextResponse } from 'next/server';
import { z } from 'zod';
import { DOMAINS } from '@/data/domains';
import {
  checkRateLimit,
  DEFAULT_GEMINI_MODEL,
  extractInteractionText,
  getClientIdentifier,
  getGeminiClient,
} from '@/lib/gemini';
import type { DomainId } from '@/types/cism';

const CoachRequestSchema = z.object({
  domain: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  topic: z.string().min(1).max(120),
  q: z.string().min(10).max(1500),
  options: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  answer: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  selected: z.number().int().min(0).max(3).optional(),
  confidence: z.enum(['low', 'med', 'high']).optional(),
  whyRight: z.string().max(1000).optional(),
  followUp: z.string().min(1).max(600).optional(),
  previousInteractionId: z.string().max(200).optional(),
});

const LETTERS = ['A', 'B', 'C', 'D'] as const;

const SYSTEM_INSTRUCTION = `You are an elite ISACA CISM (Certified Information Security Manager) exam coach aligned to the Nov 3, 2026 CISM Exam Content Outline.
Your job is to train candidates to think like an executive Information Security Manager rather than a hands-on technical engineer ("Doer/Tool Trap").
Keep answers sharp, practical, and structured with clear short paragraphs or bullet points:
1. Manager Mindset Takeaway (why the correct choice wins on governance, business alignment, risk ownership, or sequence)
2. Doer/Distractor Trap Analysis (especially explaining why the candidate's chosen option was tempting if they missed it, or why a high-confidence miss happened)
3. Exam Rule of Thumb (one crisp sentence they can reuse on exam day)
Never fabricate ISACA copyright quotes; focus on managerial reasoning and principles.`;

export async function POST(request: Request) {
  const rate = checkRateLimit(`coach:${getClientIdentifier(request)}`, 30, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Please try again in ${rate.retryAfterSecs}s.` },
      { status: 429 }
    );
  }

  const ai = getGeminiClient();
  if (!ai) {
    return NextResponse.json(
      {
        error:
          'GEMINI_API_KEY is not configured yet. Add GEMINI_API_KEY to .env.local (server-side only) and restart the dev server.',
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

  const parsed = CoachRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid question payload.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const domainMeta = DOMAINS[data.domain as DomainId];

  const prompt = data.followUp
    ? `Follow-up question from the CISM candidate about this scenario (${domainMeta.full} · ${data.topic}):\n${data.followUp}`
    : [
        `Domain: ${domainMeta.full} (${domainMeta.weightLabel})`,
        `Topic: ${data.topic}`,
        `Question: ${data.q}`,
        `Options:`,
        ...data.options.map((opt, idx) => `  ${LETTERS[idx]}. ${opt}`),
        `Correct Answer: ${LETTERS[data.answer]}`,
        data.selected !== undefined
          ? `Candidate Selected: ${LETTERS[data.selected]} (${data.selected === data.answer ? 'CORRECT' : 'MISSED'}${data.confidence ? `, confidence: ${data.confidence}` : ''})`
          : 'Candidate has not selected yet.',
        data.whyRight ? `Base rationale: ${data.whyRight}` : '',
        `\nCoach the candidate on this question using the CISM Manager Mindset.`,
      ]
        .filter(Boolean)
        .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      system_instruction: SYSTEM_INSTRUCTION,
      input: prompt,
      ...(data.previousInteractionId
        ? { previous_interaction_id: data.previousInteractionId }
        : {}),
      generation_config: {
        temperature: 0.4,
        max_output_tokens: 700,
      },
    });

    const reply = extractInteractionText(interaction);
    if (!reply) {
      return NextResponse.json(
        { error: 'Gemini returned an empty response. Please try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      reply,
      interactionId: interaction.id,
      model: DEFAULT_GEMINI_MODEL,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini API call failed.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
