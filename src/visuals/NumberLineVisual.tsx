import React, { useId } from 'react';
import type { NumberLineVisualPayload } from '../types';

interface NumberLineVisualProps {
  payload: NumberLineVisualPayload;
  compact?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  className?: string;
}

const FrogSprite: React.FC<{ x: number; y: number; scale?: number }> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Hind feet */}
    <ellipse
      cx={-11}
      cy={8}
      rx={6}
      ry={3.5}
      fill="var(--color-mint-strong)"
      stroke="var(--color-ink)"
      strokeWidth={1.6}
    />
    <ellipse
      cx={11}
      cy={8}
      rx={6}
      ry={3.5}
      fill="var(--color-mint-strong)"
      stroke="var(--color-ink)"
      strokeWidth={1.6}
    />
    {/* Body */}
    <ellipse
      cx={0}
      cy={2}
      rx={13}
      ry={9.5}
      fill="var(--color-mint)"
      stroke="var(--color-ink)"
      strokeWidth={1.8}
    />
    {/* Belly */}
    <ellipse cx={0} cy={4.5} rx={7.5} ry={4.5} fill="var(--color-mint-soft)" />
    {/* Eyes */}
    <circle
      cx={-6}
      cy={-7}
      r={5}
      fill="var(--color-surface-elevated)"
      stroke="var(--color-ink)"
      strokeWidth={1.7}
    />
    <circle
      cx={6}
      cy={-7}
      r={5}
      fill="var(--color-surface-elevated)"
      stroke="var(--color-ink)"
      strokeWidth={1.7}
    />
    <circle cx={-5.2} cy={-7} r={2.2} fill="var(--color-ink)" />
    <circle cx={6.8} cy={-7} r={2.2} fill="var(--color-ink)" />
    <circle cx={-5.8} cy={-7.8} r={0.8} fill="var(--color-surface-elevated)" />
    <circle cx={6.2} cy={-7.8} r={0.8} fill="var(--color-surface-elevated)" />
    {/* Cheeks & smile */}
    <circle cx={-8.5} cy={0.5} r={2.1} fill="var(--color-peach-soft)" />
    <circle cx={8.5} cy={0.5} r={2.1} fill="var(--color-peach-soft)" />
    <path
      d="M-4.5,0.5 Q0,4 4.5,0.5"
      fill="none"
      stroke="var(--color-ink)"
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  </g>
);

