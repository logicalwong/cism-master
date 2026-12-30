'use client';

import { useRef } from 'react';
import { DOMAIN_IDS, DOMAINS } from '@/data/domains';
import { FLASHCARDS } from '@/data/flashcards';
import { getTodayStr } from '@/lib/storage';
import type { CismQuestion, DomainId, MockExamRecord, StudioState } from '@/types/cism';
import { AiStudyPlanCard } from './AiStudyPlanCard';

interface DashboardTabProps {
  state: StudioState;
  questions: CismQuestion[];
  onStartDaily: () => void;
  onReviewMissed: () => void;
  onDrillDomain: (domain: DomainId) => void;
  onGoMock: () => void;
  onInspectMock: (record: MockExamRecord) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onOpenReset: () => void;
}

export function DashboardTab({
  state,
  questions,
  onStartDaily,
  onReviewMissed,
  onDrillDomain,
  onGoMock,
  onInspectMock,
  onExport,
  onImport,
  onOpenReset,
}: DashboardTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const today = getTodayStr();
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const ansEntries = Object.entries(state.answers);
  const todayCount = ansEntries.filter(([, v]) => v.day === today).length;
  const totalAns = ansEntries.length;
  const totalCorrect = ansEntries.filter(([, v]) => v.correct).length;
  const blindSpots = ansEntries.filter(([, v]) => !v.correct && v.confidence === 'high').length;
  const flaggedCount = Object.values(state.flagged).filter(Boolean).length;
  const masteredCount = FLASHCARDS.filter((c) => state.cardMastery[c.id] === 'mastered').length;

  // Weakness finder grouping
  const missed = questions.filter((q) => state.answers[q.id] && !state.answers[q.id].correct);
  const grouped: Record<string, { domain: DomainId; topic: string; count: number; blind: number }> = {};
  for (const q of missed) {
    const key = `${q.domain}|${q.topic}`;
    if (!grouped[key]) {
      grouped[key] = { domain: q.domain, topic: q.topic, count: 0, blind: 0 };
    }
    grouped[key].count++;
    if (state.answers[q.id]?.confidence === 'high') {
      grouped[key].blind++;
    }
  }
  const topWeaknesses = Object.values(grouped)
    .sort((a, b) => b.blind * 2 + b.count - (a.blind * 2 + a.count))
    .slice(0, 5);

  return (
    <section className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 sm:p-7 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-blue-100 text-xs font-medium mb-3">
            <span>📅</span>
            <span>{todayLabel}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Stay exam-ready, one sprint at a time.
          </h1>
          <p className="text-slate-300 text-sm sm:text-base mt-1.5 max-w-xl">
            Every answer, confidence rating, flag, and flashcard mastery state saves automatically for daily revision.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onStartDaily}
            className="px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-semibold text-sm transition shadow-sm cursor-pointer"
          >
            🚀 Start Daily 10-Q Drill
          </button>
          <button
            type="button"
            onClick={onReviewMissed}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition border border-white/20 cursor-pointer"
          >
            ⚠️ Review Missed
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">Today&apos;s Goal</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900">{todayCount}</span>
            <span className="text-sm text-slate-400">/ 10 Qs</span>
          </div>
          <div className="mt-2.5 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, (todayCount / 10) * 100)}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">Overall Accuracy</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900">
              {totalAns ? `${Math.round((totalCorrect / totalAns) * 100)}%` : '—'}
            </span>
            <span className="text-xs text-slate-500">
              {totalAns} / {questions.length} answered
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">{totalCorrect} correct total</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">Blind Spots</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-amber-600">{blindSpots}</span>
            <span className="text-xs text-slate-500">high-conf misses</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">{flaggedCount} flagged for review</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">Study Streak</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-emerald-600">{state.streak.count || 0}</span>
            <span className="text-xs text-slate-500">day(s)</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {masteredCount} / {FLASHCARDS.length} cards mastered
          </div>
        </div>
      </div>

      {/* Domain Readiness + Weakness Finder */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900 text-base">Domain Readiness (Nov 3, 2026 Outline)</h2>
            <span className="text-xs text-slate-500">Click a domain to drill</span>
          </div>
          <div className="space-y-4">
            {DOMAIN_IDS.map((d) => {
              const meta = DOMAINS[d];
              const dQs = questions.filter((q) => q.domain === d);
              const dAns = dQs.filter((q) => Boolean(state.answers[q.id]));
              const dCorr = dAns.filter((q) => state.answers[q.id]?.correct);
              const acc = dAns.length ? Math.round((dCorr.length / dAns.length) * 100) : 0;

              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onDrillDomain(d)}
                  className="w-full text-left p-3 rounded-xl border border-slate-100 hover:border-slate-300 hover:bg-slate-50 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-semibold text-slate-800">
                      {meta.dot} Domain {d} — {meta.name}{' '}
                      <span className="text-slate-400 font-normal">({meta.weightLabel})</span>
                    </span>
                    <span
                      className={`font-bold ${
                        dAns.length
                          ? acc >= 75
                            ? 'text-emerald-600'
                            : acc >= 55
                              ? 'text-amber-600'
                              : 'text-rose-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {dAns.length ? `${acc}% (${dCorr.length}/${dAns.length})` : `0/${dQs.length} tried`}
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${meta.bar} rounded-full transition-all duration-300`}
                      style={{ width: `${dAns.length ? acc : 0}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-slate-900 text-base mb-1">Weakness Finder</h2>
            <p className="text-xs text-slate-500 mb-4">
              Auto-ranked from your missed &amp; high-confidence blind-spot answers.
            </p>
            <div className="space-y-2.5">
              {topWeaknesses.length === 0 ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                  No weak spots logged yet. Answer a few questions in Practice to map your blind spots.
                </div>
              ) : (
                topWeaknesses.map((item) => (
                  <div
                    key={`${item.domain}-${item.topic}`}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <span className="font-semibold text-slate-800">
                      {DOMAINS[item.domain].dot} {item.topic}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        item.blind ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.count} miss{item.count > 1 ? 'es' : ''}
                      {item.blind ? ' · blind spot' : ''}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExport}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
            >
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
            >
              Import Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImport(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={onOpenReset}
              className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium transition ml-auto cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Adaptive AI Study Plan */}
      <AiStudyPlanCard state={state} questions={questions} topWeaknesses={topWeaknesses} />

      {/* Recent Mock Scores */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-slate-900 text-base">Recent Mock Exam History</h2>
          <button
            type="button"
            onClick={onGoMock}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            Launch Mock Exam →
          </button>
        </div>

        {state.mockHistory.length === 0 ? (
          <div className="text-sm text-slate-500">
            No mock exams completed yet. Take a weighted 10-, 25-, 50-, or 150-question timed simulation anytime.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.mockHistory.slice(0, 6).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onInspectMock(h)}
                className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between text-left transition cursor-pointer"
              >
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    {h.pct}% ({h.correct}/{h.total})
                  </div>
                  <div className="text-xs text-slate-500">
                    {new Date(h.date).toLocaleDateString()} · {h.total}Q mock
                    {h.items?.length ? ' · Review' : ''}
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold px-2 py-1 rounded-full ${
                    h.pct >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {h.pct >= 75 ? 'Pass Pace' : 'Keep Drilling'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
