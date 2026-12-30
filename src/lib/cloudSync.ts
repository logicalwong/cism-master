import type { SupabaseClient } from '@supabase/supabase-js';
import { defaultState } from '@/lib/storage';
import type {
  AnswerRecord,
  CardMasteryStatus,
  CismQuestion,
  DomainId,
  MockExamItemResult,
  MockExamRecord,
  StudioState,
  StudyStreak,
} from '@/types/cism';

export async function fetchCloudState(
  supabase: SupabaseClient,
  userId: string
): Promise<StudioState> {
  const [profileRes, answersRes, flagsRes, cardsRes, mocksRes, customRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('streak_count, streak_last_day')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('user_answers')
      .select('question_id, selected_option, is_correct, confidence, answered_day, updated_at')
      .eq('user_id', userId),
    supabase.from('user_flags').select('question_id').eq('user_id', userId),
    supabase
      .from('flashcard_progress')
      .select('flashcard_id, status')
      .eq('user_id', userId),
    supabase
      .from('mock_exams')
      .select('id, total_questions, correct_count, score_pct, by_domain, items, completed_at')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false }),
    supabase
      .from('custom_questions')
      .select(
        'id, domain, topic, question_text, options, correct_answer, why_right, why_wrong, source'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
  ]);

  const firstError =
    profileRes.error ||
    answersRes.error ||
    flagsRes.error ||
    cardsRes.error ||
    mocksRes.error ||
    customRes.error;

  if (firstError) {
    throw firstError;
  }

  const state = defaultState();

  if (profileRes.data) {
    state.streak = {
      count: profileRes.data.streak_count ?? 0,
      lastDay: profileRes.data.streak_last_day ?? null,
    };
  }

  for (const row of answersRes.data || []) {
    state.answers[row.question_id] = {
      selected: row.selected_option,
      correct: row.is_correct,
      confidence: row.confidence,
      day: row.answered_day,
      ts: row.updated_at,
    };
  }

  for (const row of flagsRes.data || []) {
    state.flagged[row.question_id] = true;
  }

  for (const row of cardsRes.data || []) {
    state.cardMastery[row.flashcard_id] = row.status as CardMasteryStatus;
  }

  state.mockHistory = (mocksRes.data || []).map((row) => ({
    id: row.id,
    date: row.completed_at,
    total: row.total_questions,
    correct: row.correct_count,
    pct: row.score_pct,
    byDomain: row.by_domain as Record<DomainId, [number, number]>,
    items: (row.items as MockExamItemResult[] | null) ?? undefined,
  }));

  state.customQuestions = (customRes.data || []).map((row) => ({
    id: row.id,
    domain: row.domain as DomainId,
    topic: row.topic,
    q: row.question_text,
    options: row.options as [string, string, string, string],
    answer: row.correct_answer as 0 | 1 | 2 | 3,
    whyRight: row.why_right,
    whyWrong: (row.why_wrong as string[]) || [],
    source: row.source === 'ai' ? 'ai' : 'custom',
  }));

  return state;
}

export function mergeLocalAndCloudState(local: StudioState, cloud: StudioState): StudioState {
  // Merge answers keeping the most recent timestamp per question
  const answers: Record<string, AnswerRecord> = { ...local.answers };
  for (const [qId, cAns] of Object.entries(cloud.answers)) {
    const lAns = answers[qId];
    if (!lAns || new Date(cAns.ts).getTime() >= new Date(lAns.ts).getTime()) {
      answers[qId] = cAns;
    }
  }

  // Union flags
  const flagged: Record<string, boolean> = { ...local.flagged, ...cloud.flagged };

  // Cloud takes precedence on flashcard mastery unless only local exists
  const cardMastery: Record<string, CardMasteryStatus> = {
    ...local.cardMastery,
    ...cloud.cardMastery,
  };

  // Deduplicate mock exams by id, newest first
  const mockMap = new Map<string, MockExamRecord>();
  for (const m of [...cloud.mockHistory, ...local.mockHistory]) {
    if (!mockMap.has(m.id)) mockMap.set(m.id, m);
  }
  const mockHistory = [...mockMap.values()].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  // Deduplicate custom questions by id
  const cqMap = new Map<string, CismQuestion>();
  for (const q of [...cloud.customQuestions, ...local.customQuestions]) {
    if (!cqMap.has(q.id)) cqMap.set(q.id, q);
  }
  const customQuestions = [...cqMap.values()];

  // Keep higher / fresher streak
  const streak: StudyStreak =
    (cloud.streak.count || 0) >= (local.streak.count || 0) ? cloud.streak : local.streak;

  return {
    answers,
    flagged,
    cardMastery,
    mockHistory,
    customQuestions,
    streak,
  };
}

