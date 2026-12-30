'use client';

import { useState } from 'react';
import { DOMAINS } from '@/data/domains';
import { getWhyWrongForIndex } from '@/lib/exam';
import type { CismQuestion, DomainId } from '@/types/cism';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

interface RadarTabProps {
  onAddCustomQuestion: (q: CismQuestion) => void;
}

export function RadarTab({ onAddCustomQuestion }: RadarTabProps) {
  // Manual Custom Question Form state
  const [domain, setDomain] = useState<DomainId>(1);
  const [topic, setTopic] = useState('');
  const [text, setText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [answer, setAnswer] = useState<0 | 1 | 2 | 3>(0);
  const [whyRight, setWhyRight] = useState('');
  const [whyWrong, setWhyWrong] = useState('');

  // AI Scenario Generator state
  const [aiDomain, setAiDomain] = useState<DomainId>(3);
  const [aiTopic, setAiTopic] = useState('');
  const [aiDifficulty, setAiDifficulty] = useState<'standard' | 'hard'>('hard');
  const [aiFocusNote, setAiFocusNote] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [draftQuestion, setDraftQuestion] = useState<CismQuestion | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newQ: CismQuestion = {
      id: `custom_${Date.now()}`,
      domain,
      topic: topic.trim(),
      q: text.trim(),
      options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
      answer,
      whyRight: whyRight.trim(),
      whyWrong: [whyWrong.trim(), whyWrong.trim(), whyWrong.trim()],
      source: 'custom',
    };
    onAddCustomQuestion(newQ);
    setTopic('');
    setText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setAnswer(0);
    setWhyRight('');
    setWhyWrong('');
  };

  const handleGenerateAiQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiLoading(true);
    setAiError(null);
    setDraftQuestion(null);

    try {
      const res = await fetch('/api/ai/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: aiDomain,
          topic: aiTopic.trim() || undefined,
          difficulty: aiDifficulty,
          focusNote: aiFocusNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate scenario question.');
      }
      setDraftQuestion(data.question);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI generation failed.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <h3 className="font-bold text-amber-900 text-base mb-2">⚠️ The &quot;Doer / Tool&quot; Trap</h3>
          <p className="text-sm text-amber-900/90 leading-relaxed">
            When one option recommends deploying a specific product, editing a firewall rule, or pulling
            logs yourself—and another recommends{' '}
            <b>risk assessment, policy, contract SLAs, or escalating to senior management</b>—CISM almost
            always rewards the governance and business-alignment choice.
          </p>
        </div>

        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5">
          <h3 className="font-bold text-rose-900 text-base mb-2">
            🎯 Qualifier Check (FIRST / BEST / MOST)
          </h3>
          <p className="text-sm text-rose-900/90 leading-relaxed">
            These words signal that <i>multiple</i> answers are technically valid. Stop and rank them by
            sequence and accountability: <b>Assess before acting</b>, <b>contain before eradicating</b>,
            and <b>get owner sign-off before accepting residual risk</b>.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="font-bold text-slate-900 text-base mb-3">
          Incident Response Order &amp; Ownership Quick Reference
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="font-bold text-emerald-900 mb-1">🟢 Standard Incident Sequence</div>
            <p className="text-emerald-900/90">
              1. Preparation → 2. Detection &amp; Analysis → 3. Containment → 4. Eradication → 5. Recovery
              → 6. Lessons Learned
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
            <div className="font-bold text-blue-900 mb-1">🔵 Who Owns What?</div>
            <p className="text-blue-900/90">
              <b>Business / Risk Owner:</b> Data classification, residual risk acceptance.
              <br />
              <b>InfoSec Manager:</b> Strategy, risk advising, governance, escalation.
            </p>
          </div>
        </div>
      </div>

      {/* Gemini AI Scenario Generator */}
      <div className="bg-white rounded-2xl border border-indigo-200 p-6 shadow-sm space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-indigo-600">
            <span>✨</span>
            <span>Gemini AI Scenario Studio</span>
          </div>
          <h3 className="font-bold text-slate-900 text-base mt-0.5">
            Generate Original CISM Exam Scenario
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate a fresh, non-repetitive CISM question targeting your weak sub-topics, review the
            rationale, and save it straight into your Supabase-synced question bank.
          </p>
        </div>

        <form onSubmit={handleGenerateAiQuestion} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={aiDomain}
              onChange={(e) => setAiDomain(Number(e.target.value) as DomainId)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value={1}>🔵 Domain 1 — Governance (18%)</option>
              <option value={2}>🟠 Domain 2 — Risk Management (20%)</option>
              <option value={3}>🟣 Domain 3 — Program (33%)</option>
              <option value={4}>🟢 Domain 4 — Incident Mgmt (29%)</option>
            </select>

            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Sub-topic (e.g., Shadow AI, Fourth-Party Risk)"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />

            <select
              value={aiDifficulty}
              onChange={(e) => setAiDifficulty(e.target.value as 'standard' | 'hard')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="hard">Difficulty: Exam-Hard</option>
              <option value="standard">Difficulty: Standard</option>
            </select>
          </div>

          <input
            type="text"
            value={aiFocusNote}
            onChange={(e) => setAiFocusNote(e.target.value)}
            placeholder="Optional focus note (e.g., include a tempting Doer Trap firewall distractor)"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />

          <button
            type="submit"
            disabled={aiLoading}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            {aiLoading ? 'Generating Scenario with Gemini...' : '✨ Generate CISM Question'}
          </button>
        </form>

        {aiError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {aiError}
          </div>
        )}

        {draftQuestion && (
          <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-800">
                {DOMAINS[draftQuestion.domain].dot} Domain {draftQuestion.domain} ·{' '}
                {draftQuestion.topic}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                Draft Preview
              </span>
            </div>

            <p className="font-bold text-sm text-slate-900">{draftQuestion.q}</p>

            <div className="space-y-1.5 text-xs">
              {draftQuestion.options.map((opt, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-lg border ${
                    idx === draftQuestion.answer
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <b>{LETTERS[idx]}.</b> {opt}
                  {idx === draftQuestion.answer && (
                    <span className="ml-2 text-emerald-700 font-bold">✅ Correct</span>
                  )}
                </div>
              ))}
            </div>

            <div className="text-xs text-slate-700 space-y-1 pt-1">
              <p>
                <b>Why right:</b> {draftQuestion.whyRight}
              </p>
              {draftQuestion.options.map((_, i) =>
                i === draftQuestion.answer ? null : (
                  <p key={i}>
                    <b>{LETTERS[i]}:</b> {getWhyWrongForIndex(draftQuestion, i)}
                  </p>
                )
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onAddCustomQuestion(draftQuestion);
                  setDraftQuestion(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer"
              >
                ✓ Save to My Question Bank
              </button>
              <button
                type="button"
                onClick={() => setDraftQuestion(null)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Custom Question Manually */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h3 className="font-bold text-slate-900 text-base mb-1">
          ➕ Add Custom Question Manually
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Save extra scenario questions directly into your personal question bank (syncs automatically
          to Supabase when signed in).
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={domain}
              onChange={(e) => setDomain(Number(e.target.value) as DomainId)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              required
            >
              <option value={1}>🔵 Domain 1 — Governance</option>
              <option value={2}>🟠 Domain 2 — Risk Management</option>
              <option value={3}>🟣 Domain 3 — Program</option>
              <option value={4}>🟢 Domain 4 — Incident Management</option>
            </select>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Sub-topic (e.g., Vendor SLAs)"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              required
            />
          </div>

          <textarea
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Scenario question..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={optA}
              onChange={(e) => setOptA(e.target.value)}
              placeholder="Option A"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              required
            />
            <input
              type="text"
              value={optB}
              onChange={(e) => setOptB(e.target.value)}
              placeholder="Option B"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              required
            />
            <input
              type="text"
              value={optC}
              onChange={(e) => setOptC(e.target.value)}
              placeholder="Option C"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              required
            />
            <input
              type="text"
              value={optD}
              onChange={(e) => setOptD(e.target.value)}
              placeholder="Option D"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={answer}
              onChange={(e) => setAnswer(Number(e.target.value) as 0 | 1 | 2 | 3)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value={0}>Correct: A</option>
              <option value={1}>Correct: B</option>
              <option value={2}>Correct: C</option>
              <option value={3}>Correct: D</option>
            </select>
            <input
              type="text"
              value={whyRight}
              onChange={(e) => setWhyRight(e.target.value)}
              placeholder="Why correct (✅)..."
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
              required
            />
          </div>

          <input
            type="text"
            value={whyWrong}
            onChange={(e) => setWhyWrong(e.target.value)}
            placeholder="Why others are wrong (❌)..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            required
          />

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition cursor-pointer"
          >
            Save Question to Bank
          </button>
        </form>
      </div>
    </section>
  );
}
