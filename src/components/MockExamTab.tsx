'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DOMAIN_IDS, DOMAINS } from '@/data/domains';
import { buildWeightedMockPool, getWhyWrongForIndex } from '@/lib/exam';
import type { CismQuestion, DomainId, MockExamItemResult, MockExamRecord } from '@/types/cism';

const LETTERS = ['A', 'B', 'C', 'D'] as const;
const MOCK_PRESETS = [
  { len: 10, mins: 15, label: 'Sprint' },
  { len: 25, mins: 38, label: 'Drill' },
  { len: 50, mins: 75, label: 'Half Mock' },
  { len: 150, mins: 225, label: 'Full Sim' },
] as const;

interface ActiveMockSession {
  questions: CismQuestion[];
  idx: number;
  picks: Record<string, number>;
  secsLeft: number;
}

interface MockExamTabProps {
  questions: CismQuestion[];
  inspectedRecord: MockExamRecord | null;
  onClearInspected: () => void;
  onCompleteMock: (record: MockExamRecord) => void;
  onBackToDashboard: () => void;
}

export function MockExamTab({
  questions,
  inspectedRecord,
  onClearInspected,
  onCompleteMock,
  onBackToDashboard,
}: MockExamTabProps) {
  const [mockLen, setMockLen] = useState<number>(10);
  const [session, setSession] = useState<ActiveMockSession | null>(null);
  const [result, setResult] = useState<MockExamRecord | null>(inspectedRecord);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed'>('all');

  const questionById = useRef<Map<string, CismQuestion>>(new Map());
  useEffect(() => {
    questionById.current = new Map(questions.map((q) => [q.id, q]));
  }, [questions]);

  useEffect(() => {
    if (inspectedRecord) {
      setSession(null);
      setResult(inspectedRecord);
      setReviewFilter('all');
    }
  }, [inspectedRecord]);

  const finishMock = useCallback(
    (active: ActiveMockSession) => {
      const total = active.questions.length;
      let correct = 0;
      const byDomain: Record<DomainId, [number, number]> = {
        1: [0, 0],
        2: [0, 0],
        3: [0, 0],
        4: [0, 0],
      };

      const items: MockExamItemResult[] = active.questions.map((q) => {
        const picked = active.picks[q.id];
        const selected = picked === undefined ? null : picked;
        const ok = selected === q.answer;
        byDomain[q.domain][1]++;
        if (ok) {
          correct++;
          byDomain[q.domain][0]++;
        }
        return {
          questionId: q.id,
          domain: q.domain,
          selected,
          correctAnswer: q.answer,
          correct: ok,
        };
      });

      const pct = total ? Math.round((correct / total) * 100) : 0;
      const record: MockExamRecord = {
        id: `mock_${Date.now()}`,
        date: new Date().toISOString(),
        total,
        correct,
        pct,
        byDomain,
        items,
      };

      // Note: Mock exam scores are stored cleanly in mockHistory without
      // overwriting the user's Practice confidence & blind-spot records.
      onCompleteMock(record);
      setSession(null);
      setResult(record);
      setReviewFilter('all');
    },
    [onCompleteMock]
  );

  // Countdown timer while session is active
  useEffect(() => {
    if (!session) return;
    if (session.secsLeft <= 0) {
      finishMock(session);
      return;
    }
    const id = setTimeout(() => {
      setSession((prev) => (prev ? { ...prev, secsLeft: prev.secsLeft - 1 } : null));
    }, 1000);
    return () => clearTimeout(id);
  }, [session, finishMock]);

  const startMock = () => {
    const pool = buildWeightedMockPool(questions, mockLen);
    if (!pool.length) return;
    onClearInspected();
    setResult(null);
    setSession({
      questions: pool,
      idx: 0,
      picks: {},
      secsLeft: pool.length * 90,
    });
  };

  if (session) {
    const q = session.questions[session.idx];
    const meta = DOMAINS[q.domain];
    const picked = session.picks[q.id];
    const mins = String(Math.floor(session.secsLeft / 60)).padStart(2, '0');
    const secs = String(session.secsLeft % 60).padStart(2, '0');
    const answeredCount = Object.keys(session.picks).length;

    return (
      <section className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`font-mono text-lg font-extrabold px-3 py-1 rounded-lg ${
                session.secsLeft < 120 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-900'
              }`}
            >
              {mins}:{secs}
            </span>
            <span className="text-sm font-medium text-slate-600">
              Q{session.idx + 1} of {session.questions.length} · {answeredCount} answered
            </span>
          </div>
          <button
            type="button"
            onClick={() => finishMock(session)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition cursor-pointer"
          >
            Finish &amp; Score
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${meta.bg} ${meta.text} border ${meta.border}`}
              >
                {meta.dot} Domain {q.domain} — {meta.name}
              </span>
              <span className="text-xs font-medium text-slate-500 px-2.5 py-1 bg-slate-100 rounded-full">
                {q.topic}
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-5">{q.q}</h3>

            <div className="space-y-2.5">
              {q.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setSession((prev) =>
                      prev ? { ...prev, picks: { ...prev.picks, [q.id]: idx } } : null
                    )
                  }
                  className={`w-full text-left p-3.5 rounded-xl border-2 transition flex items-start gap-3 cursor-pointer ${
                    picked === idx
                      ? 'bg-blue-50 border-blue-600 text-blue-950'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`w-6 h-6 shrink-0 rounded-md font-bold text-xs flex items-center justify-center mt-0.5 ${
                      picked === idx ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {LETTERS[idx]}
                  </span>
                  <span className="text-sm">{opt}</span>
                </button>
              ))}
            </div>

            <div className="mt-6 flex justify-between">
              <button
                type="button"
                onClick={() =>
                  setSession((prev) =>
                    prev
                      ? {
                          ...prev,
                          idx: (prev.idx - 1 + prev.questions.length) % prev.questions.length,
                        }
                      : null
                  )
                }
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() =>
                  setSession((prev) =>
                    prev ? { ...prev, idx: (prev.idx + 1) % prev.questions.length } : null
                  )
                }
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm h-fit">
            <div className="text-xs font-bold uppercase text-slate-500 mb-3">Navigator</div>
            <div className="grid grid-cols-5 gap-1.5 max-h-80 overflow-y-auto">
              {session.questions.map((mq, i) => (
                <button
                  key={mq.id}
                  type="button"
                  onClick={() => setSession((prev) => (prev ? { ...prev, idx: i } : null))}
                  className={`h-8 rounded-lg text-xs font-bold transition cursor-pointer ${
                    i === session.idx
                      ? 'bg-blue-600 text-white'
                      : session.picks[mq.id] !== undefined
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (result) {
    const reviewItems = (result.items || []).filter((item) =>
      reviewFilter === 'missed' ? !item.correct : true
    );

    return (
      <section className="space-y-5 max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="text-center mb-6">
            <div
              className={`text-4xl font-extrabold ${
                result.pct >= 75 ? 'text-emerald-600' : 'text-amber-600'
              }`}
            >
              {result.pct}%
            </div>
            <div className="text-slate-700 font-semibold mt-1">
              {result.correct} / {result.total} Correct ·{' '}
              {result.pct >= 75 ? 'Strong Pass Pace!' : 'Keep Reviewing Weak Areas'}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Completed {new Date(result.date).toLocaleString()}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {DOMAIN_IDS.map((d) => {
              const [c, t] = result.byDomain[d] || [0, 0];
              return (
                <div
                  key={d}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-sm"
                >
                  <span className="font-semibold">
                    {DOMAINS[d].dot} {DOMAINS[d].name}
                  </span>
                  <span className="font-bold">
                    {t ? `${Math.round((c / t) * 100)}% (${c}/${t})` : '—'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                onClearInspected();
                setResult(null);
              }}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              Take Another Mock
            </button>
            <button
              type="button"
              onClick={() => {
                onClearInspected();
                onBackToDashboard();
              }}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold cursor-pointer"
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        {/* Post-Mock Question-by-Question Review */}
        {result.items && result.items.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900 text-base">Answer Review</h3>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setReviewFilter('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    reviewFilter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All ({result.items.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('missed')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    reviewFilter === 'missed'
                      ? 'bg-rose-600 text-white'
                      : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  }`}
                >
                  Missed ({result.items.filter((i) => !i.correct).length})
                </button>
              </div>
            </div>

            {reviewItems.length === 0 ? (
              <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 p-4 rounded-xl">
                🎉 Zero missed questions on this mock exam!
              </div>
            ) : (
              <div className="space-y-4">
                {reviewItems.map((item, idx) => {
                  const q = questionById.current.get(item.questionId);
                  if (!q) return null;
                  const meta = DOMAINS[q.domain];
                  return (
                    <div
                      key={`${item.questionId}-${idx}`}
                      className={`p-4 rounded-xl border ${
                        item.correct
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : 'bg-rose-50/40 border-rose-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-semibold text-slate-700">
                          {meta.dot} Domain {q.domain} · {q.topic}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            item.correct ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {item.correct
                            ? '✅ Correct'
                            : item.selected === null
                              ? '⚪ Unanswered'
                              : `❌ Picked ${LETTERS[item.selected]}`}
                        </span>
                      </div>
                      <p className="font-semibold text-sm text-slate-900 mb-2">{q.q}</p>
                      <p className="text-xs text-emerald-900 mb-1">
                        <b>Correct ({LETTERS[q.answer]}):</b> {q.options[q.answer]}
                      </p>
                      <p className="text-xs text-slate-700">
                        <b>Explanation:</b> {q.whyRight}
                      </p>
                      {!item.correct && item.selected !== null && (
                        <p className="text-xs text-rose-800 mt-1">
                          <b>Why {LETTERS[item.selected]} is wrong:</b>{' '}
                          {getWhyWrongForIndex(q, item.selected)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  const effectiveCount = Math.min(mockLen, questions.length);

  return (
    <section className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm max-w-2xl mx-auto">
        <h2 className="text-xl font-extrabold text-slate-900">Timed CISM Mock Exam Simulator</h2>
        <p className="text-sm text-slate-600 mt-1">
          Enforces the Nov 3, 2026 ISACA domain weights: 18% Governance · 20% Risk · 33% Program · 29%
          Incident Management.
        </p>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {MOCK_PRESETS.map((preset) => {
            const active = mockLen === preset.len;
            return (
              <button
                key={preset.len}
                type="button"
                onClick={() => setMockLen(preset.len)}
                className={`p-4 rounded-xl border-2 text-left transition cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="font-bold text-slate-900">{preset.len} Questions</div>
                <div className="text-xs text-slate-500 mt-1">
                  {preset.mins} min · {preset.label}
                </div>
              </button>
            );
          })}
        </div>

        {mockLen > questions.length && (
          <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Your current Phase 1 seed bank has <b>{questions.length}</b> unique questions (Phase 2 expands
            this to 500). Launching now will run a weighted <b>{effectiveCount}-question</b> simulation.
          </div>
        )}

        <button
          type="button"
          onClick={startMock}
          className="mt-6 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition shadow-sm cursor-pointer"
        >
          Begin Weighted Simulation ({effectiveCount} Qs)
        </button>
      </div>
    </section>
  );
}
