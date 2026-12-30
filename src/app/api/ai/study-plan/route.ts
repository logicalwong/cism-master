import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  checkRateLimit,
  DEFAULT_GEMINI_MODEL,
  extractInteractionText,
  getClientIdentifier,
  getGeminiClient,
} from '@/lib/gemini';

const StudyPlanRequestSchema = z.object({
  totalAnswered: z.number().int().min(0),
  totalCorrect: z.number().int().min(0),
  blindSpotCount: z.number().int().min(0),
  streakDays: z.number().int().min(0),
  targetExamDate: z.string().max(40).optional(),
  domains: z.array(
    z.object({
      id: z.number().int().min(1).max(4),
      name: z.string(),
      weight: z.string(),
      attempted: z.number().int().min(0),
      correct: z.number().int().min(0),
      accuracyPct: z.number().min(0).max(100).nullable(),
    })
  ),
  weakTopics: z.array(
    z.object({
      domain: z.number().int().min(1).max(4),
      topic: z.string(),
      misses: z.number().int().min(1),
      blindSpots: z.number().int().min(0),
    })
  ),
  recentMocks: z.array(
    z.object({
      date: z.string(),
      total: z.number().int(),
      pct: z.number(),
    })
  ),
});

const SYSTEM_INSTRUCTION = `You are a senior ISACA CISM study strategist building concise, actionable 7-day revision plans aligned to the Nov 3, 2026 CISM Exam Content Outline (D1 Governance 18%, D2 Risk 20%, D3 Security Program 33%, D4 Incident Management 29%).
Prioritize highest exam-weight domains (D3 33% and D4 29%) AND the candidate's high-confidence blind spots.
Format cleanly with short Markdown headings and tight bullets:
- **Readiness Snapshot** (2 sentences max)
- **Top 3 Blind-Spot Priorities**
- **7-Day Adaptive Sprint Schedule** (Day 1 to Day 7 — concrete daily question counts, flashcards, and mock targets)
- **Manager-Mindset Focus Rule** (1 punchy exam-day reminder)`;

export async function POST(request: Request) {
  const rate = checkRateLimit(`plan:${getClientIdentifier(request)}`, 15, 10 * 60 * 1000);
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

  const parsed = StudyPlanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid study telemetry payload.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const stats = parsed.data;
  const overallPct = stats.totalAnswered
    ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
    : null;

  const prompt = [
    `Candidate Telemetry:`,
    `- Overall Progress: ${stats.totalAnswered} answered, ${overallPct !== null ? `${overallPct}% accuracy` : 'just starting'}`,
    `- High-Confidence Blind Spots: ${stats.blindSpotCount}`,
    `- Current Study Streak: ${stats.streakDays} day(s)`,
    stats.targetExamDate ? `- Target Exam Date: ${stats.targetExamDate}` : '- Target Exam Date: Not set yet',
    `- Domain Readiness:`,
    ...stats.domains.map(
      (d) =>
        `  * Domain ${d.id} (${d.name}, weight ${d.weight}): ${d.attempted} tried, ${d.accuracyPct !== null ? `${d.accuracyPct}%` : 'no attempts yet'}`
    ),
    `- Top Weak / Blind-Spot Topics:`,
    ...(stats.weakTopics.length
      ? stats.weakTopics.map(
          (w) => `  * D${w.domain} — ${w.topic}: ${w.misses} miss(es), ${w.blindSpots} high-conf blind spot(s)`
        )
      : ['  * None logged yet — suggest a balanced starter diagnostic sprint.']),
    `- Recent Timed Mocks:`,
    ...(stats.recentMocks.length
      ? stats.recentMocks.slice(0, 5).map((m) => `  * ${m.pct}% on ${m.total}Q mock (${m.date.slice(0, 10)})`)
      : ['  * None taken yet']),
    `\nGenerate a sharp, practical 7-day CISM revision plan tailored to these numbers.`,
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      system_instruction: SYSTEM_INSTRUCTION,
      input: prompt,
      generation_config: {
        temperature: 0.4,
        max_output_tokens: 950,
      },
    });

    const plan = extractInteractionText(interaction);
    if (!plan) {
      return NextResponse.json(
        { error: 'Gemini returned an empty study plan. Please try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      plan,
      generatedAt: new Date().toISOString(),
      model: DEFAULT_GEMINI_MODEL,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini API call failed.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