export async function syncFullStateToCloud(
  supabase: SupabaseClient,
  userId: string,
  state: StudioState
): Promise<void> {
  const ops: PromiseLike<unknown>[] = [
    supabase.from('profiles').upsert({
      user_id: userId,
      streak_count: state.streak.count || 0,
      streak_last_day: state.streak.lastDay,
      updated_at: new Date().toISOString(),
    }),
  ];

  const answerRows = Object.entries(state.answers).map(([questionId, a]) => ({
    user_id: userId,
    question_id: questionId,
    selected_option: a.selected,
    is_correct: a.correct,
    confidence: a.confidence,
    answered_day: a.day,
    updated_at: a.ts,
  }));
  if (answerRows.length) {
    ops.push(supabase.from('user_answers').upsert(answerRows));
  }

  const flagRows = Object.entries(state.flagged)
    .filter(([, v]) => v)
    .map(([questionId]) => ({
      user_id: userId,
      question_id: questionId,
    }));
  if (flagRows.length) {
    ops.push(supabase.from('user_flags').upsert(flagRows));
  }

  const cardRows = Object.entries(state.cardMastery).map(([flashcardId, status]) => ({
    user_id: userId,
    flashcard_id: flashcardId,
    status,
    updated_at: new Date().toISOString(),
  }));
  if (cardRows.length) {
    ops.push(supabase.from('flashcard_progress').upsert(cardRows));
  }

  const mockRows = state.mockHistory.map((m) => ({
    id: m.id,
    user_id: userId,
    total_questions: m.total,
    correct_count: m.correct,
    score_pct: m.pct,
    by_domain: m.byDomain,
    items: m.items ?? null,
    completed_at: m.date,
  }));
  if (mockRows.length) {
    ops.push(supabase.from('mock_exams').upsert(mockRows));
  }

  const customRows = state.customQuestions.map((q) => ({
    id: q.id,
    user_id: userId,
    domain: q.domain,
    topic: q.topic,
    question_text: q.q,
    options: q.options,
    correct_answer: q.answer,
    why_right: q.whyRight,
    why_wrong: q.whyWrong,
    source: q.source === 'ai' ? 'ai' : 'custom',
  }));
  if (customRows.length) {
    ops.push(supabase.from('custom_questions').upsert(customRows));
  }

  await Promise.all(ops);
}

export async function cloudUpsertAnswer(
  supabase: SupabaseClient,
  userId: string,
  questionId: string,
  record: AnswerRecord,
  streak: StudyStreak
): Promise<void> {
  await Promise.all([
    supabase.from('user_answers').upsert({
      user_id: userId,
      question_id: questionId,
      selected_option: record.selected,
      is_correct: record.correct,
      confidence: record.confidence,
      answered_day: record.day,
      updated_at: record.ts,
    }),
    supabase.from('profiles').upsert({
      user_id: userId,
      streak_count: streak.count,
      streak_last_day: streak.lastDay,
      updated_at: new Date().toISOString(),
    }),
  ]);
}

export async function cloudDeleteAnswer(
  supabase: SupabaseClient,
  userId: string,
  questionId: string
): Promise<void> {
  await supabase
    .from('user_answers')
    .delete()
    .eq('user_id', userId)
    .eq('question_id', questionId);
}

export async function cloudSetFlag(
  supabase: SupabaseClient,
  userId: string,
  questionId: string,
  flagged: boolean
): Promise<void> {
  if (flagged) {
    await supabase.from('user_flags').upsert({ user_id: userId, question_id: questionId });
  } else {
    await supabase
      .from('user_flags')
      .delete()
      .eq('user_id', userId)
      .eq('question_id', questionId);
  }
}

export async function cloudUpsertFlashcard(
  supabase: SupabaseClient,
  userId: string,
  flashcardId: string,
  status: CardMasteryStatus
): Promise<void> {
  await supabase.from('flashcard_progress').upsert({
    user_id: userId,
    flashcard_id: flashcardId,
    status,
    updated_at: new Date().toISOString(),
  });
}

export async function cloudInsertMockExam(
  supabase: SupabaseClient,
  userId: string,
  record: MockExamRecord,
  streak: StudyStreak
): Promise<void> {
  await Promise.all([
    supabase.from('mock_exams').upsert({
      id: record.id,
      user_id: userId,
      total_questions: record.total,
      correct_count: record.correct,
      score_pct: record.pct,
      by_domain: record.byDomain,
      items: record.items ?? null,
      completed_at: record.date,
    }),
    supabase.from('profiles').upsert({
      user_id: userId,
      streak_count: streak.count,
      streak_last_day: streak.lastDay,
      updated_at: new Date().toISOString(),
    }),
  ]);
}

export async function cloudUpsertCustomQuestion(
  supabase: SupabaseClient,
  userId: string,
  q: CismQuestion
): Promise<void> {
  await supabase.from('custom_questions').upsert({
    id: q.id,
    user_id: userId,
    domain: q.domain,
    topic: q.topic,
    question_text: q.q,
    options: q.options,
    correct_answer: q.answer,
    why_right: q.whyRight,
    why_wrong: q.whyWrong,
    source: q.source === 'ai' ? 'ai' : 'custom',
  });
}

export async function cloudResetProgress(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  await Promise.all([
    supabase.from('user_answers').delete().eq('user_id', userId),
    supabase.from('user_flags').delete().eq('user_id', userId),
    supabase.from('flashcard_progress').delete().eq('user_id', userId),
    supabase.from('mock_exams').delete().eq('user_id', userId),
    supabase.from('profiles').upsert({
      user_id: userId,
      streak_count: 0,
      streak_last_day: null,
      updated_at: new Date().toISOString(),
    }),
  ]);
}
