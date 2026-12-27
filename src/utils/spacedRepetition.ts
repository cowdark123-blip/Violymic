import { getTopicMeta, TRAP_LABELS } from '../contracts';
import type { Grade, MistakeRecord, MistakeSource, Question, TopicId, TrapTag } from '../types';

const FIRST_CORRECT_REVIEW_DELAY_MS = 4 * 60 * 60 * 1000; // 4 hours before 2nd confirmation
const MAX_STORED_MISTAKES = 200;

function cloneQuestion(question: Question): Question {
  return JSON.parse(JSON.stringify(question)) as Question;
}

function buildMistakeId(question: Question): string {
  const g = question.grade ?? 1;
  return `m_g${g}_${question.topic}_${question.id}`;
}

export interface UpsertMistakeInput {
  question: Question;
  source: MistakeSource;
  wrongAnswer: string;
  now?: number;
}

export function upsertMistake(
  mistakes: MistakeRecord[],
  input: UpsertMistakeInput,
): MistakeRecord[] {
  const now = input.now ?? Date.now();
  const snapshot = cloneQuestion(input.question);
  const grade: Grade = snapshot.grade ?? 1;

  const existingIndex = mistakes.findIndex(
    (m) =>
      m.questionSnapshot.id === snapshot.id ||
      ((m.grade ?? m.questionSnapshot.grade ?? 1) === grade &&
        m.questionSnapshot.topic === snapshot.topic &&
        m.questionSnapshot.promptText === snapshot.promptText &&
        m.questionSnapshot.correctAnswer === snapshot.correctAnswer),
  );

  if (existingIndex >= 0) {
    const existing = mistakes[existingIndex];
    const updated: MistakeRecord = {
      ...existing,
      grade,
      questionSnapshot: snapshot,
      source: input.source,
      wrongAnswer: input.wrongAnswer,
      trapTag: snapshot.trapTag ?? existing.trapTag,
      wrongCount: existing.wrongCount + 1,
      consecutiveCorrect: 0,
      graduated: false,
      lastWrongAt: now,
      nextReviewAt: now,
    };

    const next = [...mistakes];
    next[existingIndex] = updated;
    return next;
  }

  const created: MistakeRecord = {
    id: buildMistakeId(snapshot),
    grade,
    questionSnapshot: snapshot,
    source: input.source,
    wrongAnswer: input.wrongAnswer,
    trapTag: snapshot.trapTag,
    wrongCount: 1,
    consecutiveCorrect: 0,
    graduated: false,
    createdAt: now,
    lastWrongAt: now,
    nextReviewAt: now,
  };

  const next = [created, ...mistakes];
  if (next.length <= MAX_STORED_MISTAKES) {
    return next;
  }

  // Prefer trimming oldest graduated items first before active ones
  const active = next.filter((m) => !m.graduated);
  const graduated = next
    .filter((m) => m.graduated)
    .sort((a, b) => b.lastWrongAt - a.lastWrongAt);
  return [...active, ...graduated].slice(0, MAX_STORED_MISTAKES);
}

export function recordMistakeReview(
  mistakes: MistakeRecord[],
  mistakeId: string,
  isCorrect: boolean,
  wrongAnswer?: string,
  now = Date.now(),
): MistakeRecord[] {
  return mistakes.map((record) => {
    if (record.id !== mistakeId) return record;

    if (isCorrect) {
      const nextConsecutive = record.consecutiveCorrect + 1;
      const graduated = nextConsecutive >= 2;
      return {
        ...record,
        consecutiveCorrect: nextConsecutive,
        graduated,
        nextReviewAt: graduated ? now : now + FIRST_CORRECT_REVIEW_DELAY_MS,
      };
    }

    return {
      ...record,
      wrongAnswer: wrongAnswer ?? record.wrongAnswer,
      wrongCount: record.wrongCount + 1,
      consecutiveCorrect: 0,
      graduated: false,
      lastWrongAt: now,
      nextReviewAt: now,
    };
  });
}

export function getActiveMistakes(mistakes: MistakeRecord[]): MistakeRecord[] {
  return mistakes
    .filter((m) => !m.graduated)
    .sort((a, b) => {
      if (a.nextReviewAt !== b.nextReviewAt) {
        return a.nextReviewAt - b.nextReviewAt;
      }
      return b.lastWrongAt - a.lastWrongAt;
    });
}

export function getDueMistakes(mistakes: MistakeRecord[], now = Date.now()): MistakeRecord[] {
  return getActiveMistakes(mistakes).filter((m) => m.nextReviewAt <= now);
}

export interface WeakAreaSummary {
  key: string;
  kind: 'trap' | 'topic';
  label: string;
  count: number;
  activeCount: number;
  trapTag?: TrapTag;
  topic?: TopicId;
}

export function getTopWeakAreas(
  mistakes: MistakeRecord[],
  limit = 3,
  grade: Grade = 1,
): WeakAreaSummary[] {
  const byTrap = new Map<TrapTag, { total: number; active: number }>();
  const byTopic = new Map<TopicId, { total: number; active: number }>();

  for (const m of mistakes) {
    const weight = Math.max(1, m.wrongCount);
    const activeWeight = m.graduated ? 0 : 1;

    if (m.trapTag) {
      const prev = byTrap.get(m.trapTag) ?? { total: 0, active: 0 };
      byTrap.set(m.trapTag, {
        total: prev.total + weight,
        active: prev.active + activeWeight,
      });
    }

    const topicId = m.questionSnapshot.topic;
    const prevTopic = byTopic.get(topicId) ?? { total: 0, active: 0 };
    byTopic.set(topicId, {
      total: prevTopic.total + weight,
      active: prevTopic.active + activeWeight,
    });
  }

  const summaries: WeakAreaSummary[] = [];

  for (const [trapTag, stats] of byTrap.entries()) {
    summaries.push({
      key: `trap:${trapTag}`,
      kind: 'trap',
      label: TRAP_LABELS[trapTag],
      count: stats.total,
      activeCount: stats.active,
      trapTag,
    });
  }

  if (summaries.length < limit) {
    for (const [topic, stats] of byTopic.entries()) {
      summaries.push({
        key: `topic:${topic}`,
        kind: 'topic',
        label: getTopicMeta(grade, topic).title,
        count: stats.total,
        activeCount: stats.active,
        topic,
      });
    }
  }

  return summaries
    .sort((a, b) => {
      if (b.activeCount !== a.activeCount) return b.activeCount - a.activeCount;
      return b.count - a.count;
    })
    .slice(0, limit);
}
