import React from 'react';
import { TRACK_LABELS, type AppSubject, type AppTrack } from '../../contracts';
import { playClick } from '../../utils/sound';
import type { Grade } from '../../types';

const ORDER: AppTrack[] = ['math_1', 'math_4', 'tntv_1'];

export function currentTrack(subject: AppSubject, grade: Grade): AppTrack {
  if (subject === 'tntv1') return 'tntv_1';
  return grade === 4 ? 'math_4' : 'math_1';
}

const ACTIVE: Record<AppTrack, string> = {
  math_1: 'bg-mint text-on-accent',
  math_4: 'bg-sky text-on-accent',
  tntv_1: 'bg-peach text-on-accent',
};

/** Compact L1 | L4 | TV 1 pill, safe at 390px width. */
export const TrackSwitcher: React.FC<{
  active: AppTrack;
  onChange: (t: AppTrack) => void;
  size?: 'sm' | 'md';
  className?: string;
}> = ({ active, onChange, size = 'md', className = '' }) => (
  <div
    role="group"
    aria-label="Chuyển môn học: Toán lớp 1, Toán lớp 4, Tiếng Việt lớp 1"
    className={`inline-flex shrink-0 items-center rounded-pill border-2 border-line-strong bg-surface p-0.5 ${className}`}
  >
    {ORDER.map((t) => {
      const on = active === t;
      return (
        <button
          key={t}
          type="button"
          aria-pressed={on}
          aria-label={`Chuyển sang ${TRACK_LABELS[t].name}`}
          onClick={() => {
            if (on) return;
            playClick();
            onChange(t);
          }}
          className={`rounded-pill font-display font-bold whitespace-nowrap transition-colors ${
            size === 'sm' ? 'min-h-[32px] px-2.5 py-0.5 text-xs' : 'min-h-[42px] px-3.5 py-1.5 text-sm'
          } ${on ? `${ACTIVE[t]} shadow-card` : 'text-ink-muted hover:text-ink'}`}
        >
          {TRACK_LABELS[t].short}
        </button>
      );
    })}
  </div>
);

export default TrackSwitcher;
