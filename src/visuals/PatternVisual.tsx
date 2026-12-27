import React from 'react';
import type { PatternColor, PatternItem, PatternShape, PatternVisualPayload } from '../types';

interface PatternVisualProps {
  payload: PatternVisualPayload;
  showAnswer?: boolean;
  explainMode?: boolean;
  compact?: boolean;
  className?: string;
}

const COLOR_MAP: Record<PatternColor, { fill: string; soft: string; name: string }> = {
  mint: { fill: 'var(--color-mint)', soft: 'var(--color-mint-soft)', name: 'xanh bạc hà' },
  honey: { fill: 'var(--color-honey)', soft: 'var(--color-honey-soft)', name: 'vàng mật ong' },
  peach: { fill: 'var(--color-peach)', soft: 'var(--color-peach-soft)', name: 'cam đào' },
  sky: { fill: 'var(--color-sky)', soft: 'var(--color-sky-soft)', name: 'xanh trời' },
  berry: { fill: 'var(--color-berry)', soft: 'var(--color-berry-soft)', name: 'hồng dâu' },
};

const SHAPE_VI_NAMES: Record<PatternShape, string> = {
  circle: 'hình tròn',
  square: 'hình vuông',
  triangle: 'hình tam giác',
  star: 'ngôi sao',
  heart: 'trái tim',
  diamond: 'hình thoi',
};

const PatternGlyph: React.FC<{ item: PatternItem; x: number; y: number; size?: number }> = ({
  item,
  x,
  y,
  size = 18,
}) => {
  const fill = COLOR_MAP[item.color].fill;
  const stroke = 'var(--color-ink)';

  const renderShape = () => {
    switch (item.shape) {
      case 'circle':
        return <circle cx={0} cy={0} r={size} fill={fill} stroke={stroke} strokeWidth={2.2} />;

      case 'square':
        return (
          <rect
            x={-size * 0.9}
            y={-size * 0.9}
            width={size * 1.8}
            height={size * 1.8}
            rx={4}
            fill={fill}
            stroke={stroke}
            strokeWidth={2.2}
          />
        );

      case 'triangle':
        return (
          <polygon
            points={`0,${-size} ${-size * 1.05},${size * 0.88} ${size * 1.05},${size * 0.88}`}
            fill={fill}
            stroke={stroke}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        );

      case 'star': {
        const outer = size * 1.08;
        const inner = size * 0.46;
        const pts: string[] = [];
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? outer : inner;
          const deg = i * 36 - 90;
          const rad = (deg * Math.PI) / 180;
          pts.push(`${(Math.cos(rad) * r).toFixed(1)},${(Math.sin(rad) * r).toFixed(1)}`);
        }
        return (
          <polygon
            points={pts.join(' ')}
            fill={fill}
            stroke={stroke}
            strokeWidth={2.1}
            strokeLinejoin="round"
          />
        );
      }

      case 'heart': {
        const s = size / 18;
        return (
          <path
            d="M0,15 C-12,7 -19,-1 -17,-9 C-15,-16 -6,-17 0,-10 C6,-17 15,-16 17,-9 C19,-1 12,7 0,15 Z"
            transform={`scale(${s})`}
            fill={fill}
            stroke={stroke}
            strokeWidth={2.2 / s}
            strokeLinejoin="round"
          />
        );
      }

      case 'diamond':
        return (
          <polygon
            points={`0,${-size * 1.08} ${size * 0.92},0 0,${size * 1.08} ${-size * 0.92},0`}
            fill={fill}
            stroke={stroke}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        );
    }
  };

  return <g transform={`translate(${x}, ${y})`}>{renderShape()}</g>;
};

export const PatternVisual: React.FC<PatternVisualProps> = ({
  payload,
  showAnswer = false,
  explainMode = false,
  compact = false,
  className = '',
}) => {
  const { items, missingIndex, answerItem } = payload;
  const revealed = showAnswer || explainMode;
  const hasLabels =
    items.some((it) => Boolean(it.label)) || Boolean(answerItem.label);

  const count = Math.max(1, items.length);
  const slotW = compact ? 58 : 68;
  const slotH = hasLabels ? (compact ? 74 : 84) : (compact ? 60 : 70);
  const gap = compact ? 10 : 12;
  const padX = 16;
  const padY = 14;
  const width = padX * 2 + count * slotW + (count - 1) * gap;
  const height = padY * 2 + slotH;

  const ariaSequence = items
    .map((it, idx) => {
      if (idx === missingIndex) {
        return revealed
          ? `ô đáp án ${SHAPE_VI_NAMES[answerItem.shape]} màu ${COLOR_MAP[answerItem.color].name}`
          : 'ô dấu hỏi chấm';
      }
      return `${SHAPE_VI_NAMES[it.shape]} màu ${COLOR_MAP[it.color].name}`;
    })
    .join(', ');

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-w-[620px]"
        role="img"
        aria-label={`Dãy hình theo quy luật: ${ariaSequence}`}
      >
        <rect
          x={4}
          y={4}
          width={width - 8}
          height={height - 8}
          rx={18}
          fill="var(--color-surface-elevated)"
          stroke="var(--color-line)"
          strokeWidth={1.8}
        />

        {items.map((item, idx) => {
          const sx = padX + idx * (slotW + gap);
          const sy = padY;
          const isMissing = idx === missingIndex;
          const displayItem = isMissing ? answerItem : item;
          const glyphY = hasLabels ? sy + slotH / 2 - 9 : sy + slotH / 2;

          return (
            <g key={idx}>
              <rect
                x={sx}
                y={sy}
                width={slotW}
                height={slotH}
                rx={14}
                fill={
                  isMissing
                    ? revealed
                      ? 'var(--color-success-soft)'
                      : 'var(--color-honey-soft)'
                    : 'var(--color-surface)'
                }
                stroke={
                  isMissing
                    ? revealed
                      ? 'var(--color-success-strong)'
                      : 'var(--color-honey-strong)'
                    : 'var(--color-line-strong)'
                }
                strokeWidth={isMissing ? 2.6 : 1.8}
                strokeDasharray={isMissing && !revealed ? '6 4' : undefined}
              />

              {isMissing && !revealed ? (
                <text
                  x={sx + slotW / 2}
                  y={sy + slotH / 2 + 10}
                  textAnchor="middle"
                  fill="var(--color-honey-strong)"
                  fontSize={compact ? 26 : 30}
                  fontWeight={800}
                  className="animate-pulse"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  ?
                </text>
              ) : (
                <>
                  <PatternGlyph
                    item={displayItem}
                    x={sx + slotW / 2}
                    y={glyphY}
                    size={compact ? 16 : 19}
                  />
                  {displayItem.label && (
                    <text
                      x={sx + slotW / 2}
                      y={sy + slotH - 8}
                      textAnchor="middle"
                      fill="var(--color-ink)"
                      fontSize={12}
                      fontWeight={700}
                      style={{
                        fontFamily: 'var(--font-num)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {displayItem.label}
                    </text>
                  )}
                  {isMissing && revealed && (
                    <g transform={`translate(${sx + slotW - 9}, ${sy + 9})`}>
                      <circle
                        cx={0}
                        cy={0}
                        r={9}
                        fill="var(--color-success)"
                        stroke="var(--color-surface-elevated)"
                        strokeWidth={1.8}
                      />
                      <path
                        d="M-3.8,0.2 L-1.2,2.8 L4,-2.6"
                        fill="none"
                        stroke="var(--color-on-accent)"
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  )}
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
