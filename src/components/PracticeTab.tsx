'use client';

import { useMemo, useState } from 'react';
import { DOMAINS } from '@/data/domains';
import { getWhyWrongForIndex, shuffleArray } from '@/lib/exam';
import type {
  CismQuestion,
  ConfidenceLevel,
  PracticeStatusFilter,
  StudioState,
} from '@/types/cism';

import { AiCoachPanel } from './AiCoachPanel';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

interface PracticeTabProps {
  state: StudioState;
  questions: CismQuestion[];
  domainFilter: string;
  statusFilter: PracticeStatusFilter;
  onDomainFilterChange: (val: string) => void;
  onStatusFilterChange: (val: PracticeStatusFilter) => void;
  onAnswer: (questionId: string, selected: number, correct: boolean, confidence: ConfidenceLevel) => void;
  onToggleFlag: (questionId: string) => void;
  onClearAnswer: (questionId: string) => void;
  onShowToast: (msg: string) => void;
}

export function PracticeTab({
  state,
  questions,
  domainFilter,
  statusFilter,
  onDomainFilterChange,
  onStatusFilterChange,
  onAnswer,
  onToggleFlag,
  onClearAnswer,
  onShowToast,
}: PracticeTabProps) {
  const [selectedConfidence, setSelectedConfidence] = useState<ConfidenceLevel>('med');
  const [shuffleOrder, setShuffleOrder] = useState<string[] | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredList = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    const base = questions.filter((q) => {
      if (domainFilter !== 'all' && String(q.domain) !== domainFilter) return false;
      const ans = state.answers[q.id];
      if (statusFilter === 'unanswered') return !ans;
      if (statusFilter === 'missed') return Boolean(ans && !ans.correct);
      if (statusFilter === 'blindspot') return Boolean(ans && !ans.correct && ans.confidence === 'high');
      if (statusFilter === 'flagged') return Boolean(state.flagged[q.id]);
      if (qLower) {
        return (
          q.topic.toLowerCase().includes(qLower) ||
          q.q.toLowerCase().includes(qLower) ||
          q.id.toLowerCase().includes(qLower)
        );
      }
      return true;
    });

    if (!shuffleOrder) return base;
    const rank = new Map(shuffleOrder.map((id, idx) => [id, idx]));
    return [...base].sort((a, b) => (rank.get(a.id) ?? 999999) - (rank.get(b.id) ?? 999999));
  }, [questions, domainFilter, statusFilter, searchQuery, state.answers, state.flagged, shuffleOrder]);

  const safeIdx = filteredList.length > 0 ? Math.min(activeIndex, filteredList.length - 1) : 0;
  const currentQ = filteredList[safeIdx];

  const handleShuffle = () => {
    setShuffleOrder(shuffleArray(questions.map((q) => q.id)));
    setActiveIndex(0);
    onShowToast('Practice deck shuffled');
  };

  return (
    <section className="space-y-4">
      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-3">
        <select
          value={domainFilter}
          onChange={(e) => {
            onDomainFilterChange(e.target.value);
            setActiveIndex(0);
          }}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Domains (1–4)</option>
          <option value="1">🔵 Domain 1 — Governance (18%)</option>
          <option value="2">🟠 Domain 2 — Risk Mgmt (20%)</option>
          <option value="3">🟣 Domain 3 — Program (33%)</option>
          <option value="4">🟢 Domain 4 — Incident (29%)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            onStatusFilterChange(e.target.value as PracticeStatusFilter);
            setActiveIndex(0);
          }}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Statuses</option>
          <option value="unanswered">Unanswered Only</option>
          <option value="missed">Missed Only</option>
          <option value="blindspot">Blind Spots (High-Conf Miss)</option>
          <option value="flagged">Flagged for Review</option>
        </select>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setActiveIndex(0);
          }}
          placeholder="Search topic or keyword..."
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[200px] flex-1 sm:flex-initial"
        />

        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-600 px-2.5 py-1 bg-slate-100 rounded-full">
            {filteredList.length ? `${safeIdx + 1} / ${filteredList.length}` : '0 / 0'}
          </span>
          <button
            type="button"
            onClick={handleShuffle}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
          >
            Shuffle
          </button>
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm">
        {!currentQ ? (
          <div className="text-center py-10 text-slate-500">
            <div className="text-2xl mb-2">🎉</div>
            <div className="font-semibold text-slate-800">No questions match this filter.</div>
            <p className="text-sm mt-1">Switch filters above to keep practicing.</p>
          </div>
        ) : (
          (() => {
            const meta = DOMAINS[currentQ.domain];
            const saved = state.answers[currentQ.id];
            const isFlagged = Boolean(state.flagged[currentQ.id]);

            return (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${meta.bg} ${meta.text} border ${meta.border}`}
                    >
                      {meta.dot} Domain {currentQ.domain} — {meta.name} ({meta.weightLabel})
                    </span>
                    <span className="text-xs font-medium text-slate-500 px-2.5 py-1 bg-slate-100 rounded-full">
                      {currentQ.topic}
                    </span>
                    {(currentQ.source === 'custom' || currentQ.source === 'ai') && (
                      <span
                        className={`text-xs font-medium px-2 py-0.5 border rounded-full ${
                          currentQ.source === 'ai'
                            ? 'text-violet-700 bg-violet-50 border-violet-200'
                            : 'text-indigo-700 bg-indigo-50 border-indigo-200'
                        }`}
                      >
                        {currentQ.source === 'ai' ? '✨ AI Generated' : 'Custom'}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFlag(currentQ.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      isFlagged
                        ? 'bg-amber-100 border-amber-300 text-amber-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {isFlagged ? '★ Flagged' : '☆ Flag'}
                  </button>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug mb-5">
                  {currentQ.q}
                </h3>

                {!saved && (
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500 mr-1">
                      Confidence before answering:
                    </span>
                    {(['low', 'med', 'high'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedConfidence(c)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          selectedConfidence === c
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {c === 'low' ? 'Low' : c === 'med' ? 'Medium' : 'High'}
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-2.5">
                  {currentQ.options.map((opt, idx) => {
                    let cls =
                      'bg-white border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer';
                    let badge: React.ReactNode = null;

                    if (saved) {
                      if (idx === currentQ.answer) {
                        cls = 'bg-emerald-50 border-emerald-400 text-emerald-950';
                        badge = <span className="ml-auto text-xs font-bold text-emerald-700 shrink-0">✅ Correct</span>;
                      } else if (idx === saved.selected && !saved.correct) {
                        cls = 'bg-rose-50 border-rose-400 text-rose-950';
                        badge = <span className="ml-auto text-xs font-bold text-rose-700 shrink-0">❌ Your Pick</span>;
                      } else {
                        cls = 'bg-slate-50 border-slate-200 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={Boolean(saved)}
                        onClick={() =>
                          onAnswer(currentQ.id, idx, idx === currentQ.answer, selectedConfidence)
                        }
                        className={`w-full text-left p-3.5 rounded-xl border-2 transition flex items-start gap-3 ${cls}`}
                      >
                        <span className="w-6 h-6 shrink-0 rounded-md bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center mt-0.5">
                          {LETTERS[idx]}
                        </span>
                        <span className="text-sm sm:text-[15px] leading-snug">{opt}</span>
                        {badge}
                      </button>
                    );
                  })}
                </div>

                {saved && (
                  <div
                    className={`mt-5 p-4 rounded-xl border space-y-2 text-sm ${
                      saved.correct ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
                    }`}
                  >
                    <div className={`font-bold ${saved.correct ? 'text-emerald-900' : 'text-rose-900'}`}>
                      {saved.correct
                        ? '✅ Spot on!'
                        : `❌ Missed — Correct answer is ${LETTERS[currentQ.answer]}`}
                      <span className="ml-2 text-xs font-medium opacity-75">
                        (Confidence: {saved.confidence})
                      </span>
                    </div>
                    <p className="text-slate-800">
                      <b>Why right:</b> {currentQ.whyRight}
                    </p>
                    <div className="text-xs text-slate-700 pt-1 space-y-1">
                      {currentQ.options.map((_, i) =>
                        i === currentQ.answer ? null : (
                          <div key={i}>
                            <b>{LETTERS[i]}:</b> {getWhyWrongForIndex(currentQ, i)}
                          </div>
                        )
                      )}
                    </div>
                    <AiCoachPanel question={currentQ} answerRecord={saved} />
                  </div>
                )}

                <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((safeIdx - 1 + filteredList.length) % filteredList.length)
                      }
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition cursor-pointer"
                    >
                      ← Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((safeIdx + 1) % filteredList.length)}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition cursor-pointer"
                    >
                      Next →
                    </button>
                  </div>

                  {saved && (
                    <button
                      type="button"
                      onClick={() => onClearAnswer(currentQ.id)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      Clear &amp; Re-attempt
                    </button>
                  )}
                </div>
              </div>
            );
          })()
        )}
      </div>
    </section>
  );
}
