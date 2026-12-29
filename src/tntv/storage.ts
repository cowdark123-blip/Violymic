import type {
  TntvCategory,
  TntvCategoryStat,
  TntvExamResult,
  TntvMistakeRecord,
  TntvQuestion,
  TntvState,
} from './types';
import { TNTV_CATEGORY_ORDER } from './types';

export const TNTV_STORAGE_KEY = 'tntv1_state_v1';

const MAX_MISTAKES = 60;
const MAX_EXAMS = 30;
const MAX_HISTORY_IDS = 240;
const MAX_HISTORY_TEMPLATES = 80;
const MAX_HISTORY_TARGETS = 400;

function emptyStats(): Record<TntvCategory, TntvCategoryStat> {
  const o = {} as Record<TntvCategory, TntvCategoryStat>;
  for (const c of TNTV_CATEGORY_ORDER) o[c] = { category: c, attempted: 0, correct: 0, lastPracticedAt: null };
  return o;
}

export function createDefaultTntvState(): TntvState {
  return {
    schemaVersion: 1,
    recentHistory: { ids: [], templateKeys: [], targetUnits: [] },
    statsByCategory: emptyStats(),
    examHistory: [],
    mistakes: [],
    totalAnswered: 0,
    totalCorrect: 0,
    examMinutes: 30,
    flexSlotCursor: 0,
    updatedAt: 0,
  };
}

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function sanitize(raw: unknown): TntvState {
  const base = createDefaultTntvState();
  if (typeof raw !== 'object' || raw === null) return base;
  const r = raw as Partial<TntvState>;
  if (r.schemaVersion !== 1) return base;
  const stats = emptyStats();
  for (const c of TNTV_CATEGORY_ORDER) {
    const s = r.statsByCategory?.[c];
    if (s && typeof s.attempted === 'number' && typeof s.correct === 'number') {
      stats[c] = { category: c, attempted: s.attempted, correct: s.correct, lastPracticedAt: s.lastPracticedAt ?? null };
    }
  }
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  return {
    schemaVersion: 1,
    recentHistory: {
      ids: arr<string>(r.recentHistory?.ids).slice(-MAX_HISTORY_IDS),
      templateKeys: arr<string>(r.recentHistory?.templateKeys).slice(-MAX_HISTORY_TEMPLATES),
      targetUnits: arr<string>(r.recentHistory?.targetUnits).slice(-MAX_HISTORY_TARGETS),
    },
    statsByCategory: stats,
    examHistory: arr<TntvExamResult>(r.examHistory).slice(0, MAX_EXAMS),
    mistakes: arr<TntvMistakeRecord>(r.mistakes).filter((m) => m && m.question && !m.resolved).slice(0, MAX_MISTAKES),
    totalAnswered: typeof r.totalAnswered === 'number' ? r.totalAnswered : 0,
    totalCorrect: typeof r.totalCorrect === 'number' ? r.totalCorrect : 0,
    examMinutes: r.examMinutes === 20 ? 20 : 30,
    flexSlotCursor: typeof r.flexSlotCursor === 'number' ? ((r.flexSlotCursor % 3) + 3) % 3 : 0,
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : 0,
  };
}

export function loadTntvState(): TntvState {
  if (!hasStorage()) return createDefaultTntvState();
  try {
    const s = window.localStorage.getItem(TNTV_STORAGE_KEY);
    return s ? sanitize(JSON.parse(s)) : createDefaultTntvState();
  } catch {
    return createDefaultTntvState();
  }
}

export function saveTntvState(state: TntvState): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(TNTV_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* quota or privacy mode: ignore */
  }
}

function capMistakes(list: TntvMistakeRecord[]): TntvMistakeRecord[] {
  if (list.length <= MAX_MISTAKES) return list;
  return [...list].sort((a, b) => b.lastWrongAt - a.lastWrongAt).slice(0, MAX_MISTAKES);
}

export function recordTntvAttempt(state: TntvState, q: TntvQuestion, isCorrect: boolean): TntvState {
  const now = Date.now();
  const prev = state.statsByCategory[q.category];
  const stat: TntvCategoryStat = {
    category: q.category,
    attempted: prev.attempted + 1,
    correct: prev.correct + (isCorrect ? 1 : 0),
    lastPracticedAt: now,
  };
  let mistakes = state.mistakes;
  const existing = mistakes.find((m) => m.id === q.id);
  if (isCorrect) {
    if (existing) mistakes = mistakes.filter((m) => m.id !== q.id);
  } else if (existing) {
    mistakes = mistakes.map((m) => (m.id === q.id ? { ...m, question: q, wrongCount: m.wrongCount + 1, lastWrongAt: now, resolved: false } : m));
  } else {
    mistakes = capMistakes([{ id: q.id, question: q, wrongCount: 1, lastWrongAt: now, resolved: false }, ...mistakes]);
  }
  return {
    ...state,
    statsByCategory: { ...state.statsByCategory, [q.category]: stat },
    totalAnswered: state.totalAnswered + 1,
    totalCorrect: state.totalCorrect + (isCorrect ? 1 : 0),
    mistakes,
    updatedAt: now,
  };
}

export function recordTntvExamResult(state: TntvState, result: TntvExamResult): TntvState {
  return {
    ...state,
    examHistory: [result, ...state.examHistory].slice(0, MAX_EXAMS),
    flexSlotCursor: result.mode === 'v8_exam' ? (state.flexSlotCursor + 1) % 3 : state.flexSlotCursor,
    updatedAt: Date.now(),
  };
}

function pushCapped(list: string[], add: string[], cap: number): string[] {
  const seen = new Set<string>();
  const merged = [...list, ...add];
  const out: string[] = [];
  for (let i = merged.length - 1; i >= 0; i--) {
    if (seen.has(merged[i])) continue;
    seen.add(merged[i]);
    out.push(merged[i]);
    if (out.length >= cap) break;
  }
  return out.reverse();
}

export function appendTntvRecentHistory(state: TntvState, questions: TntvQuestion[]): TntvState {
  const h = state.recentHistory;
  return {
    ...state,
    recentHistory: {
      ids: pushCapped(h.ids, questions.map((q) => q.id), MAX_HISTORY_IDS),
      templateKeys: pushCapped(h.templateKeys, questions.map((q) => q.templateKey), MAX_HISTORY_TEMPLATES),
      targetUnits: pushCapped(h.targetUnits, questions.flatMap((q) => q.targetUnits), MAX_HISTORY_TARGETS),
    },
    updatedAt: Date.now(),
  };
}

export function clearTntvRecentHistory(state: TntvState): TntvState {
  return { ...state, recentHistory: { ids: [], templateKeys: [], targetUnits: [] }, updatedAt: Date.now() };
}

export function resolveTntvMistake(state: TntvState, questionId: string): TntvState {
  return { ...state, mistakes: state.mistakes.filter((m) => m.id !== questionId), updatedAt: Date.now() };
}
