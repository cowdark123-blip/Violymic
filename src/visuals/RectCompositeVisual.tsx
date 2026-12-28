import React from 'react';
import { formatViNumber } from '../generators/vietnameseNumbers';
import type { RectCompositeVisualPayload } from '../types';

interface RectCompositeVisualProps {
  payload: RectCompositeVisualPayload;
  interactive?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  compact?: boolean;
  printMode?: boolean;
  className?: string;
}

function fmtNum(n: number): string {
  if (Number.isInteger(n)) return formatViNumber(n);
  return (Math.round(n * 100) / 100).toString().replace('.', ',');
}

interface LabelPillProps {
  x: number;
  y: number;
  text: string;
  bg?: string;
  stroke?: string;
  color?: string;
  fontSize?: number;
}

const LabelPill: React.FC<LabelPillProps> = ({
  x,
  y,
  text,
  bg = 'var(--color-surface-elevated)',
  stroke = 'var(--color-line-strong)',
  color = 'var(--color-ink)',
  fontSize = 13,
}) => {
  const pillW = Math.max(46, text.length * (fontSize * 0.58) + 18);
  const pillH = fontSize + 11;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect
        x={-pillW / 2}
        y={-pillH / 2}
        width={pillW}
        height={pillH}
        rx={pillH / 2}
        fill={bg}
        stroke={stroke}
        strokeWidth={1.6}
      />
      <text
        x={0}
        y={fontSize * 0.36}
        textAnchor="middle"
        fill={color}
        fontSize={fontSize}
        fontWeight={800}
        style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
      >
        {text}
      </text>
    </g>
  );
};

