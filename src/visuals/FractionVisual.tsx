import React from 'react';
import type { FractionModelItem, FractionVisualPayload } from '../types';

interface FractionVisualProps {
  payload: FractionVisualPayload;
  interactive?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  compact?: boolean;
  printMode?: boolean;
  className?: string;
}

type AccentKey = NonNullable<FractionModelItem['color']>;

const ACCENT_PALETTE: Record<AccentKey, { fill: string; soft: string; strong: string }> = {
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

const DEFAULT_ACCENTS: AccentKey[] = ['mint', 'sky', 'peach', 'honey', 'berry'];

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function simplifyFraction(num: number, den: number): { num: number; den: number } {
  if (num === 0) return { num: 0, den: 1 };
  const g = gcd(num, den);
  return { num: num / g, den: den / g };
}

function getAccent(item: FractionModelItem, index: number) {
  const key: AccentKey = item.color ?? DEFAULT_ACCENTS[index % DEFAULT_ACCENTS.length];
  return ACCENT_PALETTE[key];
}

function sanitizeItem(item: FractionModelItem) {
  const den = Math.max(1, Math.floor(Number.isFinite(item.den) ? item.den : 1));
  const num = Math.max(0, Math.floor(Number.isFinite(item.num) ? item.num : 0));
  return { ...item, num, den };
}

interface StackedFractionLabelProps {
  x: number;
  y: number;
  num: number;
  den: number;
  color: string;
  fontSize?: number;
}

const StackedFractionLabel: React.FC<StackedFractionLabelProps> = ({
  x,
  y,
  num,
  den,
  color,
  fontSize = 16,
}) => {
  const lineHalf = Math.max(13, String(Math.max(num, den)).length * 6.5 + 4);
  return (
    <g transform={`translate(${x}, ${y})`}>
      <text
        x={0}
        y={-5}
        textAnchor="middle"
        fill={color}
        fontSize={fontSize}
        fontWeight={800}
        style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
      >
        {num}
      </text>
      <line
        x1={-lineHalf}
        y1={0}
        x2={lineHalf}
        y2={0}
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <text
        x={0}
        y={fontSize + 1}
        textAnchor="middle"
        fill={color}
        fontSize={fontSize}
        fontWeight={800}
        style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
      >
        {den}
      </text>
    </g>
  );
};

interface PieProps {
  cx: number;
  cy: number;
  r: number;
  num: number;
  den: number;
  fill: string;
  soft: string;
}

const SinglePie: React.FC<PieProps> = ({ cx, cy, r, num, den, fill, soft }) => {
  const shaded = Math.max(0, Math.min(den, num));

  if (den === 1) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={shaded >= 1 ? fill : soft}
        stroke="var(--color-ink)"
        strokeWidth={2.2}
      />
    );
  }

  const stepRad = (2 * Math.PI) / den;
  const startOffset = -Math.PI / 2;

  return (
    <g>
      {Array.from({ length: den }).map((_, i) => {
        const a1 = startOffset + i * stepRad;
        const a2 = startOffset + (i + 1) * stepRad;
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const x2 = cx + r * Math.cos(a2);
        const y2 = cy + r * Math.sin(a2);
        const largeArc = stepRad > Math.PI ? 1 : 0;
        const d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;

        return (
          <path
            key={i}
            d={d}
            fill={i < shaded ? fill : soft}
            stroke="var(--color-ink)"
            strokeWidth={den > 10 ? 1.4 : 2}
            strokeLinejoin="round"
          />
        );
      })}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth={2.2}
      />
    </g>
  );
};

interface FractionBarStripProps {
  x: number;
  y: number;
  unitWidth: number;
  height: number;
  num: number;
  den: number;
  totalUnits: number;
  fill: string;
  soft: string;
  commonDivisions?: number;
}

