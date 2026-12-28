import React from 'react';
import { formatViNumber as formatViInt } from '../generators/vietnameseNumbers';
import type { BarChartVisualPayload } from '../types';

interface BarChartVisualProps {
  payload: BarChartVisualPayload;
  interactive?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  compact?: boolean;
  printMode?: boolean;
  className?: string;
}

type AccentKey = 'mint' | 'honey' | 'peach' | 'sky' | 'berry';

const BAR_PALETTE: Record<AccentKey, { fill: string; soft: string; strong: string }> = {
  mint: {
    fill: 'var(--color-mint)',
    soft: 'var(--color-mint-soft)',
    strong: 'var(--color-mint-strong)',
  },
  sky: {
    fill: 'var(--color-sky)',
    soft: 'var(--color-sky-soft)',
    strong: 'var(--color-sky-strong)',
  },
  peach: {
    fill: 'var(--color-peach)',
    soft: 'var(--color-peach-soft)',
    strong: 'var(--color-peach-strong)',
  },
  honey: {
    fill: 'var(--color-honey)',
    soft: 'var(--color-honey-soft)',
    strong: 'var(--color-honey-strong)',
  },
  berry: {
    fill: 'var(--color-berry)',
    soft: 'var(--color-berry-soft)',
    strong: 'var(--color-berry-strong)',
  },
};

const DEFAULT_ORDER: AccentKey[] = ['sky', 'mint', 'peach', 'honey', 'berry'];

function computeNiceAxis(maxValue: number): { yMax: number; step: number; ticks: number[] } {
  const safeMax = Math.max(1, maxValue);
  const rawStep = safeMax / 5;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const candidates = [1, 2, 2.5, 5, 10];
  let step = mag;
  for (const c of candidates) {
    const candidate = c * mag;
    if (Math.ceil(safeMax / candidate) <= 6) {
      step = candidate;
      break;
    }
  }
  if (safeMax >= 4 && step < 1) step = 1;
  const yMax = Math.max(step, Math.ceil(safeMax / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= yMax + step * 0.001; v += step) {
    ticks.push(Math.round(v * 100) / 100);
  }
  return { yMax, step, ticks };
}

function formatViNumber(n: number): string {
  if (Number.isInteger(n)) return formatViInt(n);
  const rounded = Math.round(n * 100) / 100;
  return rounded.toString().replace('.', ',');
}

function splitLabelLines(label: string, maxCharsPerLine: number): string[] {
  const trimmed = label.trim();
  if (trimmed.length <= maxCharsPerLine) return [trimmed];
  const words = trimmed.split(/\s+/);
  if (words.length === 1) return [trimmed];

  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if (!line1) {
      line1 = w;
    } else if ((line1 + ' ' + w).length <= maxCharsPerLine) {
      line1 += ' ' + w;
    } else {
      line2 = line2 ? line2 + ' ' + w : w;
    }
  }
  return line2 ? [line1, line2] : [line1];
}

