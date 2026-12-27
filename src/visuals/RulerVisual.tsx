import React from 'react';
import type { RulerVisualPayload } from '../types';

interface RulerVisualProps {
  payload: RulerVisualPayload;
  compact?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  className?: string;
}

const COLOR_TOKEN_MAP: Record<string, { main: string; soft: string; strong: string }> = {
  mint: {
    main: 'var(--color-mint)',
    soft: 'var(--color-mint-soft)',
    strong: 'var(--color-mint-strong)',
  },
  honey: {
    main: 'var(--color-honey)',
    soft: 'var(--color-honey-soft)',
    strong: 'var(--color-honey-strong)',
  },
  peach: {
    main: 'var(--color-peach)',
    soft: 'var(--color-peach-soft)',
    strong: 'var(--color-peach-strong)',
  },
  sky: {
    main: 'var(--color-sky)',
    soft: 'var(--color-sky-soft)',
    strong: 'var(--color-sky-strong)',
  },
  berry: {
    main: 'var(--color-berry)',
    soft: 'var(--color-berry-soft)',
    strong: 'var(--color-berry-strong)',
  },
};

const OBJECT_VI_NAMES: Record<RulerVisualPayload['objectType'], string> = {
  pencil: 'chiếc bút chì',
  ribbon: 'dải ruy-băng',
  crayon: 'bút sáp màu',
};