export const RectCompositeVisual: React.FC<RectCompositeVisualProps> = ({
  payload,
  explainMode = false,
  showAnswer = false,
  compact = false,
  className = '',
}) => {
  const { shape, unit, width: rawW, height: rawH, side, diag1, diag2, totalW, totalH, cutW, cutH, caption } =
    payload;
  const showExplain = explainMode || showAnswer;

  const svgW = 580;
  const baseH = compact ? 256 : 292;
  const svgH = baseH + (showExplain ? 36 : 0);
  const cx = svgW / 2;
  const cy = baseH / 2 - 4;

  let ariaLabel = 'Hình học phẳng lớp 4.';

  const renderShape = () => {
    if (shape === 'square') {
      const a = Math.max(1, rawW ?? rawH ?? 6);
      const s = compact ? 148 : 168;
      const x0 = cx - s / 2;
      const y0 = cy - s / 2;
      ariaLabel = `Hình vuông có cạnh dài ${fmtNum(a)} ${unit}.`;

      return (
        <g>
          <rect
            x={x0}
            y={y0}
            width={s}
            height={s}
            fill="var(--color-mint-soft)"
            stroke="var(--color-ink)"
            strokeWidth={2.5}
          />
          {/* Right-angle markers */}
          <path
            d={`M ${x0} ${y0 + 16} L ${x0 + 16} ${y0 + 16} L ${x0 + 16} ${y0}`}
            fill="none"
            stroke="var(--color-danger)"
            strokeWidth={2}
          />
          <path
            d={`M ${x0} ${y0 + s - 16} L ${x0 + 16} ${y0 + s - 16} L ${x0 + 16} ${y0 + s}`}
            fill="none"
            stroke="var(--color-danger)"
            strokeWidth={2}
          />
          {/* Equal-side tick marks on all 4 sides */}
          <line x1={cx} y1={y0 - 6} x2={cx} y2={y0 + 6} stroke="var(--color-mint-strong)" strokeWidth={2.2} />
          <line x1={cx} y1={y0 + s - 6} x2={cx} y2={y0 + s + 6} stroke="var(--color-mint-strong)" strokeWidth={2.2} />
          <line x1={x0 - 6} y1={cy} x2={x0 + 6} y2={cy} stroke="var(--color-mint-strong)" strokeWidth={2.2} />
          <line x1={x0 + s - 6} y1={cy} x2={x0 + s + 6} y2={cy} stroke="var(--color-mint-strong)" strokeWidth={2.2} />

          {/* Bottom side label */}
          <LabelPill
            x={cx}
            y={y0 + s + 26}
            text={`${fmtNum(a)} ${unit}`}
            bg="var(--color-mint-soft)"
            stroke="var(--color-mint-strong)"
            color="var(--color-mint-strong)"
          />

          {showExplain && (
            <LabelPill
              x={cx}
              y={svgH - 22}
              text={`P = ${fmtNum(a)} × 4 = ${fmtNum(a * 4)} ${unit}  |  S = ${fmtNum(a)} × ${fmtNum(a)} = ${fmtNum(a * a)} ${unit}²`}
              bg="var(--color-surface)"
              stroke="var(--color-mint-strong)"
              color="var(--color-ink)"
              fontSize={12.5}
            />
          )}
        </g>
      );
    }

    if (shape === 'rectangle') {
      const wVal = Math.max(1, rawW ?? 8);
      const hVal = Math.max(1, rawH ?? 5);
      const ratio = Math.max(0.48, Math.min(2.2, wVal / hVal));
      const maxDrawW = 280;
      const maxDrawH = compact ? 150 : 172;
      let drawW = maxDrawW;
      let drawH = drawW / ratio;
      if (drawH > maxDrawH) {
        drawH = maxDrawH;
        drawW = drawH * ratio;
      }
      const x0 = cx - drawW / 2;
      const y0 = cy - drawH / 2;
      ariaLabel = `Hình chữ nhật có chiều dài ${fmtNum(wVal)} ${unit} và chiều rộng ${fmtNum(hVal)} ${unit}.`;

      return (
        <g>
          <rect
            x={x0}
            y={y0}
            width={drawW}
            height={drawH}
            fill="var(--color-sky-soft)"
            stroke="var(--color-ink)"
            strokeWidth={2.5}
          />
          {/* Right-angle markers */}
          <path
            d={`M ${x0} ${y0 + 16} L ${x0 + 16} ${y0 + 16} L ${x0 + 16} ${y0}`}
            fill="none"
            stroke="var(--color-danger)"
            strokeWidth={2}
          />
          <path
            d={`M ${x0 + drawW} ${y0 + drawH - 16} L ${x0 + drawW - 16} ${y0 + drawH - 16} L ${x0 + drawW - 16} ${y0 + drawH}`}
            fill="none"
            stroke="var(--color-danger)"
            strokeWidth={2}
          />

          {/* Width label (bottom) */}
          <LabelPill
            x={cx}
            y={y0 + drawH + 26}
            text={`${fmtNum(wVal)} ${unit}`}
            bg="var(--color-sky-soft)"
            stroke="var(--color-sky-strong)"
            color="var(--color-sky-strong)"
          />
          {/* Height label (right) */}
          <LabelPill
            x={x0 + drawW + 46}
            y={cy}
            text={`${fmtNum(hVal)} ${unit}`}
            bg="var(--color-honey-soft)"
            stroke="var(--color-honey-strong)"
            color="var(--color-honey-strong)"
          />

          {showExplain && (
            <LabelPill
              x={cx}
              y={svgH - 22}
              text={`S = ${fmtNum(wVal)} × ${fmtNum(hVal)} = ${fmtNum(wVal * hVal)} ${unit}²`}
              bg="var(--color-mint-soft)"
              stroke="var(--color-mint-strong)"
              color="var(--color-mint-strong)"
              fontSize={13}
            />
          )}
        </g>
      );
    }

    if (shape === 'parallelogram') {
      const baseVal = Math.max(1, rawW ?? 10);
      const hVal = Math.max(1, rawH ?? 6);
      const drawBase = 236;
      const drawH = compact ? 132 : 148;
      const skew = 56;
      const totalSpan = drawBase + skew;
      const leftBottomX = cx - totalSpan / 2;
      const bottomY = cy + drawH / 2;
      const topY = cy - drawH / 2;

      const pBL = { x: leftBottomX, y: bottomY };
      const pBR = { x: leftBottomX + drawBase, y: bottomY };
      const pTR = { x: leftBottomX + skew + drawBase, y: topY };
      const pTL = { x: leftBottomX + skew, y: topY };

      ariaLabel = `Hình bình hành có độ dài đáy ${fmtNum(baseVal)} ${unit}, chiều cao ${fmtNum(hVal)} ${unit}${
        side ? ` và cạnh bên ${fmtNum(side)} ${unit}` : ''
      }.`;

      return (
        <g>
          <polygon
            points={`${pTL.x},${pTL.y} ${pTR.x},${pTR.y} ${pBR.x},${pBR.y} ${pBL.x},${pBL.y}`}
            fill="var(--color-honey-soft)"
            stroke="var(--color-ink)"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />

          {/* Dashed perpendicular altitude h from top-left vertex to bottom base */}
          <line
            x1={pTL.x}
            y1={pTL.y}
            x2={pTL.x}
            y2={bottomY}
            stroke="var(--color-danger)"
            strokeWidth={2.4}
            strokeDasharray="6 4"
          />

          {/* Red right-angle square at foot of altitude */}
          <path
            d={`M ${pTL.x} ${bottomY - 15} L ${pTL.x + 15} ${bottomY - 15} L ${pTL.x + 15} ${bottomY}`}
            fill="var(--color-danger-soft)"
            stroke="var(--color-danger)"
            strokeWidth={2}
          />

          {/* Highlighted base edge in explain mode */}
          {showExplain && (
            <line
              x1={pBL.x}
              y1={pBL.y}
              x2={pBR.x}
              y2={pBR.y}
              stroke="var(--color-mint-strong)"
              strokeWidth={4}
              strokeLinecap="round"
            />
          )}

          {/* Altitude label placed cleanly to the right of dashed line */}
          <LabelPill
            x={pTL.x + 54}
            y={cy}
            text={`h = ${fmtNum(hVal)} ${unit}`}
            bg="var(--color-danger-soft)"
            stroke="var(--color-danger)"
            color="var(--color-danger-strong)"
          />

          {/* Base label centered below bottom edge */}
          <LabelPill
            x={(pBL.x + pBR.x) / 2}
            y={bottomY + 26}
            text={`${fmtNum(baseVal)} ${unit}`}
            bg="var(--color-mint-soft)"
            stroke="var(--color-mint-strong)"
            color="var(--color-mint-strong)"
          />

          {/* Optional slanted side label outside right slanted edge */}
          {side !== undefined && (
            <LabelPill
              x={(pBR.x + pTR.x) / 2 + 46}
              y={cy}
              text={`${fmtNum(side)} ${unit}`}
              bg="var(--color-surface-elevated)"
              stroke="var(--color-line-strong)"
              color="var(--color-ink)"
            />
          )}

          {showExplain && (
            <LabelPill
              x={cx}
              y={svgH - 20}
              text={`S = ${fmtNum(baseVal)} × ${fmtNum(hVal)} = ${fmtNum(baseVal * hVal)} ${unit}²`}
              bg="var(--color-mint-soft)"
              stroke="var(--color-mint-strong)"
              color="var(--color-mint-strong)"
              fontSize={13}
            />
          )}
        </g>
      );
    }

    if (shape === 'rhombus') {
      const mVal = Math.max(1, diag1 ?? rawW ?? 10);
      const nVal = Math.max(1, diag2 ?? rawH ?? 6);
      const ratio = Math.max(0.62, Math.min(1.85, mVal / nVal));
      let drawM = 310;
      let drawN = drawM / ratio;
      const maxDrawN = compact ? 184 : 206;
      if (drawN > maxDrawN) {
        drawN = maxDrawN;
        drawM = drawN * ratio;
      }
      // Guarantee generous room for offset diagonal pills
      drawM = Math.max(240, drawM);
      drawN = Math.max(166, drawN);

      const halfM = drawM / 2;
      const halfN = drawN / 2;

      const pT = { x: cx, y: cy - halfN };
      const pR = { x: cx + halfM, y: cy };
      const pB = { x: cx, y: cy + halfN };
      const pL = { x: cx - halfM, y: cy };

      ariaLabel = `Hình thoi có hai đường chéo vuông góc độ dài m = ${fmtNum(mVal)} ${unit} và n = ${fmtNum(nVal)} ${unit}.`;

      return (
        <g>
          <polygon
            points={`${pT.x},${pT.y} ${pR.x},${pR.y} ${pB.x},${pB.y} ${pL.x},${pL.y}`}
            fill="var(--color-berry-soft)"
            stroke="var(--color-ink)"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />

          {/* Dashed diagonals */}
          <line
            x1={pL.x + 3}
            y1={cy}
            x2={pR.x - 3}
            y2={cy}
            stroke="var(--color-sky-strong)"
            strokeWidth={2.4}
            strokeDasharray="6 4"
          />
          <line
            x1={cx}
            y1={pT.y + 3}
            x2={cx}
            y2={pB.y - 3}
            stroke="var(--color-peach-strong)"
            strokeWidth={2.4}
            strokeDasharray="6 4"
          />

          {/* Right-angle symbol in TOP-LEFT quadrant of center intersection */}
          <path
            d={`M ${cx - 14} ${cy} L ${cx - 14} ${cy - 14} L ${cx} ${cy - 14}`}
            fill="var(--color-danger-soft)"
            stroke="var(--color-danger)"
            strokeWidth={2}
          />

          {/* Diagonal endpoint dots */}
          {[pT, pR, pB, pL].map((pt, idx) => (
            <circle key={idx} cx={pt.x} cy={pt.y} r={3.5} fill="var(--color-ink)" />
          ))}

          {/* Offset diagonal labels well away from center intersection */}
          <LabelPill
            x={cx + halfM * 0.56}
            y={cy - 1}
            text={`m = ${fmtNum(mVal)} ${unit}`}
            bg="var(--color-sky-soft)"
            stroke="var(--color-sky-strong)"
            color="var(--color-sky-strong)"
            fontSize={12.5}
          />
          <LabelPill
            x={cx}
            y={cy + halfN * 0.54}
            text={`n = ${fmtNum(nVal)} ${unit}`}
            bg="var(--color-peach-soft)"
            stroke="var(--color-peach-strong)"
            color="var(--color-peach-strong)"
            fontSize={12.5}
          />

          {showExplain && (
            <LabelPill
              x={cx}
              y={svgH - 20}
              text={`S = (${fmtNum(mVal)} × ${fmtNum(nVal)}) : 2 = ${fmtNum((mVal * nVal) / 2)} ${unit}²`}
              bg="var(--color-mint-soft)"
              stroke="var(--color-mint-strong)"
              color="var(--color-mint-strong)"
              fontSize={13}
            />
          )}
        </g>
      );
    }

    // --- L_SHAPE ---
    const safeTotalW = Math.max(2, totalW ?? rawW ?? 10);
    const safeTotalH = Math.max(2, totalH ?? rawH ?? 8);
    const safeCutW = Math.min(safeTotalW - 1, Math.max(1, cutW ?? Math.floor(safeTotalW / 2)));
    const safeCutH = Math.min(safeTotalH - 1, Math.max(1, cutH ?? Math.floor(safeTotalH / 2)));
    const topBarW = safeTotalW - safeCutW;
    const bottomBarH = safeTotalH - safeCutH;

    // Clamped visual proportions so both sub-rectangles & cutout labels always fit cleanly
    const drawW = 286;
    const drawH = compact ? 168 : 186;
    const fracTopW = Math.max(0.35, Math.min(0.65, topBarW / safeTotalW));
    const fracCutH = Math.max(0.36, Math.min(0.62, safeCutH / safeTotalH));

    const x0 = cx - drawW / 2;
    const y0 = cy - drawH / 2 + 4;
    const xCut = x0 + drawW * fracTopW;
    const xRight = x0 + drawW;
    const yCut = y0 + drawH * fracCutH;
    const yBottom = y0 + drawH;

    const area1 = topBarW * safeCutH;
    const area2 = safeTotalW * bottomBarH;
    const totalArea = area1 + area2;

    ariaLabel = `Hình chữ L có chiều rộng đáy ${fmtNum(safeTotalW)} ${unit}, chiều cao bên trái ${fmtNum(safeTotalH)} ${unit}, khuyết góc trên bên phải kích thước ${fmtNum(safeCutW)} ${unit} nhân ${fmtNum(safeCutH)} ${unit}.`;

    return (
      <g>
        {/* In explain mode, shade the two sub-rectangles distinctly */}
        {showExplain ? (
          <g>
            <rect
              x={x0}
              y={y0}
              width={xCut - x0}
              height={yCut - y0}
              fill="var(--color-sky-soft)"
            />
            <rect
              x={x0}
              y={yCut}
              width={xRight - x0}
              height={yBottom - yCut}
              fill="var(--color-mint-soft)"
            />
          </g>
        ) : (
          <polygon
            points={`${x0},${y0} ${xCut},${y0} ${xCut},${yCut} ${xRight},${yCut} ${xRight},${yBottom} ${x0},${yBottom}`}
            fill="var(--color-honey-soft)"
          />
        )}

        {/* Dashed cut-out corner guide */}
        <path
          d={`M ${xCut} ${y0} L ${xRight} ${y0} L ${xRight} ${yCut}`}
          fill="none"
          stroke="var(--color-line-strong)"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />

        {/* Crisp L-shape outer contour */}
        <polygon
          points={`${x0},${y0} ${xCut},${y0} ${xCut},${yCut} ${xRight},${yCut} ${xRight},${yBottom} ${x0},${yBottom}`}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />

        {/* Bold dashed horizontal split line in explain mode */}
        {showExplain && (
          <g>
            <line
              x1={x0}
              y1={yCut}
              x2={xCut}
              y2={yCut}
              stroke="var(--color-danger)"
              strokeWidth={2.8}
              strokeDasharray="6 4"
            />
            {/* Hình 1 label inside top-left rectangle */}
            <text
              x={(x0 + xCut) / 2}
              y={(y0 + yCut) / 2 - 4}
              textAnchor="middle"
              fill="var(--color-sky-strong)"
              fontSize={12.5}
              fontWeight={800}
              style={{ fontFamily: 'var(--font-body)' }}
            >
              Hình 1
            </text>
            <text
              x={(x0 + xCut) / 2}
              y={(y0 + yCut) / 2 + 13}
              textAnchor="middle"
              fill="var(--color-sky-strong)"
              fontSize={12}
              fontWeight={800}
              style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
            >
              {`${fmtNum(topBarW)} × ${fmtNum(safeCutH)} = ${fmtNum(area1)}`}
            </text>

            {/* Hình 2 label inside bottom rectangle */}
            <text
              x={(x0 + xRight) / 2}
              y={(yCut + yBottom) / 2 - 4}
              textAnchor="middle"
              fill="var(--color-mint-strong)"
              fontSize={12.5}
              fontWeight={800}
              style={{ fontFamily: 'var(--font-body)' }}
            >
              Hình 2
            </text>
            <text
              x={(x0 + xRight) / 2}
              y={(yCut + yBottom) / 2 + 13}
              textAnchor="middle"
              fill="var(--color-mint-strong)"
              fontSize={12}
              fontWeight={800}
              style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
            >
              {`${fmtNum(safeTotalW)} × ${fmtNum(bottomBarH)} = ${fmtNum(area2)}`}
            </text>
          </g>
        )}

        {/* Outer dimension labels */}
        <LabelPill
          x={(x0 + xRight) / 2}
          y={yBottom + 22}
          text={`${fmtNum(safeTotalW)} ${unit}`}
          bg="var(--color-surface-elevated)"
          stroke="var(--color-ink)"
          fontSize={12.5}
        />
        <LabelPill
          x={x0 - 44}
          y={(y0 + yBottom) / 2}
          text={`${fmtNum(safeTotalH)} ${unit}`}
          bg="var(--color-surface-elevated)"
          stroke="var(--color-ink)"
          fontSize={12.5}
        />
        <LabelPill
          x={(x0 + xCut) / 2}
          y={y0 - 18}
          text={`${fmtNum(topBarW)} ${unit}`}
          bg="var(--color-sky-soft)"
          stroke="var(--color-sky-strong)"
          color="var(--color-sky-strong)"
          fontSize={12}
        />
        <LabelPill
          x={xRight + 42}
          y={(yCut + yBottom) / 2}
          text={`${fmtNum(bottomBarH)} ${unit}`}
          bg="var(--color-mint-soft)"
          stroke="var(--color-mint-strong)"
          color="var(--color-mint-strong)"
          fontSize={12}
        />

        {/* Cut-out step dimension hints cleanly positioned in cutout void */}
        <text
          x={xCut + 8}
          y={(y0 + yCut) / 2 + 4}
          textAnchor="start"
          fill="var(--color-ink-muted)"
          fontSize={11.5}
          fontWeight={700}
          style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
        >
          {`${fmtNum(safeCutH)} ${unit}`}
        </text>
        <text
          x={(xCut + xRight) / 2}
          y={yCut - 8}
          textAnchor="middle"
          fill="var(--color-ink-muted)"
          fontSize={11.5}
          fontWeight={700}
          style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
        >
          {`${fmtNum(safeCutW)} ${unit}`}
        </text>

        {showExplain && (
          <LabelPill
            x={cx}
            y={svgH - 18}
            text={`Tổng S = ${fmtNum(area1)} + ${fmtNum(area2)} = ${fmtNum(totalArea)} ${unit}²`}
            bg="var(--color-mint-soft)"
            stroke="var(--color-mint-strong)"
            color="var(--color-mint-strong)"
            fontSize={12.5}
          />
        )}
      </g>
    );
  };

  const content = renderShape();

  return (
    <div className={`w-full flex flex-col items-center ${className}`}>
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto max-w-[580px]"
        role="img"
        aria-label={ariaLabel}
      >
        <rect
          x={6}
          y={6}
          width={svgW - 12}
          height={svgH - 12}
          rx={18}
          fill="var(--color-surface-elevated)"
          stroke="var(--color-line)"
          strokeWidth={1.8}
        />
        {content}
      </svg>
      {caption && (
        <p className="mt-1 text-center text-xs font-semibold text-ink-muted">{caption}</p>
      )}
    </div>
  );
};