const FractionBarStrip: React.FC<FractionBarStripProps> = ({
  x,
  y,
  unitWidth,
  height,
  num,
  den,
  totalUnits,
  fill,
  soft,
  commonDivisions,
}) => {
  const totalCells = den * totalUnits;
  const cellW = unitWidth / den;
  const fullW = unitWidth * totalUnits;

  return (
    <g>
      {/* Background strip */}
      <rect
        x={x}
        y={y}
        width={fullW}
        height={height}
        rx={8}
        fill={soft}
        stroke="var(--color-ink)"
        strokeWidth={2.2}
      />

      {/* Individual cells */}
      {Array.from({ length: totalCells }).map((_, idx) => {
        const cx = x + idx * cellW;
        const isShaded = idx < num;
        return (
          <rect
            key={idx}
            x={cx}
            y={y}
            width={cellW}
            height={height}
            rx={idx === 0 || idx === totalCells - 1 ? 6 : 0}
            fill={isShaded ? fill : 'transparent'}
            opacity={isShaded ? 0.9 : 1}
          />
        );
      })}

      {/* Cell divider lines */}
      {Array.from({ length: totalCells - 1 }).map((_, idx) => {
        const lx = x + (idx + 1) * cellW;
        const isUnitBoundary = (idx + 1) % den === 0;
        return (
          <line
            key={idx}
            x1={lx}
            y1={y}
            x2={lx}
            y2={y + height}
            stroke="var(--color-ink)"
            strokeWidth={isUnitBoundary ? 3 : den > 10 ? 1.2 : 1.7}
          />
        );
      })}

      {/* Subtle common-denominator tick guides in explain mode */}
      {commonDivisions && commonDivisions > den && commonDivisions <= 24 && (
        <g opacity={0.45}>
          {Array.from({ length: commonDivisions * totalUnits - 1 }).map((_, idx) => {
            const tx = x + ((idx + 1) * unitWidth) / commonDivisions;
            return (
              <line
                key={idx}
                x1={tx}
                y1={y + height - 7}
                x2={tx}
                y2={y + height}
                stroke="var(--color-ink)"
                strokeWidth={1.1}
                strokeDasharray="2 2"
              />
            );
          })}
        </g>
      )}

      {/* Crisp outer border */}
      <rect
        x={x}
        y={y}
        width={fullW}
        height={height}
        rx={8}
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth={2.2}
      />
    </g>
  );
};