export const BarChartVisual: React.FC<BarChartVisualProps> = ({
  payload,
  explainMode = false,
  showAnswer = false,
  compact = false,
  className = '',
}) => {
  const { title, unit, bars, highlightMode, averageValue } = payload;
  const showExplain = explainMode || showAnswer;

  if (!bars || bars.length === 0) return null;

  const values = bars.map((b) => Math.max(0, b.value));
  const maxVal = Math.max(...values);
  const minVal = Math.min(...values);
  const dataMax = Math.max(maxVal, averageValue ?? 0);
  const { yMax, ticks } = computeNiceAxis(dataMax);

  const hasHighlightBadge = showExplain && (highlightMode === 'max' || highlightMode === 'min');
  const width = 640;
  const plotLeft = 74;
  const plotRight = width - 32;
  const plotW = plotRight - plotLeft;
  const plotTop = hasHighlightBadge ? (compact ? 82 : 88) : compact ? 64 : 70;
  const plotH = compact ? 168 : 196;
  const plotBottom = plotTop + plotH;

  const maxCharsPerLine = bars.length >= 6 ? 8 : bars.length >= 5 ? 10 : 13;
  const wrappedLabels = bars.map((b) => splitLabelLines(b.label, maxCharsPerLine));
  const hasTwoLineLabels = wrappedLabels.some((lines) => lines.length > 1);
  const needsRotation = bars.length >= 6 && bars.some((b) => b.label.length > 12);
  const bottomArea = needsRotation ? 64 : hasTwoLineLabels ? 56 : 42;
  const height = plotBottom + bottomArea;

  const yOf = (val: number) => plotBottom - (val / yMax) * plotH;

  const slotW = plotW / bars.length;
  const barW = Math.min(56, Math.max(22, slotW * 0.54));

  const ariaItems = bars.map((b) => `${b.label}: ${formatViNumber(b.value)} ${unit}`).join(', ');
  const ariaLabel = `Biểu đồ cột "${title}" (đơn vị: ${unit}): ${ariaItems}.${
    showExplain && averageValue !== undefined
      ? ` Trung bình cộng bằng ${formatViNumber(averageValue)} ${unit}.`
      : ''
  }`;

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-w-[640px]"
        role="img"
        aria-label={ariaLabel}
      >
        {/* Card frame */}
        <rect
          x={6}
          y={6}
          width={width - 12}
          height={height - 12}
          rx={18}
          fill="var(--color-surface-elevated)"
          stroke="var(--color-line)"
          strokeWidth={1.8}
        />

        {/* Chart title */}
        <text
          x={width / 2}
          y={32}
          textAnchor="middle"
          fill="var(--color-ink)"
          fontSize={15.5}
          fontWeight={800}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {title}
        </text>

        {/* Unit label above Y-axis */}
        {unit && (
          <text
            x={plotLeft - 8}
            y={plotTop - 14}
            textAnchor="end"
            fill="var(--color-ink-muted)"
            fontSize={11.5}
            fontWeight={700}
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {`(${unit})`}
          </text>
        )}

        {/* Horizontal grid lines & Y-axis ticks */}
        {ticks.map((tickVal) => {
          const ty = yOf(tickVal);
          const isZero = tickVal === 0;
          return (
            <g key={tickVal}>
              <line
                x1={plotLeft}
                y1={ty}
                x2={plotRight}
                y2={ty}
                stroke={isZero ? 'var(--color-ink)' : 'var(--color-line)'}
                strokeWidth={isZero ? 2.2 : 1.2}
                strokeDasharray={isZero ? undefined : '4 4'}
              />
              <line
                x1={plotLeft - 5}
                y1={ty}
                x2={plotLeft}
                y2={ty}
                stroke="var(--color-ink)"
                strokeWidth={1.6}
              />
              <text
                x={plotLeft - 10}
                y={ty + 4}
                textAnchor="end"
                fill="var(--color-ink-muted)"
                fontSize={12}
                fontWeight={700}
                style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
              >
                {formatViNumber(tickVal)}
              </text>
            </g>
          );
        })}

        {/* Vertical Y-axis spine */}
        <line
          x1={plotLeft}
          y1={plotTop - 6}
          x2={plotLeft}
          y2={plotBottom}
          stroke="var(--color-ink)"
          strokeWidth={2.2}
        />

        {/* Bars */}
        {bars.map((bar, idx) => {
          const val = Math.max(0, bar.value);
          const cx = plotLeft + slotW * idx + slotW / 2;
          const bx = cx - barW / 2;
          const by = yOf(val);
          const bh = Math.max(0, plotBottom - by);
          const paletteKey: AccentKey = bar.color ?? DEFAULT_ORDER[idx % DEFAULT_ORDER.length];
          const palette = BAR_PALETTE[paletteKey];

          const isMaxMatch = showExplain && highlightMode === 'max' && val === maxVal;
          const isMinMatch = showExplain && highlightMode === 'min' && val === minVal;
          const isHighlighted = isMaxMatch || isMinMatch;
          const isDimmed =
            showExplain && (highlightMode === 'max' || highlightMode === 'min') && !isHighlighted;

          const lines = wrappedLabels[idx];

          return (
            <g key={idx} opacity={isDimmed ? 0.55 : 1}>
              {/* Highlight glow column behind highlighted bar */}
              {isHighlighted && (
                <rect
                  x={bx - 5}
                  y={by - 5}
                  width={barW + 10}
                  height={bh + 5}
                  rx={10}
                  fill={isMaxMatch ? 'var(--color-mint-soft)' : 'var(--color-peach-soft)'}
                  stroke={isMaxMatch ? 'var(--color-mint-strong)' : 'var(--color-peach-strong)'}
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
              )}

              {/* Bar rectangle */}
              <path
                d={
                  bh > 8
                    ? `M ${bx} ${plotBottom} L ${bx} ${by + 7} Q ${bx} ${by} ${bx + 7} ${by} L ${bx + barW - 7} ${by} Q ${bx + barW} ${by} ${bx + barW} ${by + 7} L ${bx + barW} ${plotBottom} Z`
                    : `M ${bx} ${plotBottom} L ${bx} ${by} L ${bx + barW} ${by} L ${bx + barW} ${plotBottom} Z`
                }
                fill={palette.fill}
                stroke={isHighlighted ? 'var(--color-ink)' : 'var(--color-ink)'}
                strokeWidth={isHighlighted ? 2.6 : 1.8}
              />

              {/* Value label above bar */}
              <text
                x={cx}
                y={by - 8}
                textAnchor="middle"
                fill={isHighlighted ? palette.strong : 'var(--color-ink)'}
                fontSize={13.5}
                fontWeight={800}
                style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
              >
                {formatViNumber(val)}
              </text>

              {/* Max / Min tag badge */}
              {isHighlighted && (
                <g transform={`translate(${cx}, ${by - 34})`}>
                  <rect
                    x={-34}
                    y={-10}
                    width={68}
                    height={20}
                    rx={10}
                    fill={isMaxMatch ? 'var(--color-mint-soft)' : 'var(--color-peach-soft)'}
                    stroke={isMaxMatch ? 'var(--color-mint-strong)' : 'var(--color-peach-strong)'}
                    strokeWidth={1.5}
                  />
                  <text
                    x={0}
                    y={3.5}
                    textAnchor="middle"
                    fill={isMaxMatch ? 'var(--color-mint-strong)' : 'var(--color-peach-strong)'}
                    fontSize={10.5}
                    fontWeight={800}
                    style={{ fontFamily: 'var(--font-body)' }}
                  >
                    {isMaxMatch ? 'Cao nhất' : 'Thấp nhất'}
                  </text>
                </g>
              )}

              {/* X-axis label */}
              {needsRotation ? (
                <text
                  x={cx}
                  y={plotBottom + 18}
                  textAnchor="end"
                  transform={`rotate(-24 ${cx} ${plotBottom + 18})`}
                  fill="var(--color-ink)"
                  fontSize={11.5}
                  fontWeight={700}
                  style={{ fontFamily: 'var(--font-body)' }}
                >
                  {bar.label}
                </text>
              ) : (
                lines.map((ln, lIdx) => (
                  <text
                    key={lIdx}
                    x={cx}
                    y={plotBottom + 18 + lIdx * 15}
                    textAnchor="middle"
                    fill="var(--color-ink)"
                    fontSize={bars.length >= 6 ? 11.5 : 12.5}
                    fontWeight={700}
                    style={{ fontFamily: 'var(--font-body)' }}
                  >
                    {ln}
                  </text>
                ))
              )}
            </g>
          );
        })}

        {/* Average dashed horizontal line in explainMode / showAnswer */}
        {showExplain && averageValue !== undefined && Number.isFinite(averageValue) && (
          <g>
            {(() => {
              const avgY = yOf(Math.max(0, Math.min(yMax, averageValue)));
              const pillText = `Trung bình cộng = ${formatViNumber(averageValue)}`;
              const pillW = Math.max(166, pillText.length * 7.6 + 22);
              const pillY = avgY - 26 < plotTop - 6 ? avgY + 14 : avgY - 16;
              return (
                <>
                  <line
                    x1={plotLeft}
                    y1={avgY}
                    x2={plotRight}
                    y2={avgY}
                    stroke="var(--color-danger)"
                    strokeWidth={2.6}
                    strokeDasharray="7 5"
                  />
                  <g transform={`translate(${plotRight - pillW / 2 - 4}, ${pillY})`}>
                    <rect
                      x={-pillW / 2}
                      y={-12}
                      width={pillW}
                      height={24}
                      rx={12}
                      fill="var(--color-danger-soft)"
                      stroke="var(--color-danger)"
                      strokeWidth={1.8}
                    />
                    <text
                      x={0}
                      y={4}
                      textAnchor="middle"
                      fill="var(--color-danger-strong)"
                      fontSize={12}
                      fontWeight={800}
                      style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
                    >
                      {pillText}
                    </text>
                  </g>
                </>
              );
            })()}
          </g>
        )}
      </svg>
    </div>
  );
};
