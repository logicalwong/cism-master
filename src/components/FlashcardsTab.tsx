'use client';

import { useMemo, useState } from 'react';
import { DOMAINS } from '@/data/domains';
import { FLASHCARDS } from '@/data/flashcards';
import type { CardMasteryStatus, StudioState } from '@/types/cism';

interface FlashcardsTabProps {
  state: StudioState;
  onSetMastery: (cardId: string, status: CardMasteryStatus) => void;
}

export function FlashcardsTab({ state, onSetMastery }: FlashcardsTabProps) {
  const [domainFilter, setDomainFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'review' | 'mastered'>('all');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const cardList = useMemo(() => {
    return FLASHCARDS.filter((c) => {
      if (domainFilter !== 'all' && String(c.domain) !== domainFilter) return false;
      const m = state.cardMastery[c.id] || 'review';
      if (statusFilter === 'mastered') return m === 'mastered';
      if (statusFilter === 'review') return m !== 'mastered';
      return true;
    });
  }, [domainFilter, statusFilter, state.cardMastery]);

  const safeIdx = cardList.length > 0 ? Math.min(cardIdx, cardList.length - 1) : 0;
  const currentCard = cardList[safeIdx];
  const meta = currentCard ? DOMAINS[currentCard.domain] : null;
  const isMastered = currentCard ? state.cardMastery[currentCard.id] === 'mastered' : false;

  const moveCard = (delta: number) => {
    if (!cardList.length) return;
    setFlipped(false);
    setCardIdx((safeIdx + delta + cardList.length) % cardList.length);
  };

  return (
    <section className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-3">
        <select
          value={domainFilter}
          onChange={(e) => {
            setDomainFilter(e.target.value);
            setCardIdx(0);
            setFlipped(false);
          }}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Domains</option>
          <option value="1">🔵 Domain 1 — Governance</option>
          <option value="2">🟠 Domain 2 — Risk Management</option>
          <option value="3">🟣 Domain 3 — Program</option>
          <option value="4">🟢 Domain 4 — Incident Management</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | 'review' | 'mastered');
            setCardIdx(0);
            setFlipped(false);
          }}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Cards</option>
          <option value="review">Needs Review</option>
          <option value="mastered">Mastered</option>
        </select>

        <span className="ml-auto text-xs font-semibold text-slate-600 px-2.5 py-1 bg-slate-100 rounded-full">
          {cardList.length ? `${safeIdx + 1} / ${cardList.length}` : '0 / 0'}
        </span>
      </div>

      <div className="max-w-2xl mx-auto">
        <div
          className="flip-perspective cursor-pointer"
          onClick={() => {
            if (currentCard) setFlipped((f) => !f);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && currentCard) {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
        >
          <div className={`flip-inner min-h-[300px] ${flipped ? 'flipped' : ''}`}>
            {/* Front */}
            <div className="flip-face bg-white border-2 border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm min-h-[300px] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                {meta ? (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${meta.bg} ${meta.text} border ${meta.border}`}
                  >
                    {meta.dot} Domain {meta.id} — {meta.name}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-slate-400">Deck Complete</span>
                )}
                <span className="text-xs font-medium text-slate-400">
                  {currentCard ? (isMastered ? '✓ Mastered' : 'Needs Review') : 'Tap filter above'}
                </span>
              </div>

              <div className="my-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
                  Question
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                  {currentCard
                    ? currentCard.q
                    : 'All filtered cards mastered! Switch filter to review again.'}
                </h3>
              </div>

              <div className="text-xs text-slate-400 text-center">
                Click anywhere on the card to reveal manager-mindset answer
              </div>
            </div>

            {/* Back */}
            <div className="flip-face flip-back bg-slate-900 text-white border-2 border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm min-h-[300px] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white">
                  {meta ? `${meta.dot} Domain ${meta.id}` : '—'}
                </span>
                <span className="text-xs text-slate-400">Manager Mindset</span>
              </div>

              <div className="my-4 space-y-3">
                <p className="text-base sm:text-lg font-semibold leading-snug text-white">
                  {currentCard ? currentCard.a : '—'}
                </p>
                <p className="text-sm text-blue-200 bg-white/10 rounded-xl p-3 border border-white/10">
                  {currentCard ? `🎯 ${currentCard.mindset}` : '—'}
                </p>
              </div>

              <div className="text-xs text-slate-400 text-center">Click to flip back</div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => moveCard(-1)}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 transition cursor-pointer"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={() => moveCard(1)}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 transition cursor-pointer"
            >
              Next →
            </button>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={!currentCard}
              onClick={() => {
                if (!currentCard) return;
                onSetMastery(currentCard.id, 'review');
                setFlipped(false);
              }}
              className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-sm font-semibold text-amber-800 transition cursor-pointer disabled:opacity-50"
            >
              Needs Review
            </button>
            <button
              type="button"
              disabled={!currentCard}
              onClick={() => {
                if (!currentCard) return;
                onSetMastery(currentCard.id, 'mastered');
                setFlipped(false);
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition cursor-pointer disabled:opacity-50"
            >
              ✓ Mastered
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
