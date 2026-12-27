import confetti from 'canvas-confetti';
import type { TopicId } from '../types';

export interface ExtraPrefs {
  highlightKeywords: boolean;
  allowCarryOver10: boolean;
  maxMistakesExam: 3 | 5;
  examMinutes: 15 | 20 | 30;
  enableTimer: boolean;
  topicTiming: Record<TopicId, { totalSeconds: number; count: number }>;
}

const EXTRA_PREFS_KEY = 'violympic_toan1_extra_prefs_v1';

function createEmptyTiming(): Record<TopicId, { totalSeconds: number; count: number }> {
  return {
    1: { totalSeconds: 0, count: 0 },
    2: { totalSeconds: 0, count: 0 },
    3: { totalSeconds: 0, count: 0 },
    4: { totalSeconds: 0, count: 0 },
    5: { totalSeconds: 0, count: 0 },
    6: { totalSeconds: 0, count: 0 },
    7: { totalSeconds: 0, count: 0 },
    8: { totalSeconds: 0, count: 0 },
  };
}

export function createDefaultExtraPrefs(): ExtraPrefs {
  return {
    highlightKeywords: true,
    allowCarryOver10: false,
    maxMistakesExam: 3,
    examMinutes: 20,
    enableTimer: true,
    topicTiming: createEmptyTiming(),
  };
}

export function loadExtraPrefs(): ExtraPrefs {
  const defaults = createDefaultExtraPrefs();
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(EXTRA_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ExtraPrefs>;
    const timing = createEmptyTiming();
    if (parsed.topicTiming && typeof parsed.topicTiming === 'object') {
      ([1, 2, 3, 4, 5, 6, 7, 8] as TopicId[]).forEach((id) => {
        const entry = parsed.topicTiming?.[id];
        if (entry && typeof entry.totalSeconds === 'number' && typeof entry.count === 'number') {
          timing[id] = {
            totalSeconds: Math.max(0, entry.totalSeconds),
            count: Math.max(0, Math.floor(entry.count)),
          };
        }
      });
    }
    return {
      highlightKeywords:
        typeof parsed.highlightKeywords === 'boolean'
          ? parsed.highlightKeywords
          : defaults.highlightKeywords,
      allowCarryOver10:
        typeof parsed.allowCarryOver10 === 'boolean'
          ? parsed.allowCarryOver10
          : defaults.allowCarryOver10,
      maxMistakesExam: parsed.maxMistakesExam === 5 ? 5 : 3,
      examMinutes:
        parsed.examMinutes === 15 || parsed.examMinutes === 30 ? parsed.examMinutes : 20,
      enableTimer:
        typeof parsed.enableTimer === 'boolean' ? parsed.enableTimer : defaults.enableTimer,
      topicTiming: timing,
    };
  } catch {
    return defaults;
  }
}

export function saveExtraPrefs(prefs: ExtraPrefs): void {
  if (typeof window === 'undefined' || !('localStorage' in window)) return;
  try {
    window.localStorage.setItem(EXTRA_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Silent fallback when storage quota is full
  }
}

export function resetExtraPrefs(): ExtraPrefs {
  const fresh = createDefaultExtraPrefs();
  saveExtraPrefs(fresh);
  return fresh;
}

export function formatElapsedTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatVietnameseDate(timestamp: number): string {
  const d = new Date(timestamp);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function fireGentleConfetti(reducedMotionOverride: boolean): void {
  if (typeof window === 'undefined') return;
  if (reducedMotionOverride) return;
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  try {
    confetti({
      particleCount: 55,
      spread: 68,
      origin: { y: 0.65 },
      disableForReducedMotion: true,
    });
  } catch {
    // Graceful no-op in headless/unsupported canvas environments
  }
}