export const FractionVisual: React.FC<FractionVisualProps> = ({
  payload,
  explainMode = false,
  showAnswer = false,
  compact = false,
  className = '',
}) => {
  const { mode, operation, showNumericLabels } = payload;
  const items = payload.items.map(sanitizeItem);
  const showExplain = explainMode || showAnswer;
  const revealNumbers = Boolean(showNumericLabels || showExplain);

  if (items.length === 0) {
    return null;
  }

  const maxUnits = Math.max(
    1,
    ...items.map((it) => Math.max(1, Math.ceil(it.num / it.den))),
  );

  // Compute comparison / arithmetic result when 2 items and operation specified
  const twoItems = items.length === 2 ? ([items[0], items[1]] as const) : null;
  let compareSymbol = '?';
  let resultSummaryText = '';
  let commonDen: number | undefined;

  if (twoItems) {
    const [a, b] = twoItems;
    const leftVal = a.num * b.den;
    const rightVal = b.num * a.den;
    const cmp = leftVal > rightVal ? '>' : leftVal < rightVal ? '<' : '=';
    commonDen = lcm(a.den, b.den);

    if (operation === 'compare') {
      compareSymbol = showExplain ? cmp : '?';
      if (showExplain) {
        resultSummaryText = `${a.num}/${a.den} ${cmp} ${b.num}/${b.den}`;
      }
    } else if (operation === '+') {
      compareSymbol = '+';
      if (showExplain) {
        const rawNum = a.num * (commonDen / a.den) + b.num * (commonDen / b.den);
        const simp = simplifyFraction(rawNum, commonDen);
        const simpStr = simp.den === 1 ? `${simp.num}` : `${simp.num}/${simp.den}`;
        const rawStr = `${rawNum}/${commonDen}`;
        resultSummaryText =
          rawStr === simpStr
            ? `${a.num}/${a.den} + ${b.num}/${b.den} = ${simpStr}`
            : `${a.num}/${a.den} + ${b.num}/${b.den} = ${rawStr} = ${simpStr}`;
      }
    } else if (operation === '-') {
      compareSymbol = '−';
      if (showExplain) {
        const rawNum = a.num * (commonDen / a.den) - b.num * (commonDen / b.den);
        const simp = simplifyFraction(Math.abs(rawNum), commonDen);
        const sign = rawNum < 0 ? '−' : '';
        const simpStr = simp.den === 1 ? `${sign}${simp.num}` : `${sign}${simp.num}/${simp.den}`;
        const rawStr = `${sign}${Math.abs(rawNum)}/${commonDen}`;
        resultSummaryText =
          rawStr === simpStr
            ? `${a.num}/${a.den} − ${b.num}/${b.den} = ${simpStr}`
            : `${a.num}/${a.den} − ${b.num}/${b.den} = ${rawStr} = ${simpStr}`;
      }
    }
  }

  const ariaParts = items.map(
    (it, idx) =>
      `${it.label ? `${it.label}: ` : `Hình ${idx + 1}: `}tô màu ${it.num} phần trong ${it.den} phần bằng nhau`,
  );
  const ariaLabel = `Mô hình phân số dạng ${mode === 'circle' ? 'hình tròn' : 'băng giấy'}: ${ariaParts.join('; ')}.${
    resultSummaryText ? ` Kết quả: ${resultSummaryText}.` : ''
  }`;

  // --- BAR MODE ---
  if (mode === 'bar') {
    const width = 620;
    const hasLeftLabel = items.some((it) => Boolean(it.label));
    const barLeft = hasLeftLabel ? 112 : 44;
    const barRightPad = revealNumbers ? 86 : 44;
    const fullBarWidth = width - barLeft - barRightPad;
    const unitWidth = fullBarWidth / maxUnits;
    const barH = compact ? 38 : 44;
    const rowGap = compact ? 22 : 28;
    const topPad = 30;
    const showResultBanner = Boolean(showExplain && resultSummaryText);
    const totalHeight =
      topPad +
      items.length * barH +
      Math.max(0, items.length - 1) * rowGap +
      (showResultBanner ? 62 : 26);

    // Reference end X for visual length comparison when 2 items
    const endX0 = twoItems ? barLeft + (twoItems[0].num / twoItems[0].den) * unitWidth : 0;
    const endX1 = twoItems ? barLeft + (twoItems[1].num / twoItems[1].den) * unitWidth : 0;

    return (
      <div className={`w-full flex justify-center ${className}`}>
        <svg
          viewBox={`0 0 ${width} ${totalHeight}`}
          className="w-full h-auto max-w-[620px]"
          role="img"
          aria-label={ariaLabel}
        >
          <rect
            x={6}
            y={6}
            width={width - 12}
            height={totalHeight - 12}
            rx={18}
            fill="var(--color-surface-elevated)"
            stroke="var(--color-line)"
            strokeWidth={1.8}
          />

          {/* Aligned 0 and 1 (unit) vertical reference ticks when comparing 2 bars */}
          {twoItems && (
            <g opacity={0.55}>
              <line
                x1={barLeft}
                y1={topPad - 8}
                x2={barLeft}
                y2={topPad + 2 * barH + rowGap + 6}
                stroke="var(--color-line-strong)"
                strokeWidth={1.4}
                strokeDasharray="3 3"
              />
              <line
                x1={barLeft + unitWidth}
                y1={topPad - 8}
                x2={barLeft + unitWidth}
                y2={topPad + 2 * barH + rowGap + 6}
                stroke="var(--color-line-strong)"
                strokeWidth={1.4}
                strokeDasharray="3 3"
              />
            </g>
          )}

          {/* Stacked aligned fraction bars */}
          {items.map((it, idx) => {
            const palette = getAccent(it, idx);
            const rowY = topPad + idx * (barH + rowGap);
            const midY = rowY + barH / 2;
            return (
              <g key={idx}>
                {it.label && (
                  <text
                    x={barLeft - 14}
                    y={midY + 5}
                    textAnchor="end"
                    fill="var(--color-ink)"
                    fontSize={14}
                    fontWeight={700}
                    style={{ fontFamily: 'var(--font-body)' }}
                  >
                    {it.label}
                  </text>
                )}

                <FractionBarStrip
                  x={barLeft}
                  y={rowY}
                  unitWidth={unitWidth}
                  height={barH}
                  num={it.num}
                  den={it.den}
                  totalUnits={maxUnits}
                  fill={palette.fill}
                  soft={palette.soft}
                  commonDivisions={showExplain && twoItems ? commonDen : undefined}
                />

                {revealNumbers && (
                  <StackedFractionLabel
                    x={barLeft + fullBarWidth + 42}
                    y={midY}
                    num={it.num}
                    den={it.den}
                    color={palette.strong}
                    fontSize={16}
                  />
                )}
              </g>
            );
          })}

          {/* Explain mode vertical dashed alignment guides showing exact length difference */}
          {twoItems && showExplain && (
            <g>
              <line
                x1={endX0}
                y1={topPad - 6}
                x2={endX0}
                y2={topPad + 2 * barH + rowGap + 6}
                stroke={getAccent(twoItems[0], 0).strong}
                strokeWidth={2.2}
                strokeDasharray="5 4"
              />
              <line
                x1={endX1}
                y1={topPad - 6}
                x2={endX1}
                y2={topPad + 2 * barH + rowGap + 6}
                stroke={getAccent(twoItems[1], 1).strong}
                strokeWidth={2.2}
                strokeDasharray="5 4"
              />
            </g>
          )}

          {/* Operator badge between bars when 2 items and operation specified */}
          {twoItems && operation && !showResultBanner && (
            <g transform={`translate(${barLeft + fullBarWidth + 42}, ${topPad + barH + rowGap / 2})`}>
              <circle
                cx={0}
                cy={0}
                r={13}
                fill="var(--color-honey-soft)"
                stroke="var(--color-honey-strong)"
                strokeWidth={1.8}
              />
              <text
                x={0}
                y={5}
                textAnchor="middle"
                fill="var(--color-honey-strong)"
                fontSize={14}
                fontWeight={800}
                style={{ fontFamily: 'var(--font-num)' }}
              >
                {compareSymbol}
              </text>
            </g>
          )}

          {/* Explain summary pill */}
          {showResultBanner && (
            <g transform={`translate(${width / 2}, ${totalHeight - 30})`}>
              <rect
                x={-165}
                y={-15}
                width={330}
                height={30}
                rx={15}
                fill="var(--color-mint-soft)"
                stroke="var(--color-mint-strong)"
                strokeWidth={2}
              />
              <text
                x={0}
                y={5}
                textAnchor="middle"
                fill="var(--color-mint-strong)"
                fontSize={14.5}
                fontWeight={800}
                style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
              >
                {resultSummaryText}
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  }

  // --- CIRCLE MODE ---
  const showAlignedExplainBars = Boolean(
    twoItems && showExplain && (operation === 'compare' || operation === '+' || operation === '-'),
  );
  const width = 620;
  const singlePieRadius = items.length === 1 ? (compact ? 64 : 74) : compact ? 54 : 62;
  const pieCenterY = 26 + singlePieRadius + (items.some((i) => i.label) ? 18 : 0);
  const labelRowY = pieCenterY + singlePieRadius + (revealNumbers ? 36 : 16);
  const explainBarsTopY = labelRowY + 26;
  const explainBarH = 26;
  const explainBarGap = 14;
  const totalHeight = showAlignedExplainBars
    ? explainBarsTopY + 2 * explainBarH + explainBarGap + 54
    : labelRowY + (revealNumbers ? 28 : 14);

  const getPieGroupCenterX = (idx: number, count: number) => {
    if (count === 1) return width / 2;
    if (count === 2) return idx === 0 ? width * 0.3 : width * 0.7;
    const usable = width - 100;
    return 50 + (usable / (count - 1)) * idx;
  };

  const renderItemPies = (it: ReturnType<typeof sanitizeItem>, idx: number) => {
    const palette = getAccent(it, idx);
    const groupCx = getPieGroupCenterX(idx, items.length);
    const circleCount = Math.min(3, Math.max(1, Math.ceil(it.num / it.den)));
    const r = circleCount > 1 ? Math.min(singlePieRadius * 0.68, 42) : singlePieRadius;
    const spacing = r * 2 + 10;
    const startCx = groupCx - ((circleCount - 1) * spacing) / 2;

    return (
      <g key={idx}>
        {it.label && (
          <text
            x={groupCx}
            y={28}
            textAnchor="middle"
            fill="var(--color-ink)"
            fontSize={14}
            fontWeight={700}
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {it.label}
          </text>
        )}

        {Array.from({ length: circleCount }).map((_, cIdx) => {
          const remaining = Math.max(0, it.num - cIdx * it.den);
          const shadedHere = Math.min(it.den, remaining);
          return (
            <SinglePie
              key={cIdx}
              cx={startCx + cIdx * spacing}
              cy={pieCenterY}
              r={r}
              num={shadedHere}
              den={it.den}
              fill={palette.fill}
              soft={palette.soft}
            />
          );
        })}

        {revealNumbers && (
          <StackedFractionLabel
            x={groupCx}
            y={pieCenterY + singlePieRadius + 30}
            num={it.num}
            den={it.den}
            color={palette.strong}
            fontSize={17}
          />
        )}
      </g>
    );
  };

  // Equal-width aligned bars in explain mode for circle compare/+/-
  const compBarLeft = 72;
  const compBarWidth = width - 144;
  const compUnitW = compBarWidth / maxUnits;

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${totalHeight}`}
        className="w-full h-auto max-w-[620px]"
        role="img"
        aria-label={ariaLabel}
      >
        <rect
          x={6}
          y={6}
          width={width - 12}
          height={totalHeight - 12}
          rx={18}
          fill="var(--color-surface-elevated)"
          stroke="var(--color-line)"
          strokeWidth={1.8}
        />

        {items.map((it, idx) => renderItemPies(it, idx))}

        {/* Center operator badge between 2 pies */}
        {twoItems && operation && (
          <g transform={`translate(${width / 2}, ${pieCenterY})`}>
            <circle
              cx={0}
              cy={0}
              r={20}
              fill={showExplain ? 'var(--color-mint-soft)' : 'var(--color-honey-soft)'}
              stroke={showExplain ? 'var(--color-mint-strong)' : 'var(--color-honey-strong)'}
              strokeWidth={2.2}
            />
            <text
              x={0}
              y={7}
              textAnchor="middle"
              fill={showExplain ? 'var(--color-mint-strong)' : 'var(--color-honey-strong)'}
              fontSize={20}
              fontWeight={800}
              style={{ fontFamily: 'var(--font-num)' }}
            >
              {compareSymbol}
            </text>
          </g>
        )}

        {/* Explain mode aligned comparison / operation bars below circles */}
        {showAlignedExplainBars && twoItems && (
          <g>
            <line
              x1={32}
              y1={explainBarsTopY - 14}
              x2={width - 32}
              y2={explainBarsTopY - 14}
              stroke="var(--color-line)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
            {twoItems.map((it, idx) => {
              const palette = getAccent(it, idx);
              const by = explainBarsTopY + idx * (explainBarH + explainBarGap);
              return (
                <g key={idx}>
                  <FractionBarStrip
                    x={compBarLeft}
                    y={by}
                    unitWidth={compUnitW}
                    height={explainBarH}
                    num={it.num}
                    den={it.den}
                    totalUnits={maxUnits}
                    fill={palette.fill}
                    soft={palette.soft}
                    commonDivisions={commonDen}
                  />
                  <text
                    x={compBarLeft + compBarWidth + 12}
                    y={by + explainBarH / 2 + 5}
                    textAnchor="start"
                    fill={palette.strong}
                    fontSize={13.5}
                    fontWeight={800}
                    style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {`${it.num}/${it.den}`}
                  </text>
                </g>
              );
            })}

            {resultSummaryText && (
              <g transform={`translate(${width / 2}, ${totalHeight - 26})`}>
                <rect
                  x={-165}
                  y={-14}
                  width={330}
                  height={28}
                  rx={14}
                  fill="var(--color-mint-soft)"
                  stroke="var(--color-mint-strong)"
                  strokeWidth={1.8}
                />
                <text
                  x={0}
                  y={5}
                  textAnchor="middle"
                  fill="var(--color-mint-strong)"
                  fontSize={14}
                  fontWeight={800}
                  style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
                >
                  {resultSummaryText}
                </text>
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};
