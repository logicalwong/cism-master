'use client';

import type { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_QUESTIONS } from '@/data/questions';
import {
  cloudDeleteAnswer,
  cloudInsertMockExam,
  cloudResetProgress,
  cloudSetFlag,
  cloudUpsertAnswer,
  cloudUpsertCustomQuestion,
  cloudUpsertFlashcard,
  fetchCloudState,
  mergeLocalAndCloudState,
  syncFullStateToCloud,
} from '@/lib/cloudSync';
import {
  bumpStreak,
  defaultState,
  getTodayStr,
  loadLocalState,
  sanitizeImportedState,
  saveLocalState,
} from '@/lib/storage';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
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
import { AuthModal } from './AuthModal';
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
  const [saveLabel, setSaveLabel] = useState('Local Sync');
  const [toast, setToast] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);

  const supabaseEnabled = isSupabaseConfigured();

  // Practice filters lifted here so Dashboard buttons can deep-link into Practice
  const [practiceDomain, setPracticeDomain] = useState<string>('all');
  const [practiceStatus, setPracticeStatus] = useState<PracticeStatusFilter>('all');

  // Inspecting a completed mock record from Dashboard
  const [inspectedMock, setInspectedMock] = useState<MockExamRecord | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef<StudioState>(state);
  stateRef.current = state;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // Hydrate local storage first
  useEffect(() => {
    const local = loadLocalState();
    setState(local);
    setHydrated(true);
  }, []);

  // Subscribe to Supabase Auth and merge/sync cloud data on sign-in
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;

    const hydrateCloudForUser = async (signedInUser: User) => {
      setSyncingCloud(true);
      try {
        const cloud = await fetchCloudState(supabase, signedInUser.id);
        const merged = mergeLocalAndCloudState(stateRef.current, cloud);
        if (!mounted) return;
        setState(merged);
        saveLocalState(merged);
        await syncFullStateToCloud(supabase, signedInUser.id, merged);
        if (mounted) {
          setSaveLabel('Cloud Synced');
        }
      } catch {
        if (mounted) {
          setSaveLabel('Local Fallback');
          showToast('Cloud sync failed — using local storage');
        }
      } finally {
        if (mounted) setSyncingCloud(false);
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      if (data.user) {
        setUser(data.user);
        void hydrateCloudForUser(data.user);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        void hydrateCloudForUser(nextUser);
      } else {
        setSaveLabel('Local Sync');
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [showToast]);

  const updateState = useCallback(
    (updater: (prev: StudioState) => StudioState) => {
      setState((prev) => {
        const next = updater(prev);
        if (saveLocalState(next)) {
          const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          setSaveLabel(user ? `Cloud · ${time}` : `Saved ${time}`);
        }
        return next;
      });
    },
    [user]
  );

  const runCloudOp = useCallback(
    (fn: () => Promise<void>) => {
      if (!user) return;
      fn().catch(() => {
        setSaveLabel('Sync pending');
      });
    },
    [user]
  );

  const allQuestions = useMemo(
    () => [...SEED_QUESTIONS, ...state.customQuestions],
    [state.customQuestions]
  );

  const handleAnswer = useCallback(
    (questionId: string, selected: number, correct: boolean, confidence: ConfidenceLevel) => {
      const record = {
        selected,
        correct,
        confidence,
        ts: new Date().toISOString(),
        day: getTodayStr(),
      };
      const nextStreak = bumpStreak(stateRef.current.streak);
      updateState((prev) => ({
        ...prev,
        answers: {
          ...prev.answers,
          [questionId]: record,
        },
        streak: nextStreak,
      }));
      const supabase = getSupabaseBrowserClient();
      if (supabase && user) {
        runCloudOp(() => cloudUpsertAnswer(supabase, user.id, questionId, record, nextStreak));
      }
    },
    [updateState, user, runCloudOp]
  );

  const handleToggleFlag = useCallback(
    (questionId: string) => {
      const nextFlagged = !stateRef.current.flagged[questionId];
      updateState((prev) => ({
        ...prev,
        flagged: {
          ...prev.flagged,
          [questionId]: nextFlagged,
        },
      }));
      const supabase = getSupabaseBrowserClient();
      if (supabase && user) {
        runCloudOp(() => cloudSetFlag(supabase, user.id, questionId, nextFlagged));
      }
    },
    [updateState, user, runCloudOp]
  );

  const handleClearAnswer = useCallback(
    (questionId: string) => {
      updateState((prev) => {
        const nextAnswers = { ...prev.answers };
        delete nextAnswers[questionId];
        return { ...prev, answers: nextAnswers };
      });
      const supabase = getSupabaseBrowserClient();
      if (supabase && user) {
        runCloudOp(() => cloudDeleteAnswer(supabase, user.id, questionId));
      }
    },
    [updateState, user, runCloudOp]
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
      const supabase = getSupabaseBrowserClient();
      if (supabase && user) {
        runCloudOp(() => cloudUpsertFlashcard(supabase, user.id, cardId, status));
      }
    },
    [updateState, showToast, user, runCloudOp]
  );

  const handleCompleteMock = useCallback(
    (record: MockExamRecord) => {
      const nextStreak = bumpStreak(stateRef.current.streak);
      updateState((prev) => ({
        ...prev,
        mockHistory: [record, ...prev.mockHistory],
        streak: nextStreak,
      }));
      showToast(`Mock scored: ${record.pct}%`);
      const supabase = getSupabaseBrowserClient();
      if (supabase && user) {
        runCloudOp(() => cloudInsertMockExam(supabase, user.id, record, nextStreak));
      }
    },
    [updateState, showToast, user, runCloudOp]
  );

  const handleAddCustomQuestion = useCallback(
    (q: CismQuestion) => {
      updateState((prev) => ({
        ...prev,
        customQuestions: [...prev.customQuestions, q],
      }));
      showToast('Custom question saved!');
      const supabase = getSupabaseBrowserClient();
      if (supabase && user) {
        runCloudOp(() => cloudUpsertCustomQuestion(supabase, user.id, q));
      }
    },
    [updateState, showToast, user, runCloudOp]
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
          const supabase = getSupabaseBrowserClient();
          if (supabase && user) {
            runCloudOp(() => syncFullStateToCloud(supabase, user.id, clean));
          }
          showToast(user ? 'Backup restored & synced to cloud!' : 'Backup restored!');
        } catch {
          showToast('Invalid JSON backup file');
        }
      };
      reader.readAsText(file);
    },
    [updateState, showToast, user, runCloudOp]
  );

  const handleConfirmReset = useCallback(() => {
    updateState((prev) => ({
      ...defaultState(),
      customQuestions: prev.customQuestions,
    }));
    setResetOpen(false);
    showToast('Progress cleared');
    const supabase = getSupabaseBrowserClient();
    if (supabase && user) {
      runCloudOp(() => cloudResetProgress(supabase, user.id));
    }
  }, [updateState, showToast, user, runCloudOp]);

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setSaveLabel('Local Sync');
    showToast('Signed out — local mode active');
  };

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
                  Nov 3, 2026 Outline · {allQuestions.length} Qs · {user ? 'Cloud Sync' : 'Local'}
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

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    syncingCloud ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                  }`}
                />
                {!hydrated ? 'Loading...' : syncingCloud ? 'Syncing...' : saveLabel}
              </span>

              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  title={`Signed in as ${user.email}`}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    supabaseEnabled
                      ? 'bg-slate-900 hover:bg-slate-800 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {supabaseEnabled ? 'Sign In' : 'Cloud Sync'}
                </button>
              )}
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

      {/* Auth Modal */}
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(msg) => showToast(msg)}
      />

      {/* Reset Confirmation Modal */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl">
            <h3 className="font-bold text-slate-900 text-lg">Reset all saved progress?</h3>
            <p className="text-sm text-slate-600 mt-2">
              This clears your saved answers, confidence ratings, flags, flashcard mastery, and mock
              exam history{user ? ' from both this browser and your Supabase account' : ''}. Custom
              questions are preserved.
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