export const NumberLineVisual: React.FC<NumberLineVisualProps> = ({
  payload,
  compact = false,
  explainMode = false,
  showAnswer = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const mintArrowId = `nl-arrow-mint-${uid}`;
  const peachArrowId = `nl-arrow-peach-${uid}`;
  const { min, max, start, jumps, highlightEnd } = payload;
  const span = Math.max(1, max - min);

  const width = 620;
  const height = compact ? 155 : 178;
  const leftPad = 42;
  const rightPad = 44;
  const trackWidth = width - leftPad - rightPad;
  const lineY = compact ? 112 : 126;

  const xOf = (val: number) => leftPad + ((val - min) / span) * trackWidth;

  // Build jump arc segments sequentially
  let currentPos = start;
  const jumpArcs = jumps.map((j, idx) => {
    const from = currentPos;
    const to = currentPos + j.delta;
    currentPos = to;
    const isPositive = j.delta >= 0;
    const defaultLabel = j.delta >= 0 ? `+${j.delta}` : `−${Math.abs(j.delta)}`;
    return {
      idx,
      from,
      to,
      delta: j.delta,
      isPositive,
      label: j.label ?? defaultLabel,
    };
  });

  const landingValue = highlightEnd ?? currentPos;
  const showLanding = highlightEnd !== undefined || showAnswer || explainMode;
  const labelStep = span > 20 ? 2 : 1;

  const jumpDesc = jumpArcs
    .map((a) => (a.isPositive ? `tiến ${a.delta}` : `lùi ${Math.abs(a.delta)}`))
    .join(', sau đó ');
  const ariaLabel = `Tia số từ ${min} đến ${max}, bắt đầu tại số ${start}${
    jumpArcs.length > 0 ? `, nhảy ${jumpDesc}` : ''
  }${showLanding ? `, dừng tại số ${landingValue}` : ''}`;

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-w-[640px]"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <marker
            id={mintArrowId}
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M1,1.5 L8.5,5 L1,8.5 Z" fill="var(--color-mint-strong)" />
          </marker>
          <marker
            id={peachArrowId}
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M1,1.5 L8.5,5 L1,8.5 Z" fill="var(--color-peach-strong)" />
          </marker>
        </defs>

        {/* Soft container card */}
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

        {/* Main number line axis */}
        <line
          x1={leftPad - 12}
          y1={lineY}
          x2={width - rightPad + 16}
          y2={lineY}
          stroke="var(--color-ink)"
          strokeWidth={3}
          strokeLinecap="round"
        />
        {/* Right arrowhead */}
        <path
          d={`M ${width - rightPad + 10} ${lineY - 6} L ${width - rightPad + 20} ${lineY} L ${width - rightPad + 10} ${lineY + 6}`}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Ticks and numbers */}
        {Array.from({ length: span + 1 }).map((_, idx) => {
          const val = min + idx;
          const tx = xOf(val);
          const isStart = val === start;
          const isEnd = showLanding && val === landingValue;
          const showNum =
            idx % labelStep === 0 || isStart || isEnd || val === min || val === max;

          return (
            <g key={val}>
              <line
                x1={tx}
                y1={lineY - (isStart || isEnd ? 9 : 6)}
                x2={tx}
                y2={lineY + (isStart || isEnd ? 9 : 6)}
                stroke={
                  isEnd
                    ? 'var(--color-mint-strong)'
                    : isStart
                      ? 'var(--color-sky-strong)'
                      : 'var(--color-ink)'
                }
                strokeWidth={isStart || isEnd ? 2.8 : 2}
                strokeLinecap="round"
              />

              {isEnd && (
                <circle
                  cx={tx}
                  cy={lineY}
                  r={8}
                  fill="var(--color-honey)"
                  stroke="var(--color-ink)"
                  strokeWidth={2.2}
                />
              )}

              {isStart && !isEnd && (
                <circle
                  cx={tx}
                  cy={lineY}
                  r={5}
                  fill="var(--color-sky)"
                  stroke="var(--color-ink)"
                  strokeWidth={1.8}
                />
              )}

              {showNum && (
                <g>
                  {isEnd && (
                    <rect
                      x={tx - 16}
                      y={lineY + 14}
                      width={32}
                      height={24}
                      rx={8}
                      fill="var(--color-honey-soft)"
                      stroke="var(--color-honey-strong)"
                      strokeWidth={1.8}
                    />
                  )}
                  <text
                    x={tx}
                    y={lineY + 31}
                    textAnchor="middle"
                    fill={isEnd ? 'var(--color-honey-strong)' : 'var(--color-ink)'}
                    fontSize={isEnd ? 15 : span > 15 ? 12 : 14}
                    fontWeight={isEnd || isStart ? 800 : 700}
                    style={{
                      fontFamily: 'var(--font-num)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {val}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Curved jump arcs above the line */}
        {jumpArcs.map((arc) => {
          const x1 = xOf(arc.from);
          const x2 = xOf(arc.to);
          const midX = (x1 + x2) / 2;
          const dist = Math.abs(x2 - x1);
          const arcLift = Math.min(72, Math.max(36, dist * 0.42 + (arc.idx % 2) * 10));
          const ctrlY = lineY - arcLift * 1.45;
          const labelY = lineY - arcLift * 0.78 - 10;
          const strokeColor = arc.isPositive
            ? 'var(--color-mint-strong)'
            : 'var(--color-peach-strong)';
          const pillFill = arc.isPositive
            ? 'var(--color-mint-soft)'
            : 'var(--color-peach-soft)';
          const markerId = arc.isPositive ? `url(#${mintArrowId})` : `url(#${peachArrowId})`;

          return (
            <g key={arc.idx}>
              <path
                d={`M ${x1} ${lineY - 12} Q ${midX} ${ctrlY} ${x2} ${lineY - 14}`}
                fill="none"
                stroke={strokeColor}
                strokeWidth={3}
                strokeLinecap="round"
                markerEnd={markerId}
              />
              <rect
                x={midX - 22}
                y={labelY - 13}
                width={44}
                height={22}
                rx={11}
                fill={pillFill}
                stroke={strokeColor}
                strokeWidth={1.8}
              />
              <text
                x={midX}
                y={labelY + 3}
                textAnchor="middle"
                fill={strokeColor}
                fontSize={13}
                fontWeight={800}
                style={{
                  fontFamily: 'var(--font-num)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {arc.label}
              </text>
            </g>
          );
        })}

        {/* Cute vector frog perched at start */}
        <FrogSprite
          x={xOf(start)}
          y={lineY - 22}
          scale={compact ? 0.78 : 0.88}
        />
      </svg>
    </div>
  );
};