export const RulerVisual: React.FC<RulerVisualProps> = ({
  payload,
  compact = false,
  explainMode = false,
  showAnswer = false,
  className = '',
}) => {
  const { maxCm, startCm, endCm, objectType, objectColor } = payload;
  const safeMax = Math.max(5, maxCm);
  const lengthCm = Math.max(0, endCm - startCm);
  const showExplain = explainMode || showAnswer;

  const width = 640;
  const height = showExplain ? (compact ? 198 : 216) : (compact ? 162 : 178);
  const rulerLeft = 24;
  const rulerRight = width - 24;
  const scaleStartX = rulerLeft + 26;
  const scaleEndX = rulerRight - 36;
  const unitPx = (scaleEndX - scaleStartX) / safeMax;

  const xOf = (cm: number) => scaleStartX + cm * unitPx;
  const objX1 = xOf(startCm);
  const objX2 = xOf(endCm);
  const objWidth = Math.max(18, objX2 - objX1);

  const objY = showExplain ? 76 : 44;
  const objH = 26;
  const rulerTop = objY + objH + 16;
  const rulerH = 62;

  const defaultToken =
    objectType === 'pencil'
      ? COLOR_TOKEN_MAP.honey
      : objectType === 'ribbon'
        ? COLOR_TOKEN_MAP.berry
        : COLOR_TOKEN_MAP.sky;

  const palette = objectColor && COLOR_TOKEN_MAP[objectColor]
    ? COLOR_TOKEN_MAP[objectColor]
    : objectColor
      ? { main: objectColor, soft: 'var(--color-surface)', strong: 'var(--color-ink)' }
      : defaultToken;

  const renderObject = () => {
    const midY = objY + objH / 2;

    if (objectType === 'pencil') {
      const tipW = Math.min(24, objWidth * 0.25);
      const eraserW = Math.min(16, objWidth * 0.16);
      const ferruleW = Math.min(10, objWidth * 0.1);
      const bodyX = objX1 + eraserW + ferruleW;
      const bodyW = Math.max(4, objWidth - eraserW - ferruleW - tipW);
      const tipStartX = bodyX + bodyW;
      const leadStartX = objX2 - tipW * 0.36;

      return (
        <g>
          {/* Eraser */}
          <path
            d={`M ${objX1 + 6} ${objY + 2} L ${objX1 + eraserW} ${objY + 2} L ${objX1 + eraserW} ${objY + objH - 2} L ${objX1 + 6} ${objY + objH - 2} Q ${objX1} ${objY + objH - 2} ${objX1} ${midY} Q ${objX1} ${objY + 2} ${objX1 + 6} ${objY + 2} Z`}
            fill="var(--color-peach-soft)"
            stroke="var(--color-ink)"
            strokeWidth={1.8}
          />
          {/* Metal ferrule */}
          <rect
            x={objX1 + eraserW}
            y={objY + 2}
            width={ferruleW}
            height={objH - 4}
            fill="var(--color-line)"
            stroke="var(--color-ink)"
            strokeWidth={1.8}
          />
          {/* Pencil shaft */}
          <rect
            x={bodyX}
            y={objY + 2}
            width={bodyW}
            height={objH - 4}
            fill={palette.main}
            stroke="var(--color-ink)"
            strokeWidth={1.8}
          />
          {/* Subtle ridge lines */}
          <line
            x1={bodyX}
            y1={objY + 9}
            x2={tipStartX}
            y2={objY + 9}
            stroke="var(--color-ink)"
            strokeWidth={1}
            opacity={0.35}
          />
          <line
            x1={bodyX}
            y1={objY + objH - 9}
            x2={tipStartX}
            y2={objY + objH - 9}
            stroke="var(--color-ink)"
            strokeWidth={1}
            opacity={0.35}
          />
          {/* Wooden cone ending EXACTLY at objX2 */}
          <polygon
            points={`${tipStartX},${objY + 2} ${objX2},${midY} ${tipStartX},${objY + objH - 2}`}
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          {/* Graphite tip ending EXACTLY at objX2 */}
          <polygon
            points={`${leadStartX},${midY - (objH - 4) * 0.18} ${objX2},${midY} ${leadStartX},${midY + (objH - 4) * 0.18}`}
            fill="var(--color-ink)"
          />
        </g>
      );
    }

    if (objectType === 'crayon') {
      const tipW = Math.min(20, objWidth * 0.22);
      const bodyW = Math.max(8, objWidth - tipW);
      const wrapX = objX1 + bodyW * 0.14;
      const wrapW = bodyW * 0.72;

      return (
        <g>
          {/* Main wax body */}
          <rect
            x={objX1}
            y={objY + 2}
            width={bodyW}
            height={objH - 4}
            rx={3}
            fill={palette.main}
            stroke="var(--color-ink)"
            strokeWidth={1.8}
          />
          {/* Tapered crayon tip ending EXACTLY at objX2 */}
          <polygon
            points={`${objX1 + bodyW},${objY + 4} ${objX2},${midY - 3} ${objX2},${midY + 3} ${objX1 + bodyW},${objY + objH - 4}`}
            fill={palette.main}
            stroke="var(--color-ink)"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          {/* Paper wrapper */}
          <rect
            x={wrapX}
            y={objY + 2}
            width={wrapW}
            height={objH - 4}
            fill={palette.soft}
            stroke="var(--color-ink)"
            strokeWidth={1.6}
          />
          <line
            x1={wrapX + 8}
            y1={objY + 2}
            x2={wrapX + 8}
            y2={objY + objH - 2}
            stroke="var(--color-ink)"
            strokeWidth={2}
          />
          <line
            x1={wrapX + wrapW - 8}
            y1={objY + 2}
            x2={wrapX + wrapW - 8}
            y2={objY + objH - 2}
            stroke="var(--color-ink)"
            strokeWidth={2}
          />
        </g>
      );
    }

    // Ribbon: clean rectangular flat ribbon from exact startCm to endCm
    return (
      <g>
        <rect
          x={objX1}
          y={objY + 3}
          width={objWidth}
          height={objH - 6}
          rx={2}
          fill={palette.main}
          stroke="var(--color-ink)"
          strokeWidth={1.8}
        />
        <line
          x1={objX1 + 4}
          y1={midY}
          x2={objX2 - 4}
          y2={midY}
          stroke="var(--color-surface-elevated)"
          strokeWidth={2.5}
          strokeDasharray="6 4"
          opacity={0.8}
        />
      </g>
    );
  };

  const ariaLabel = `Thước kẻ chia vạch từ 0 đến ${safeMax} cm. Đo ${OBJECT_VI_NAMES[objectType]} đặt từ vạch ${startCm} cm đến vạch ${endCm} cm${
    showExplain ? `, dài ${lengthCm} cm` : ''
  }.`;

  const formulaText =
    startCm > 0 ? `${endCm} − ${startCm} = ${lengthCm} cm` : `${lengthCm} cm`;

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-w-[640px]"
        role="img"
        aria-label={ariaLabel}
      >
        {/* Outer subtle frame */}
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

        {/* Explain mode: highlighted measurement bracket & dotted guides */}
        {showExplain && (
          <g>
            {/* Shaded measurement band */}
            <rect
              x={objX1}
              y={objY - 6}
              width={Math.max(2, objX2 - objX1)}
              height={rulerTop - (objY - 6)}
              fill="var(--color-mint-soft)"
              opacity={0.55}
            />

            {/* Dotted vertical guides from both ends down to the ruler ticks */}
            <line
              x1={objX1}
              y1={36}
              x2={objX1}
              y2={rulerTop + 26}
              stroke="var(--color-danger)"
              strokeWidth={2.2}
              strokeDasharray="4 4"
            />
            <line
              x1={objX2}
              y1={36}
              x2={objX2}
              y2={rulerTop + 26}
              stroke="var(--color-mint-strong)"
              strokeWidth={2.2}
              strokeDasharray="4 4"
            />

            {/* Measurement bracket above object */}
            <path
              d={`M ${objX1} 58 L ${objX1} 46 L ${objX2} 46 L ${objX2} 58`}
              fill="none"
              stroke="var(--color-mint-strong)"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Formula badge centered above bracket */}
            {(() => {
              const midX = Math.min(width - 90, Math.max(90, (objX1 + objX2) / 2));
              const pillW = startCm > 0 ? 148 : 76;
              return (
                <g transform={`translate(${midX}, 28)`}>
                  <rect
                    x={-pillW / 2}
                    y={-14}
                    width={pillW}
                    height={28}
                    rx={14}
                    fill="var(--color-mint-soft)"
                    stroke="var(--color-mint-strong)"
                    strokeWidth={2}
                  />
                  <text
                    x={0}
                    y={5}
                    textAnchor="middle"
                    fill="var(--color-mint-strong)"
                    fontSize={14}
                    fontWeight={800}
                    style={{
                      fontFamily: 'var(--font-num)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formulaText}
                  </text>
                </g>
              );
            })()}
          </g>
        )}

        {/* Measured Object */}
        {renderObject()}

        {/* Subtle end-alignment pins when not in full explain mode */}
        {!showExplain && (
          <g opacity={0.45}>
            <line
              x1={objX1}
              y1={objY + objH + 2}
              x2={objX1}
              y2={rulerTop - 2}
              stroke="var(--color-ink-muted)"
              strokeWidth={1.4}
              strokeDasharray="3 3"
            />
            <line
              x1={objX2}
              y1={objY + objH + 2}
              x2={objX2}
              y2={rulerTop - 2}
              stroke="var(--color-ink-muted)"
              strokeWidth={1.4}
              strokeDasharray="3 3"
            />
          </g>
        )}

        {/* Ruler body */}
        <rect
          x={rulerLeft}
          y={rulerTop}
          width={rulerRight - rulerLeft}
          height={rulerH}
          rx={8}
          fill="var(--color-honey-soft)"
          stroke="var(--color-ink)"
          strokeWidth={2.2}
        />

        {/* Ruler top highlight strip */}
        <rect
          x={rulerLeft + 2}
          y={rulerTop + 2}
          width={rulerRight - rulerLeft - 4}
          height={10}
          rx={4}
          fill="var(--color-honey)"
          opacity={0.35}
        />

        {/* Cm ticks & half-cm ticks */}
        {Array.from({ length: safeMax + 1 }).map((_, cm) => {
          const tx = xOf(cm);
          const isStartTick = showExplain && cm === startCm;
          const isEndTick = showExplain && cm === endCm;

          return (
            <g key={cm}>
              {/* Full cm tick */}
              <line
                x1={tx}
                y1={rulerTop}
                x2={tx}
                y2={rulerTop + 24}
                stroke={
                  isStartTick
                    ? 'var(--color-danger)'
                    : isEndTick
                      ? 'var(--color-mint-strong)'
                      : 'var(--color-ink)'
                }
                strokeWidth={isStartTick || isEndTick ? 3 : 2}
              />

              {/* Half cm tick */}
              {cm < safeMax && (
                <line
                  x1={xOf(cm + 0.5)}
                  y1={rulerTop}
                  x2={xOf(cm + 0.5)}
                  y2={rulerTop + 14}
                  stroke="var(--color-ink-muted)"
                  strokeWidth={1.4}
                />
              )}

              {/* Highlight circle on start/end numbers during explain */}
              {(isStartTick || isEndTick) && (
                <circle
                  cx={tx}
                  cy={rulerTop + 42}
                  r={12}
                  fill={isStartTick ? 'var(--color-danger-soft)' : 'var(--color-mint-soft)'}
                  stroke={isStartTick ? 'var(--color-danger)' : 'var(--color-mint-strong)'}
                  strokeWidth={1.8}
                />
              )}

              {/* Tick number */}
              <text
                x={tx}
                y={rulerTop + 47}
                textAnchor="middle"
                fill={
                  isStartTick
                    ? 'var(--color-danger-strong)'
                    : isEndTick
                      ? 'var(--color-mint-strong)'
                      : 'var(--color-ink)'
                }
                fontSize={safeMax > 15 ? 12 : 14}
                fontWeight={isStartTick || isEndTick ? 800 : 700}
                style={{
                  fontFamily: 'var(--font-num)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {cm}
              </text>
            </g>
          );
        })}

        {/* Unit label cm */}
        <text
          x={rulerRight - 14}
          y={rulerTop + 47}
          textAnchor="end"
          fill="var(--color-ink-muted)"
          fontSize={12.5}
          fontWeight={800}
          style={{ fontFamily: 'var(--font-body)' }}
        >
          cm
        </text>
      </svg>
    </div>
  );
};
