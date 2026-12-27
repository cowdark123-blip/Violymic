import React, { useMemo } from 'react';
import type { PyramidVisualPayload } from '../types';

interface PyramidVisualProps {
  payload: PyramidVisualPayload;
  showAnswer?: boolean;
  explainMode?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Solves any null cell in an addition pyramid where cell[r][c] = cell[r+1][c] + cell[r+1][c+1].
 */
function solvePyramid(rows: Array<Array<number | null>>): Array<Array<number | null>> {
  const grid = rows.map((r) => [...r]);
  for (let pass = 0; pass < grid.length * 2; pass++) {
    let changed = false;
    for (let r = grid.length - 2; r >= 0; r--) {
      for (let c = 0; c < grid[r].length; c++) {
        const top = grid[r][c];
        const left = grid[r + 1]?.[c] ?? null;
        const right = grid[r + 1]?.[c + 1] ?? null;

        if (top === null && left !== null && right !== null) {
          grid[r][c] = left + right;
          changed = true;
        } else if (top !== null && left === null && right !== null) {
          grid[r + 1][c] = top - right;
          changed = true;
        } else if (top !== null && left !== null && right === null) {
          grid[r + 1][c + 1] = top - left;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return grid;
}

const TIER_FILLS = [
  'var(--color-honey-soft)',
  'var(--color-sky-soft)',
  'var(--color-mint-soft)',
  'var(--color-peach-soft)',
];

export const PyramidVisual: React.FC<PyramidVisualProps> = ({
  payload,
  showAnswer = false,
  explainMode = false,
  compact = false,
  className = '',
}) => {
  const { rows, missingPos } = payload;
  const revealed = showAnswer || explainMode;
  const solved = useMemo(() => solvePyramid(rows), [rows]);

  const numRows = Math.max(1, rows.length);
  const maxCols = Math.max(1, ...rows.map((r) => r.length));

  const cellW = compact ? 66 : 78;
  const cellH = compact ? 44 : 50;
  const gapX = compact ? 14 : 18;
  const gapY = revealed ? (compact ? 26 : 30) : (compact ? 14 : 18);
  const padX = 28;
  const padY = 20;

  const width = Math.max(280, padX * 2 + maxCols * cellW + (maxCols - 1) * gapX);
  const height = padY * 2 + numRows * cellH + (numRows - 1) * gapY;

  const cellCenter = (r: number, c: number) => {
    const rowLen = rows[r]?.length ?? 1;
    const rowWidth = rowLen * cellW + (rowLen - 1) * gapX;
    const startX = (width - rowWidth) / 2;
    const cx = startX + c * (cellW + gapX) + cellW / 2;
    const cy = padY + r * (cellH + gapY) + cellH / 2;
    return { cx, cy };
  };

  const [missR, missC] = missingPos;
  const solvedMissingVal = solved[missR]?.[missC] ?? null;

  const ariaRows = rows
    .map((row, rIdx) => {
      const vals = row.map((v, cIdx) => {
        const isMiss = (rIdx === missR && cIdx === missC) || v === null;
        if (isMiss) {
          return revealed && solved[rIdx]?.[cIdx] !== null
            ? `${solved[rIdx][cIdx]} (ô cần tìm)`
            : 'dấu hỏi chấm';
        }
        return String(v);
      });
      return `Hàng ${rIdx + 1}: ${vals.join(', ')}`;
    })
    .join('. ');

  return (
    <div className={`w-full flex flex-col items-center gap-2 ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={`w-full h-auto ${compact ? 'max-w-[300px]' : 'max-w-[380px]'}`}
        role="img"
        aria-label={`Kim tự tháp số phép cộng ${numRows} tầng. ${ariaRows}.`}
      >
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

        {/* Addition connectors when showAnswer or explainMode */}
        {revealed &&
          rows.slice(0, -1).map((row, r) =>
            row.map((_, c) => {
              if (rows[r + 1]?.[c] === undefined || rows[r + 1]?.[c + 1] === undefined) {
                return null;
              }
              const top = cellCenter(r, c);
              const left = cellCenter(r + 1, c);
              const right = cellCenter(r + 1, c + 1);
              const midY = (top.cy + cellH / 2 + (left.cy - cellH / 2)) / 2;

              const touchesMissing =
                (r === missR && c === missC) ||
                (r + 1 === missR && (c === missC || c + 1 === missC));

              return (
                <g key={`conn-${r}-${c}`}>
                  <path
                    d={`M ${left.cx} ${left.cy - cellH / 2} Q ${left.cx} ${midY} ${top.cx} ${top.cy + cellH / 2 + 2}`}
                    fill="none"
                    stroke={
                      touchesMissing ? 'var(--color-mint-strong)' : 'var(--color-line-strong)'
                    }
                    strokeWidth={touchesMissing ? 2.4 : 1.7}
                  />
                  <path
                    d={`M ${right.cx} ${right.cy - cellH / 2} Q ${right.cx} ${midY} ${top.cx} ${top.cy + cellH / 2 + 2}`}
                    fill="none"
                    stroke={
                      touchesMissing ? 'var(--color-mint-strong)' : 'var(--color-line-strong)'
                    }
                    strokeWidth={touchesMissing ? 2.4 : 1.7}
                  />
                  <circle
                    cx={top.cx}
                    cy={midY + 3}
                    r={9.5}
                    fill={touchesMissing ? 'var(--color-mint-soft)' : 'var(--color-surface)'}
                    stroke={
                      touchesMissing ? 'var(--color-mint-strong)' : 'var(--color-line-strong)'
                    }
                    strokeWidth={1.5}
                  />
                  <text
                    x={top.cx}
                    y={midY + 7}
                    textAnchor="middle"
                    fill={
                      touchesMissing ? 'var(--color-mint-strong)' : 'var(--color-ink-muted)'
                    }
                    fontSize={13}
                    fontWeight={800}
                    style={{ fontFamily: 'var(--font-num)' }}
                  >
                    +
                  </text>
                </g>
              );
            }),
          )}

        {/* Pyramid tiles */}
        {rows.map((row, r) =>
          row.map((val, c) => {
            const { cx, cy } = cellCenter(r, c);
            const isMissing = (r === missR && c === missC) || val === null;
            const displayVal = isMissing ? (revealed ? solved[r]?.[c] : null) : val;

            const fill = isMissing
              ? revealed
                ? 'var(--color-success-soft)'
                : 'var(--color-honey-soft)'
              : TIER_FILLS[r % TIER_FILLS.length];

            const stroke = isMissing
              ? revealed
                ? 'var(--color-success-strong)'
                : 'var(--color-honey-strong)'
              : 'var(--color-ink)';

            return (
              <g key={`tile-${r}-${c}`}>
                <rect
                  x={cx - cellW / 2}
                  y={cy - cellH / 2}
                  width={cellW}
                  height={cellH}
                  rx={12}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isMissing ? 2.8 : 2.2}
                  strokeDasharray={isMissing && !revealed ? '6 4' : undefined}
                />
                <text
                  x={cx}
                  y={cy + 7}
                  textAnchor="middle"
                  fill={
                    isMissing
                      ? revealed
                        ? 'var(--color-success-strong)'
                        : 'var(--color-honey-strong)'
                      : 'var(--color-ink)'
                  }
                  fontSize={compact ? 19 : 22}
                  fontWeight={800}
                  style={{
                    fontFamily: 'var(--font-num)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {displayVal !== null && displayVal !== undefined ? displayVal : '?'}
                </text>
              </g>
            );
          }),
        )}
      </svg>

      {revealed && solvedMissingVal !== null && (
        <p className="text-xs sm:text-sm font-bold text-mint-strong font-num">
          Mỗi ô phía trên bằng tổng hai ô ngay phía dưới: ô cần tìm là {solvedMissingVal}
        </p>
      )}
    </div>
  );
};
