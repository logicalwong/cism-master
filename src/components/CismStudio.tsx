'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BASE_QUESTIONS } from '@/data/baseQuestions';
import {
  bumpStreak,
  defaultState,
  getTodayStr,
  loadLocalState,
  sanitizeImportedState,
  saveLocalState,
} from '@/lib/storage';
import type {
  CardMasteryStatus,
  CismQuestion,
  ConfidenceLevel,
  DomainId,
  MockExamRecord,
  PracticeStatusFilter,
  StudioState,
  StudioTab,
} from '@/types/cism';
import { DashboardTab } from './DashboardTab';
import { FlashcardsTab } from './FlashcardsTab';
import { MockExamTab } from './MockExamTab';
import { PracticeTab } from './PracticeTab';
import { RadarTab } from './RadarTab';

const TABS: { id: StudioTab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'practice', label: 'Practice' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'mock', label: 'Mock Exam' },
  { id: 'radar', label: 'Radar & Add' },
];

export function CismStudio() {
  const [state, setState] = useState<StudioState>(defaultState);
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<StudioTab>('dashboard');
  const [saveLabel, setSaveLabel] = useState('Auto-saved');
  const [toast, setToast] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  // Practice filters lifted here so Dashboard buttons can deep-link into Practice
  const [practiceDomain, setPracticeDomain] = useState<string>('all');
  const [practiceStatus, setPracticeStatus] = useState<PracticeStatusFilter>('all');

  // Inspecting a completed mock record from Dashboard
  const [inspectedMock, setInspectedMock] = useState<MockExamRecord | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setState(loadLocalState());
    setHydrated(true);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const updateState = useCallback((updater: (prev: StudioState) => StudioState) => {
    setState((prev) => {
      const next = updater(prev);
      if (saveLocalState(next)) {
        setSaveLabel(
          `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        );
      }
      return next;
    });
  }, []);

  const allQuestions = useMemo(
    () => [...BASE_QUESTIONS, ...state.customQuestions],
    [state.customQuestions]
  );

  const handleAnswer = useCallback(
    (questionId: string, selected: number, correct: boolean, confidence: ConfidenceLevel) => {
      updateState((prev) => ({
        ...prev,
        answers: {
          ...prev.answers,
          [questionId]: {
            selected,
            correct,
            confidence,
            ts: new Date().toISOString(),
            day: getTodayStr(),
          },
        },
        streak: bumpStreak(prev.streak),
      }));
    },
    [updateState]
  );

  const handleToggleFlag = useCallback(
    (questionId: string) => {
      updateState((prev) => ({
        ...prev,
        flagged: {
          ...prev.flagged,
          [questionId]: !prev.flagged[questionId],
        },
      }));
    },
    [updateState]
  );

  const handleClearAnswer = useCallback(
    (questionId: string) => {
      updateState((prev) => {
        const nextAnswers = { ...prev.answers };
        delete nextAnswers[questionId];
        return { ...prev, answers: nextAnswers };
      });
    },
    [updateState]
  );

  const handleSetMastery = useCallback(
    (cardId: string, status: CardMasteryStatus) => {
      updateState((prev) => ({
        ...prev,
        cardMastery: {
          ...prev.cardMastery,
          [cardId]: status,
        },
      }));
      showToast(status === 'mastered' ? 'Marked mastered!' : 'Kept in review queue');
    },
    [updateState, showToast]
  );

  const handleCompleteMock = useCallback(
    (record: MockExamRecord) => {
      updateState((prev) => ({
        ...prev,
        mockHistory: [record, ...prev.mockHistory],
        streak: bumpStreak(prev.streak),
      }));
      showToast(`Mock scored: ${record.pct}%`);
    },
    [updateState, showToast]
  );

  const handleAddCustomQuestion = useCallback(
    (q: CismQuestion) => {
      updateState((prev) => ({
        ...prev,
        customQuestions: [...prev.customQuestions, q],
      }));
      showToast('Custom question saved!');
    },
    [updateState, showToast]
  );

  const handleExport = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cism-master-backup-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported');
  }, [state, showToast]);

  const handleImport = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const clean = sanitizeImportedState(parsed);
          updateState(() => clean);
          showToast('Backup restored!');
        } catch {
          showToast('Invalid JSON backup file');
        }
      };
      reader.readAsText(file);
    },
    [updateState, showToast]
  );

  const handleConfirmReset = useCallback(() => {
    updateState((prev) => ({
      ...defaultState(),
      customQuestions: prev.customQuestions,
    }));
    setResetOpen(false);
    showToast('Progress cleared');
  }, [updateState, showToast]);

  return (
    <>
      {/* Top Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16 gap-3">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-700 to-indigo-700 flex items-center justify-center text-white font-extrabold text-sm shadow-sm">
                CM
              </div>
              <div>
                <div className="font-bold text-slate-900 leading-tight text-sm sm:text-base">
                  CISM Master
                </div>
                <div className="text-[11px] text-slate-500 leading-tight hidden sm:block">
                  Nov 3, 2026 Outline · {allQuestions.length} Qs · Local Sync
                </div>
              </div>
            </div>

            <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
              {TABS.map((t) => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      if (t.id !== 'mock') setInspectedMock(null);
                      setActiveTab(t.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                      isActive
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </nav>

            <div className="hidden md:flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {hydrated ? saveLabel : 'Loading...'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'dashboard' && (
          <DashboardTab
            state={state}
            questions={allQuestions}
            onStartDaily={() => {
              setPracticeDomain('all');
              setPracticeStatus('unanswered');
              setActiveTab('practice');
            }}
            onReviewMissed={() => {
              setPracticeDomain('all');
              setPracticeStatus('missed');
              setActiveTab('practice');
            }}
            onDrillDomain={(domain: DomainId) => {
              setPracticeDomain(String(domain));
              setPracticeStatus('all');
              setActiveTab('practice');
            }}
            onGoMock={() => {
              setInspectedMock(null);
              setActiveTab('mock');
            }}
            onInspectMock={(record) => {
              setInspectedMock(record);
              setActiveTab('mock');
            }}
            onExport={handleExport}
            onImport={handleImport}
            onOpenReset={() => setResetOpen(true)}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeTab
            state={state}
            questions={allQuestions}
            domainFilter={practiceDomain}
            statusFilter={practiceStatus}
            onDomainFilterChange={setPracticeDomain}
            onStatusFilterChange={setPracticeStatus}
            onAnswer={handleAnswer}
            onToggleFlag={handleToggleFlag}
            onClearAnswer={handleClearAnswer}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardsTab state={state} onSetMastery={handleSetMastery} />
        )}

        {activeTab === 'mock' && (
          <MockExamTab
            questions={allQuestions}
            inspectedRecord={inspectedMock}
            onClearInspected={() => setInspectedMock(null)}
            onCompleteMock={handleCompleteMock}
            onBackToDashboard={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'radar' && <RadarTab onAddCustomQuestion={handleAddCustomQuestion} />}
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium shadow-lg">
          {toast}
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl">
            <h3 className="font-bold text-slate-900 text-lg">Reset all saved progress?</h3>
            <p className="text-sm text-slate-600 mt-2">
              This clears your saved answers, confidence ratings, flags, flashcard mastery, and mock
              exam history. Custom questions are preserved.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
              >
                Reset Progress
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
