import React from 'react';
import type { CountingVisualPayload } from '../types';
import { ICON_VI_NAMES, VectorIcon } from './vectorIcons';

interface CountingVisualProps {
  payload: CountingVisualPayload;
  compact?: boolean;
  className?: string;
}

const MAX_PER_ROW = 5;

export const CountingVisual: React.FC<CountingVisualProps> = ({
  payload,
  compact = false,
  className = '',
}) => {
  const { groups, operator } = payload;

  const cellW = compact ? 38 : 46;
  const cellH = compact ? 38 : 46;
  const iconScale = compact ? 0.85 : 1.02;
  const padX = compact ? 14 : 18;
  const padY = compact ? 14 : 18;
  const groupGap = operator ? (compact ? 46 : 56) : (compact ? 18 : 24);
  const labelHeight = groups.some((g) => Boolean(g.label)) ? 24 : 0;

  const groupMetrics = groups.map((g) => {
    const safeCount = Math.max(0, Math.min(30, g.count));
    const cols = Math.max(1, Math.min(MAX_PER_ROW, safeCount));
    const rows = Math.max(1, Math.ceil(safeCount / MAX_PER_ROW));
    const tenGroupGaps = Math.floor((rows - 1) / 2) * 8;
    const width = cols * cellW + padX * 2;
    const height = rows * cellH + padY * 2 + tenGroupGaps + labelHeight;
    return { safeCount, cols, rows, width, height };
  });

  const maxGroupHeight = Math.max(88, ...groupMetrics.map((m) => m.height));
  const outerPad = 14;
  const totalWidth =
    outerPad * 2 +
    groupMetrics.reduce((sum, m) => sum + m.width, 0) +
    Math.max(0, groups.length - 1) * groupGap;
  const totalHeight = maxGroupHeight + outerPad * 2;

  const ariaParts = groups.map((g) => {
    const itemName = ICON_VI_NAMES[g.item];
    if (g.crossedOut && g.crossedOut > 0) {
      return `${g.count} ${itemName}, gạch bỏ ${g.crossedOut}`;
    }
    return `${g.count} ${itemName}`;
  });
  const opText = operator === '+' ? ' cộng ' : operator === '-' ? ' trừ ' : ', ';
  const ariaLabel = `Hình đếm đồ vật: ${ariaParts.join(opText)}`;

  let cursorX = outerPad;

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <svg
        viewBox={`0 0 ${totalWidth} ${totalHeight}`}
        className="w-full h-auto max-w-[560px]"
        role="img"
        aria-label={ariaLabel}
      >
        {groups.map((group, gIdx) => {
          const m = groupMetrics[gIdx];
          const gx = cursorX;
          const gy = outerPad + (maxGroupHeight - m.height) / 2;
          const crossedOut = Math.max(0, Math.min(m.safeCount, group.crossedOut ?? 0));
          const crossedStart = m.safeCount - crossedOut;
          const nextCursorX = gx + m.width + groupGap;
          const opCenterX = gx + m.width + groupGap / 2;
          const opCenterY = totalHeight / 2;
          cursorX = nextCursorX;

          const bgFill =
            gIdx % 2 === 0 ? 'var(--color-surface-elevated)' : 'var(--color-surface)';

          return (
            <g key={gIdx}>
              <rect
                x={gx}
                y={gy}
                width={m.width}
                height={m.height}
                rx={16}
                fill={bgFill}
                stroke="var(--color-line-strong)"
                strokeWidth={2}
              />

              {/* Subtle 5-group divider line when there are multiple rows */}
              {m.rows >= 2 &&
                Array.from({ length: m.rows - 1 }).map((_, rIdx) => {
                  const isTenBreak = (rIdx + 1) % 2 === 0;
                  const extraAbove = Math.floor(rIdx / 2) * 8;
                  const lineY =
                    gy + padY + (rIdx + 1) * cellH + extraAbove + (isTenBreak ? 4 : 0);
                  return (
                    <line
                      key={rIdx}
                      x1={gx + padX}
                      y1={lineY}
                      x2={gx + m.width - padX}
                      y2={lineY}
                      stroke="var(--color-line)"
                      strokeWidth={isTenBreak ? 1.8 : 1.1}
                      strokeDasharray={isTenBreak ? '5 4' : '2 4'}
                    />
                  );
                })}

              {Array.from({ length: m.safeCount }).map((_, idx) => {
                const row = Math.floor(idx / MAX_PER_ROW);
                const col = idx % MAX_PER_ROW;
                const extraGap = Math.floor(row / 2) * 8;
                const ix = gx + padX + col * cellW + cellW / 2;
                const iy = gy + padY + row * cellH + cellH / 2 + extraGap;
                const isCrossed = idx >= crossedStart;

                return (
                  <g key={idx}>
                    <VectorIcon
                      name={group.item}
                      x={ix}
                      y={iy}
                      scale={iconScale}
                      opacity={isCrossed ? 0.38 : 1}
                    />
                    {isCrossed && (
                      <line
                        x1={ix - 14 * iconScale}
                        y1={iy + 14 * iconScale}
                        x2={ix + 14 * iconScale}
                        y2={iy - 14 * iconScale}
                        stroke="var(--color-danger)"
                        strokeWidth={3.2}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}

              {group.label && (
                <text
                  x={gx + m.width / 2}
                  y={gy + m.height - 8}
                  textAnchor="middle"
                  fill="var(--color-ink-muted)"
                  fontSize={compact ? 12 : 13.5}
                  fontWeight={700}
                  style={{ fontFamily: 'var(--font-body)' }}
                >
                  {group.label}
                </text>
              )}

              {operator && gIdx < groups.length - 1 && (
                <g transform={`translate(${opCenterX}, ${opCenterY})`}>
                  <circle
                    cx={0}
                    cy={0}
                    r={compact ? 16 : 20}
                    fill={
                      operator === '+'
                        ? 'var(--color-mint-soft)'
                        : 'var(--color-peach-soft)'
                    }
                    stroke={
                      operator === '+'
                        ? 'var(--color-mint-strong)'
                        : 'var(--color-peach-strong)'
                    }
                    strokeWidth={2.2}
                  />
                  <text
                    x={0}
                    y={compact ? 6 : 7}
                    textAnchor="middle"
                    fill={
                      operator === '+'
                        ? 'var(--color-mint-strong)'
                        : 'var(--color-peach-strong)'
                    }
                    fontSize={compact ? 22 : 26}
                    fontWeight={800}
                    style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {operator === '-' ? '−' : '+'}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
