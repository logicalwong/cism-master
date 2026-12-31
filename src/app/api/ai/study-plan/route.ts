import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getActiveAiStatus, runAiCompletion } from '@/lib/ai';
import { checkRateLimit, getClientIdentifier } from '@/lib/gemini';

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
Keep the entire response sharp and concise (under 280 words total) with short Markdown headings and tight bullets:
- **Readiness Snapshot** (1-2 sentences)
- **Top 3 Blind-Spot Priorities** (3 brief bullets)
- **7-Day Adaptive Sprint Schedule** (Day 1 to Day 7 — one short line per day)
- **Manager-Mindset Rule** (1 punchy exam-day sentence)`;

export const maxDuration = 60;

export async function POST(request: Request) {
  const rate = checkRateLimit(`plan:${getClientIdentifier(request)}`, 15, 10 * 60 * 1000);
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
    const result = await runAiCompletion({
      systemInstruction: SYSTEM_INSTRUCTION,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
      maxOutputTokens: 950,
    });

    return NextResponse.json({
      plan: result.text,
      generatedAt: new Date().toISOString(),
      provider: result.provider,
      model: result.model,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI Study Plan call failed.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
