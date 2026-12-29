import React from 'react';
import type { TntvMcqPayload } from '../types';
import { TntvVisualIcon } from './TntvVisualIcon';

const TONE: Record<string, string> = {
  mint: 'bg-mint-soft text-mint-strong border-mint',
  sky: 'bg-sky-soft text-sky-strong border-sky',
  amber: 'bg-honey-soft text-honey-strong border-honey',
  coral: 'bg-peach-soft text-peach-strong border-peach',
};

/* ---------- Nhóm 1: mini mê cung vần ---------- */
function stableShuffle<T>(arr: T[], seedText: string): T[] {
  let seed = 0;
  for (const ch of seedText) seed = (seed * 31 + ch.codePointAt(0)!) >>> 0;
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const TntvMazeVisual: React.FC<{ maze: NonNullable<TntvMcqPayload['maze']> }> = ({ maze }) => {
  // Show the path cells mixed with decoys on a winding track (no solution highlighting).
  const cells = stableShuffle([...maze.pathLabels, ...maze.decoyLabels], maze.startLabel + maze.targetRhyme);
  const cols = 3;
  const rows = Math.ceil(cells.length / cols);
  const W = 300;
  const cw = W / cols;
  const H = 70 + rows * 62;
  return (
    <div className="rounded-card border-2 border-line bg-surface-elevated p-2" aria-label="Mê cung vần">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-sm">
        <rect x="6" y="6" width="96" height="40" rx="20" fill="var(--color-mint)" />
        <text x="54" y="32" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">
          {maze.startLabel}
        </text>
        <text x="110" y="32" fontSize="22" fill="var(--color-ink-muted)">➜</text>
        <rect x="150" y="6" width="144" height="40" rx="20" fill="var(--color-honey-soft)" stroke="var(--color-honey)" strokeWidth="2" />
        <text x="222" y="32" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--color-honey-strong)">
          vần {maze.targetRhyme}
        </text>
        {cells.map((label, i) => {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const x = c * cw + 6;
          const y = 64 + r * 62;
          return (
            <g key={`${label}-${i}`}>
              <rect x={x} y={y} width={cw - 12} height="50" rx="14" fill="var(--color-surface)" stroke="var(--color-line-strong)" strokeWidth="2" />
              <text x={x + (cw - 12) / 2} y={y + 33} textAnchor="middle" fontSize="20" fontWeight="800" fill="var(--color-ink)">
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* ---------- Nhóm 9: trứng nở chữ / hình gợi dáng chữ ---------- */
export const TntvLetterShowcase: React.FC<{ data: NonNullable<TntvMcqPayload['letterShowcase']> }> = ({ data }) => {
  if (data.variant === 'egg') {
    return (
      <div className="flex flex-col items-center gap-1">
        <svg viewBox="0 0 120 140" className="h-40 w-32" role="img" aria-label="Quả trứng nở chữ">
          <path d="M60 8 C95 8 112 70 112 92 C112 120 90 134 60 134 C30 134 8 120 8 92 C8 70 25 8 60 8Z" fill="#FFF3D6" stroke="#B8842F" strokeWidth="4" />
          <path d="M10 82 L28 70 L42 84 L58 68 L74 84 L90 70 L110 82" fill="none" stroke="#B8842F" strokeWidth="3.5" strokeLinejoin="round" />
          <text x="60" y="48" textAnchor="middle" fontSize="40" fontWeight="800" fill="var(--color-peach-strong)">{data.letter}</text>
          <circle cx="40" cy="108" r="3" fill="#E9C46A" />
          <circle cx="82" cy="112" r="4" fill="#E9C46A" />
        </svg>
        {data.hintLabel && <span className="text-sm font-bold text-ink-muted">{data.hintLabel}</span>}
      </div>
    );
  }
  if (data.variant === 'shape_hint') {
    return (
      <div className="flex items-center justify-center gap-4">
        {data.iconKey && <TntvVisualIcon iconKey={data.iconKey} size="lg" />}
        <span className="font-display text-7xl font-extrabold text-sky-strong" aria-label={`Chữ ${data.letter}`}>
          {data.letter}
        </span>
        {data.hintLabel && <span className="max-w-[9rem] text-sm font-bold text-ink-muted">{data.hintLabel}</span>}
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="rounded-card border-2 border-line bg-surface-elevated px-8 py-3 font-display text-7xl font-extrabold text-ink shadow-card">
        {data.letter}
      </span>
      {data.hintLabel && <span className="text-sm font-bold text-ink-muted">{data.hintLabel}</span>}
    </div>
  );
};

/* ---------- Nhóm 7: lưới 4x4 và ô chữ 5x5 ---------- */
export const TntvLetterGrid: React.FC<{
  cells: string[][];
  highlightChar?: string;
  label?: string;
}> = ({ cells, highlightChar, label }) => {
  const n = cells.length;
  const m = cells[0]?.length ?? n;
  return (
    <div className="mx-auto w-full max-w-xs">
      {label && <p className="mb-1 text-center text-sm font-bold text-sky-strong">{label}</p>}
      <div
        className="grid gap-1.5 rounded-card border-2 border-line bg-surface-elevated p-2"
        style={{ gridTemplateColumns: `repeat(${m}, minmax(0, 1fr))` }}
        role="table"
        aria-label={`Bảng chữ ${n} nhân ${m}`}
      >
        {cells.flatMap((row, r) =>
          row.map((ch, c) => (
            <span
              key={`${r}-${c}`}
              role="cell"
              className={`flex aspect-square items-center justify-center rounded-lg border-2 font-display text-xl font-extrabold sm:text-2xl ${
                highlightChar && ch === highlightChar
                  ? 'border-honey bg-honey-soft text-honey-strong'
                  : 'border-line bg-surface text-ink'
              }`}
            >
              {ch}
            </span>
          )),
        )}
      </div>
    </div>
  );
};

/* ---------- Cụm cảnh ---------- */
export const TntvSceneStrip: React.FC<{ iconKeys: string[] }> = ({ iconKeys }) => (
  <div
    className="flex flex-wrap items-center justify-center gap-2 rounded-card border-2 border-dashed border-line-strong bg-sky-soft/40 p-3"
    aria-label="Cảnh trong tranh"
  >
    {iconKeys.map((k, i) => (
      <TntvVisualIcon key={`${k}-${i}`} iconKey={k} size="md" bare />
    ))}
  </div>
);

/* ---------- Đuổi hình bắt chữ ---------- */
export const TntvRebusCard: React.FC<{ rebus: NonNullable<TntvMcqPayload['rebus']> }> = ({ rebus }) => (
  <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 rounded-card border-2 border-line bg-surface-elevated p-3">
    <TntvVisualIcon iconKey={rebus.leftIcon} size="lg" showLabel={false} />
    <span className="font-display text-4xl font-extrabold text-peach-strong" aria-label="cộng">
      {rebus.operator ?? '+'}
    </span>
    <TntvVisualIcon iconKey={rebus.rightIcon} size="lg" showLabel={false} />
    <span className="font-display text-4xl font-extrabold text-ink-muted" aria-label="bằng">=</span>
    <span className="flex h-20 w-20 items-center justify-center rounded-card border-2 border-dashed border-honey-strong bg-honey-soft font-display text-5xl font-extrabold text-honey-strong">
      ?
    </span>
  </div>
);

/* ---------- Token màu ---------- */
export const TntvColoredTokens: React.FC<{ tokens: NonNullable<TntvMcqPayload['coloredTokens']> }> = ({ tokens }) => (
  <div className="flex flex-wrap items-center justify-center gap-2">
    {tokens.map((t, i) => (
      <span
        key={`${t.text}-${i}`}
        className={`rounded-card border-2 px-3 py-1.5 font-display text-2xl font-extrabold ${TONE[t.toneColor] ?? TONE.sky}`}
      >
        {t.text}
      </span>
    ))}
  </div>
);

/* ---------- Đoạn thơ / văn ---------- */
export const TntvPassage: React.FC<{ passage: NonNullable<TntvMcqPayload['passage']> }> = ({ passage }) => (
  <figure className="rounded-card border-2 border-line bg-surface-elevated px-4 py-3 shadow-card">
    {passage.title && (
      <figcaption className="mb-1 text-center font-display text-base font-bold text-peach-strong">
        {passage.title}
      </figcaption>
    )}
    <div className={`space-y-0.5 text-lg leading-relaxed text-ink ${passage.isPoem ? 'text-center font-semibold' : ''}`}>
      {passage.lines.map((l, i) => (
        <p key={i}>{l}</p>
      ))}
    </div>
  </figure>
);

/* ---------- Khung chữ (wordBox) ---------- */
export const TntvWordBox: React.FC<{ words: string[]; highlight?: string }> = ({ words, highlight }) => (
  <div className="flex flex-wrap justify-center gap-2 rounded-card border-2 border-line-strong bg-surface p-3">
    {words.map((w, i) => (
      <span
        key={`${w}-${i}`}
        className={`rounded-lg border-2 px-3 py-1 font-display text-xl font-bold ${
          highlight && w === highlight ? 'border-honey bg-honey-soft text-honey-strong' : 'border-line bg-surface-elevated text-ink'
        }`}
      >
        {w}
      </span>
    ))}
  </div>
);
