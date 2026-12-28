import confetti from 'canvas-confetti';
import { formatViNumber } from '../generators/vietnameseNumbers';

export function formatAnswerWithUnit(value: string, unit?: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const formatted = /^\d{4,}$/.test(trimmed)
    ? formatViNumber(Number(trimmed))
    : trimmed;
  const cleanUnit = unit?.trim();
  if (!cleanUnit) return formatted;
  if (formatted.toLowerCase().endsWith(cleanUnit.toLowerCase())) {
    return formatted;
  }
  return `${formatted} ${cleanUnit}`;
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
