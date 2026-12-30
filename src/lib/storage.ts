import type { CismQuestion, DomainId, StudioState } from '@/types/cism';

export const STORAGE_KEY = 'cism_master_state_v2';
const LEGACY_STORAGE_KEY = 'cism_master_state_v1';

export function getTodayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayStr(): string {
  const y = new Date();
  y.setDate(y.getDate() - 1);
  return `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
}

export function defaultState(): StudioState {
  return {
    answers: {},
    flagged: {},
    cardMastery: {},
    mockHistory: [],
    customQuestions: [],
    streak: { count: 0, lastDay: null },
  };
}

function isValidDomain(val: unknown): val is DomainId {
  return val === 1 || val === 2 || val === 3 || val === 4;
}

function sanitizeCustomQuestion(raw: unknown): CismQuestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const domain = Number(r.domain);
  const answer = Number(r.answer);
  if (
    typeof r.id !== 'string' ||
    !isValidDomain(domain) ||
    typeof r.topic !== 'string' ||
    typeof r.q !== 'string' ||
    !Array.isArray(r.options) ||
    r.options.length !== 4 ||
    !r.options.every((o) => typeof o === 'string') ||
    !(answer === 0 || answer === 1 || answer === 2 || answer === 3) ||
    typeof r.whyRight !== 'string'
  ) {
    return null;
  }

  return {
    id: r.id.slice(0, 80),
    domain,
    topic: r.topic.trim().slice(0, 100),
    q: r.q.trim().slice(0, 1000),
    options: [
      r.options[0].trim().slice(0, 400),
      r.options[1].trim().slice(0, 400),
      r.options[2].trim().slice(0, 400),
      r.options[3].trim().slice(0, 400),
    ],
    answer,
    whyRight: r.whyRight.trim().slice(0, 800),
    whyWrong: Array.isArray(r.whyWrong)
      ? r.whyWrong.filter((w): w is string => typeof w === 'string').map((w) => w.trim().slice(0, 500))
      : [],
    source: r.source === 'ai' ? 'ai' : 'custom',
  };
}

export function sanitizeImportedState(parsed: unknown): StudioState {
  const base = defaultState();
  if (!parsed || typeof parsed !== 'object') return base;
  const data = parsed as Record<string, unknown>;

  if (data.answers && typeof data.answers === 'object') {
    for (const [qId, val] of Object.entries(data.answers as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const v = val as Record<string, unknown>;
      const conf = v.confidence === 'low' || v.confidence === 'high' ? v.confidence : 'med';
      if (typeof v.selected === 'number' && typeof v.correct === 'boolean') {
        base.answers[qId] = {
          selected: v.selected,
          correct: v.correct,
          confidence: conf,
          ts: typeof v.ts === 'string' ? v.ts : new Date().toISOString(),
          day: typeof v.day === 'string' ? v.day : getTodayStr(),
        };
      }
    }
  }

  if (data.flagged && typeof data.flagged === 'object') {
    for (const [qId, val] of Object.entries(data.flagged as Record<string, unknown>)) {
      if (val === true) base.flagged[qId] = true;
    }
  }

  if (data.cardMastery && typeof data.cardMastery === 'object') {
    for (const [fcId, val] of Object.entries(data.cardMastery as Record<string, unknown>)) {
      if (val === 'mastered' || val === 'review') {
        base.cardMastery[fcId] = val;
      }
    }
  }

  if (Array.isArray(data.mockHistory)) {
    base.mockHistory = data.mockHistory
      .filter((m): m is Record<string, unknown> => !!m && typeof m === 'object')
      .map((m, idx) => ({
        id: typeof m.id === 'string' ? m.id : `mock_imported_${idx}`,
        date: typeof m.date === 'string' ? m.date : new Date().toISOString(),
        total: typeof m.total === 'number' ? m.total : 0,
        correct: typeof m.correct === 'number' ? m.correct : 0,
        pct: typeof m.pct === 'number' ? m.pct : 0,
        byDomain: (m.byDomain as Record<DomainId, [number, number]>) || {
          1: [0, 0],
          2: [0, 0],
          3: [0, 0],
          4: [0, 0],
        },
        items: Array.isArray(m.items) ? m.items : undefined,
      }));
  }

  if (Array.isArray(data.customQuestions)) {
    base.customQuestions = data.customQuestions
      .map(sanitizeCustomQuestion)
      .filter((q): q is CismQuestion => q !== null);
  }

  if (data.streak && typeof data.streak === 'object') {
    const s = data.streak as Record<string, unknown>;
    base.streak = {
      count: typeof s.count === 'number' && s.count >= 0 ? s.count : 0,
      lastDay: typeof s.lastDay === 'string' ? s.lastDay : null,
    };
  }

  return base;
}

export function loadLocalState(): StudioState {
  if (typeof window === 'undefined') return defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return defaultState();
    return sanitizeImportedState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

export function saveLocalState(state: StudioState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function bumpStreak(prev: StudioState['streak']): StudioState['streak'] {
  const today = getTodayStr();
  if (prev.lastDay === today) return prev;
  const yesterday = getYesterdayStr();
  return {
    count: prev.lastDay === yesterday ? prev.count + 1 : 1,
    lastDay: today,
  };
}
