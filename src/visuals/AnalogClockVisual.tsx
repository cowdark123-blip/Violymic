import React, { useId } from 'react';
import type { ClockVisualPayload } from '../types';

interface AnalogClockVisualProps {
  payload: ClockVisualPayload;
  compact?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  className?: string;
}

function normalizeHour(h: number): number {
  const mod = ((h - 1) % 12 + 12) % 12;
  return mod + 1;
}

export const AnalogClockVisual: React.FC<AnalogClockVisualProps> = ({
  payload,
  compact = false,
  explainMode = false,
  showAnswer = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const arrowId = `clock-compare-arrow-${uid}`;
  const hour = normalizeHour(payload.hour);
  const showQuarterMarks = payload.showQuarterMarks ?? true;
  const compareHour =
    payload.compareHour !== undefined ? normalizeHour(payload.compareHour) : undefined;

  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 104;
  const faceR = 94;
  const numberR = 72;

  const hourAngleDeg = (hour % 12) * 30;
  const hourAngleRad = ((hourAngleDeg - 90) * Math.PI) / 180;
  const hourLen = 46;
  const hourX = cx + Math.cos(hourAngleRad) * hourLen;
  const hourY = cy + Math.sin(hourAngleRad) * hourLen;

  // Minute hand points straight to 12 (minute === 0)
  const minuteLen = 68;

  // Compare hour arc calculation (clockwise from hour to compareHour)
  let compareArcPath = '';
  let compareHandX = cx;
  let compareHandY = cy;
  let diffHours = 0;
  let midArcX = cx;
  let midArcY = cy;

  if (compareHour !== undefined && compareHour !== hour) {
    diffHours = (compareHour - hour + 12) % 12;
    const startDeg = (hour % 12) * 30;
    const endDeg = startDeg + diffHours * 30;
    const arcR = 54;
    const startRad = ((startDeg - 90) * Math.PI) / 180;
    const endRad = ((endDeg - 90) * Math.PI) / 180;
    const midRad = (((startDeg + endDeg) / 2 - 90) * Math.PI) / 180;

    const sx = cx + Math.cos(startRad) * arcR;
    const sy = cy + Math.sin(startRad) * arcR;
    const ex = cx + Math.cos(endRad) * arcR;
    const ey = cy + Math.sin(endRad) * arcR;
    const largeArc = diffHours > 6 ? 1 : 0;

    compareArcPath = `M ${sx} ${sy} A ${arcR} ${arcR} 0 ${largeArc} 1 ${ex} ${ey}`;
    compareHandX = cx + Math.cos(endRad) * hourLen;
    compareHandY = cy + Math.sin(endRad) * hourLen;
    midArcX = cx + Math.cos(midRad) * (arcR - 14);
    midArcY = cy + Math.sin(midRad) * (arcR - 14);
  }

  const ariaLabel = `Đồng hồ kim chỉ ${hour} giờ đúng${
    compareHour !== undefined
      ? `, so sánh chuyển sang ${compareHour} giờ (thêm ${diffHours} giờ)`
      : ''
  }`;

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className={`w-full h-auto ${compact ? 'max-w-[180px]' : 'max-w-[235px]'}`}
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M1,1.5 L8.5,5 L1,8.5 Z" fill="var(--color-mint-strong)" />
          </marker>
        </defs>

        {/* Outer tactile pastel rim */}
        <circle
          cx={cx}
          cy={cy}
          r={outerR}
          fill="var(--color-sky-soft)"
          stroke="var(--color-ink)"
          strokeWidth={3}
        />

        {/* Crisp white clock face */}
        <circle
          cx={cx}
          cy={cy}
          r={faceR}
          fill="var(--color-surface-elevated)"
          stroke="var(--color-line-strong)"
          strokeWidth={2}
        />

        {/* 12 hour tick marks */}
        {Array.from({ length: 12 }).map((_, idx) => {
          const num = idx === 0 ? 12 : idx;
          const deg = idx * 30;
          const rad = ((deg - 90) * Math.PI) / 180;
          const isQuarter = num % 3 === 0;
          const innerR = showQuarterMarks && isQuarter ? faceR - 11 : faceR - 6;
          const x1 = cx + Math.cos(rad) * innerR;
          const y1 = cy + Math.sin(rad) * innerR;
          const x2 = cx + Math.cos(rad) * (faceR - 2);
          const y2 = cy + Math.sin(rad) * (faceR - 2);

          const nx = cx + Math.cos(rad) * numberR;
          const ny = cy + Math.sin(rad) * numberR;
          const isHighlight =
            (explainMode || showAnswer) && (num === hour || num === compareHour);

          return (
            <g key={num}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={
                  showQuarterMarks && isQuarter
                    ? 'var(--color-ink)'
                    : 'var(--color-ink-muted)'
                }
                strokeWidth={showQuarterMarks && isQuarter ? 3 : 1.6}
                strokeLinecap="round"
              />
              {isHighlight && (
                <circle
                  cx={nx}
                  cy={ny}
                  r={13}
                  fill={
                    num === compareHour
                      ? 'var(--color-mint-soft)'
                      : 'var(--color-danger-soft)'
                  }
                />
              )}
              <text
                x={nx}
                y={ny + 6}
                textAnchor="middle"
                fill={
                  isHighlight
                    ? num === compareHour
                      ? 'var(--color-mint-strong)'
                      : 'var(--color-danger-strong)'
                    : 'var(--color-ink)'
                }
                fontSize={showQuarterMarks && isQuarter ? 18 : 15}
                fontWeight={showQuarterMarks && isQuarter ? 800 : 700}
                style={{
                  fontFamily: 'var(--font-num)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {num}
              </text>
            </g>
          );
        })}

        {/* Compare hour dashed arc & ghost hour hand */}
        {compareArcPath && (
          <g>
            <path
              d={compareArcPath}
              fill="none"
              stroke="var(--color-mint-strong)"
              strokeWidth={2.6}
              strokeDasharray="5 4"
              markerEnd={`url(#${arrowId})`}
            />
            <line
              x1={cx}
              y1={cy}
              x2={compareHandX}
              y2={compareHandY}
              stroke="var(--color-mint-strong)"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray="6 4"
              opacity={0.78}
            />
            <rect
              x={midArcX - 18}
              y={midArcY - 10}
              width={36}
              height={20}
              rx={10}
              fill="var(--color-mint-soft)"
              stroke="var(--color-mint-strong)"
              strokeWidth={1.6}
            />
            <text
              x={midArcX}
              y={midArcY + 4}
              textAnchor="middle"
              fill="var(--color-mint-strong)"
              fontSize={11.5}
              fontWeight={800}
              style={{
                fontFamily: 'var(--font-num)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              +{diffHours}g
            </text>
          </g>
        )}

        {/* Blue minute hand pointing straight to 12 */}
        <line
          x1={cx}
          y1={cy + 8}
          x2={cx}
          y2={cy - minuteLen}
          stroke="var(--color-sky-strong)"
          strokeWidth={5}
          strokeLinecap="round"
        />

        {/* Bold red hour hand */}
        <line
          x1={cx}
          y1={cy}
          x2={hourX}
          y2={hourY}
          stroke="var(--color-danger)"
          strokeWidth={7.5}
          strokeLinecap="round"
        />

        {/* Center cap */}
        <circle
          cx={cx}
          cy={cy}
          r={7.5}
          fill="var(--color-honey)"
          stroke="var(--color-ink)"
          strokeWidth={2.4}
        />
      </svg>
    </div>
  );
};
