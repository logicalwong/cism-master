'use client';

import { useState } from 'react';
import { DOMAIN_IDS, DOMAINS } from '@/data/domains';
import type { CismQuestion, DomainId, StudioState } from '@/types/cism';

interface AiStudyPlanCardProps {
  state: StudioState;
  questions: CismQuestion[];
  topWeaknesses: { domain: DomainId; topic: string; count: number; blind: number }[];
}

export function AiStudyPlanCard({ state, questions, topWeaknesses }: AiStudyPlanCardProps) {
  const [targetDate, setTargetDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGeneratePlan = async () => {
    setLoading(true);
    setError(null);

    const ansEntries = Object.values(state.answers);
    const totalAnswered = ansEntries.length;
    const totalCorrect = ansEntries.filter((a) => a.correct).length;
    const blindSpotCount = ansEntries.filter((a) => !a.correct && a.confidence === 'high').length;

    const domains = DOMAIN_IDS.map((d) => {
      const dQs = questions.filter((q) => q.domain === d);
      const dAns = dQs.filter((q) => Boolean(state.answers[q.id]));
      const dCorr = dAns.filter((q) => state.answers[q.id]?.correct);
      return {
        id: d,
        name: DOMAINS[d].name,
        weight: DOMAINS[d].weightLabel,
        attempted: dAns.length,
        correct: dCorr.length,
        accuracyPct: dAns.length ? Math.round((dCorr.length / dAns.length) * 100) : null,
      };
    });

    try {
      const res = await fetch('/api/ai/study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          totalAnswered,
          totalCorrect,
          blindSpotCount,
          streakDays: state.streak.count || 0,
          ...(targetDate ? { targetExamDate: targetDate } : {}),
          domains,
          weakTopics: topWeaknesses.map((w) => ({
            domain: w.domain,
            topic: w.topic,
            misses: w.count,
            blindSpots: w.blind,
          })),
          recentMocks: state.mockHistory.slice(0, 5).map((m) => ({
            date: m.date,
            total: m.total,
            pct: m.pct,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to generate study plan.');
      }

      setPlan(data.plan);
      setGeneratedAt(data.generatedAt || new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate study plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-indigo-600">
            <span>✨</span>
            <span>Gemini AI Study Coach</span>
          </div>
          <h2 className="font-bold text-slate-900 text-base mt-0.5">
            Adaptive 7-Day CISM Revision Plan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Built dynamically from your live domain readiness, blind spots, and recent mock history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            aria-label="Target exam date"
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGeneratePlan()}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Analyzing Telemetry...' : plan ? 'Refresh AI Plan' : '✨ Generate 7-Day Plan'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {plan && (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Tailored to Nov 3, 2026 ISACA Domain Weights</span>
            {generatedAt && <span>Generated {new Date(generatedAt).toLocaleTimeString()}</span>}
          </div>
          <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{plan}</div>
        </div>
      )}
    </div>
  );
}
