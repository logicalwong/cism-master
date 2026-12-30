'use client';

import { useEffect, useState } from 'react';
import type { AnswerRecord, CismQuestion } from '@/types/cism';

interface AiCoachPanelProps {
  question: CismQuestion;
  answerRecord: AnswerRecord;
}

interface CoachMessage {
  role: 'assistant' | 'user';
  text: string;
}

export function AiCoachPanel({ question, answerRecord }: AiCoachPanelProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [followUp, setFollowUp] = useState('');

  // Reset coaching thread when switching to another question
  useEffect(() => {
    setOpen(false);
    setLoading(false);
    setError(null);
    setMessages([]);
    setInteractionId(null);
    setFollowUp('');
  }, [question.id]);

  const callCoach = async (customFollowUp?: string) => {
    setOpen(true);
    setLoading(true);
    setError(null);

    const priorMessages = [...messages];
    if (customFollowUp) {
      setMessages((prev) => [...prev, { role: 'user', text: customFollowUp }]);
    }

    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: question.domain,
          topic: question.topic,
          q: question.q,
          options: question.options,
          answer: question.answer,
          selected: answerRecord.selected,
          confidence: answerRecord.confidence,
          whyRight: question.whyRight,
          ...(customFollowUp ? { followUp: customFollowUp, history: priorMessages } : {}),
          ...(interactionId ? { previousInteractionId: interactionId } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to reach AI Coach.');
      }

      setInteractionId(data.interactionId || null);
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
      setFollowUp('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Coach request failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <div className="pt-2">
        <button
          type="button"
          onClick={() => void callCoach()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-sm cursor-pointer"
        >
          <span>✨</span>
          <span>Ask AI CISM Coach (Manager Mindset Breakdown)</span>
        </button>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl bg-slate-900 text-slate-100 p-4 border border-slate-800 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm">✨</span>
          <span className="text-xs font-bold uppercase tracking-wide text-indigo-300">
            AI CISM Coach
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs text-slate-400 hover:text-white cursor-pointer"
        >
          Hide
        </button>
      </div>

      {messages.length > 0 && (
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={
                m.role === 'user'
                  ? 'ml-8 p-2.5 rounded-xl bg-indigo-600/30 border border-indigo-400/30 text-xs text-indigo-100'
                  : 'p-3 rounded-xl bg-white/5 border border-white/10 text-xs sm:text-sm text-slate-100 whitespace-pre-wrap leading-relaxed'
              }
            >
              {m.text}
            </div>
          ))}
        </div>
      )}

      {loading && (
        <div className="text-xs text-indigo-200 animate-pulse">
          Analyzing Manager Mindset vs. Doer Trap...
        </div>
      )}

      {error && (
        <div className="p-2.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-xs text-rose-100">
          {error}
        </div>
      )}

      {messages.length > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = followUp.trim();
            if (!q || loading) return;
            void callCoach(q);
          }}
          className="flex gap-2 pt-1"
        >
          <input
            type="text"
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            placeholder="Ask a follow-up (e.g., Why isn't option B done before A?)..."
            className="flex-1 px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button
            type="submit"
            disabled={loading || !followUp.trim()}
            className="px-3.5 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
          >
            Ask
          </button>
        </form>
      )}
    </div>
  );
}
