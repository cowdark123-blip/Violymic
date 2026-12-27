import React from 'react';
import type { BalanceScaleVisualPayload } from '../types';
import { ICON_VI_NAMES, VectorIcon } from './vectorIcons';

interface BalanceScaleVisualProps {
  payload: BalanceScaleVisualPayload;
  compact?: boolean;
  className?: string;
}

export const BalanceScaleVisual: React.FC<BalanceScaleVisualProps> = ({
  payload,
  compact = false,
  className = '',
}) => {
  const { scales } = payload;
  const count = Math.max(1, scales.length);

  const singleW = 310;
  const singleH = 216;
  const gap = 16;
  const totalW = count === 1 ? 360 : count * singleW + (count - 1) * gap;
  const totalH = singleH;

  const ariaParts = scales.map((s, idx) => {
    const relation =
      s.leftWeight > s.rightWeight
        ? 'nặng hơn'
        : s.leftWeight < s.rightWeight
          ? 'nhẹ hơn'
          : 'nặng bằng';
    return `Cân ${idx + 1}: bên trái ${s.leftLabel} (${ICON_VI_NAMES[s.leftItem]}) ${relation} bên phải ${s.rightLabel} (${ICON_VI_NAMES[s.rightItem]})`;
  });

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <svg
        viewBox={`0 0 ${totalW} ${totalH}`}
        className={`w-full h-auto ${count === 1 ? 'max-w-[380px]' : 'max-w-[660px]'}`}
        role="img"
        aria-label={`Hình cân thăng bằng. ${ariaParts.join('. ')}.`}
      >
        {scales.map((scale, idx) => {
          const cardX = count === 1 ? 10 : idx * (singleW + gap) + 4;
          const cardW = count === 1 ? totalW - 20 : singleW - 8;
          const cx = cardX + cardW / 2;
          const pivotY = 92;
          const beamHalf = count === 1 ? 102 : 94;

          // Positive angle tilts right side DOWN (heavier right); negative tilts left DOWN (heavier left)
          const diff = scale.rightWeight - scale.leftWeight;
          const tiltDeg = diff === 0 ? 0 : diff > 0 ? 11 : -11;
          const rad = (tiltDeg * Math.PI) / 180;

          const leftEndX = cx - Math.cos(rad) * beamHalf;
          const leftEndY = pivotY - Math.sin(rad) * beamHalf;
          const rightEndX = cx + Math.cos(rad) * beamHalf;
          const rightEndY = pivotY + Math.sin(rad) * beamHalf;

          const cordLen = 40;
          const leftPanY = leftEndY + cordLen;
          const rightPanY = rightEndY + cordLen;
          const panW = 74;

          return (
            <g key={idx}>
              {/* Card background */}
              <rect
                x={cardX}
                y={6}
                width={cardW}
                height={totalH - 12}
                rx={18}
                fill="var(--color-surface-elevated)"
                stroke="var(--color-line)"
                strokeWidth={1.8}
              />

              {count > 1 && (
                <g transform={`translate(${cardX + 26}, 26)`}>
                  <rect
                    x={-16}
                    y={-12}
                    width={32}
                    height={22}
                    rx={11}
                    fill="var(--color-sky-soft)"
                    stroke="var(--color-sky-strong)"
                    strokeWidth={1.5}
                  />
                  <text
                    x={0}
                    y={3}
                    textAnchor="middle"
                    fill="var(--color-sky-strong)"
                    fontSize={12}
                    fontWeight={800}
                    style={{
                      fontFamily: 'var(--font-num)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    #{idx + 1}
                  </text>
                </g>
              )}

              {/* Fulcrum base & triangular stand */}
              <path
                d={`M ${cx - 46} 192 L ${cx + 46} 192 L ${cx + 38} 180 L ${cx - 38} 180 Z`}
                fill="var(--color-sky)"
                stroke="var(--color-ink)"
                strokeWidth={2}
                strokeLinejoin="round"
              />
              <polygon
                points={`${cx},${pivotY} ${cx - 22},180 ${cx + 22},180`}
                fill="var(--color-sky-soft)"
                stroke="var(--color-ink)"
                strokeWidth={2}
                strokeLinejoin="round"
              />

              {/* Tilting balance beam */}
              <line
                x1={leftEndX}
                y1={leftEndY}
                x2={rightEndX}
                y2={rightEndY}
                stroke="var(--color-ink)"
                strokeWidth={6}
                strokeLinecap="round"
              />
              <line
                x1={leftEndX}
                y1={leftEndY}
                x2={rightEndX}
                y2={rightEndY}
                stroke="var(--color-honey)"
                strokeWidth={2.2}
                strokeLinecap="round"
              />

              {/* Pointer needle on pivot */}
              <line
                x1={cx}
                y1={pivotY}
                x2={cx + Math.sin(rad) * 24}
                y2={pivotY - Math.cos(rad) * 24}
                stroke="var(--color-danger)"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <circle
                cx={cx}
                cy={pivotY}
                r={7}
                fill="var(--color-honey)"
                stroke="var(--color-ink)"
                strokeWidth={2.2}
              />

              {/* Left pan + hanging cords + item */}
              <g>
                <line
                  x1={leftEndX}
                  y1={leftEndY}
                  x2={leftEndX - panW / 2 + 6}
                  y2={leftPanY}
                  stroke="var(--color-ink-muted)"
                  strokeWidth={1.8}
                />
                <line
                  x1={leftEndX}
                  y1={leftEndY}
                  x2={leftEndX + panW / 2 - 6}
                  y2={leftPanY}
                  stroke="var(--color-ink-muted)"
                  strokeWidth={1.8}
                />
                <circle
                  cx={leftEndX}
                  cy={leftEndY}
                  r={3.5}
                  fill="var(--color-ink)"
                />
                <VectorIcon
                  name={scale.leftItem}
                  x={leftEndX}
                  y={leftPanY - 14}
                  scale={compact ? 0.9 : 1.0}
                />
                <path
                  d={`M ${leftEndX - panW / 2} ${leftPanY} Q ${leftEndX} ${leftPanY + 14} ${leftEndX + panW / 2} ${leftPanY} Z`}
                  fill="var(--color-honey-soft)"
                  stroke="var(--color-ink)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
                <rect
                  x={leftEndX - 42}
                  y={leftPanY + 11}
                  width={84}
                  height={22}
                  rx={9}
                  fill="var(--color-surface)"
                  stroke="var(--color-line-strong)"
                  strokeWidth={1.4}
                />
                <text
                  x={leftEndX}
                  y={leftPanY + 26}
                  textAnchor="middle"
                  fill="var(--color-ink)"
                  fontSize={12.5}
                  fontWeight={700}
                  style={{ fontFamily: 'var(--font-body)' }}
                >
                  {scale.leftLabel}
                </text>
              </g>

              {/* Right pan + hanging cords + item */}
              <g>
                <line
                  x1={rightEndX}
                  y1={rightEndY}
                  x2={rightEndX - panW / 2 + 6}
                  y2={rightPanY}
                  stroke="var(--color-ink-muted)"
                  strokeWidth={1.8}
                />
                <line
                  x1={rightEndX}
                  y1={rightEndY}
                  x2={rightEndX + panW / 2 - 6}
                  y2={rightPanY}
                  stroke="var(--color-ink-muted)"
                  strokeWidth={1.8}
                />
                <circle
                  cx={rightEndX}
                  cy={rightEndY}
                  r={3.5}
                  fill="var(--color-ink)"
                />
                <VectorIcon
                  name={scale.rightItem}
                  x={rightEndX}
                  y={rightPanY - 14}
                  scale={compact ? 0.9 : 1.0}
                />
                <path
                  d={`M ${rightEndX - panW / 2} ${rightPanY} Q ${rightEndX} ${rightPanY + 14} ${rightEndX + panW / 2} ${rightPanY} Z`}
                  fill="var(--color-honey-soft)"
                  stroke="var(--color-ink)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
                <rect
                  x={rightEndX - 42}
                  y={rightPanY + 11}
                  width={84}
                  height={22}
                  rx={9}
                  fill="var(--color-surface)"
                  stroke="var(--color-line-strong)"
                  strokeWidth={1.4}
                />
                <text
                  x={rightEndX}
                  y={rightPanY + 26}
                  textAnchor="middle"
                  fill="var(--color-ink)"
                  fontSize={12.5}
                  fontWeight={700}
                  style={{ fontFamily: 'var(--font-body)' }}
                >
                  {scale.rightLabel}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
