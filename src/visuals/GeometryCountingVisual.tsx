import React, { useEffect, useMemo, useState } from 'react';
import type { GeometryCountVisualPayload, GeometryTargetShape } from '../types';
import { ICON_VI_NAMES, VectorIcon } from './vectorIcons';

interface GeometryCountingVisualProps {
  payload: GeometryCountVisualPayload;
  interactive?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  compact?: boolean;
  className?: string;
}

interface SubShapeItem {
  id: string;
  label: string;
  indices: number[];
  /** Used for segments_line explicit [startPoint, endPoint] */
  pointPair?: [number, number];
  /** Used for grid squares/rectangles bounding box */
  rectBox?: { r1: number; c1: number; r2: number; c2: number };
}

const POINT_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const HIGHLIGHT_STYLES = [
  { fill: 'oklch(0.79 0.138 84 / 0.42)', stroke: 'var(--color-honey-strong)' },
  { fill: 'oklch(0.60 0.125 162 / 0.36)', stroke: 'var(--color-mint-strong)' },
  { fill: 'oklch(0.69 0.145 38 / 0.38)', stroke: 'var(--color-peach-strong)' },
  { fill: 'oklch(0.65 0.12 242 / 0.38)', stroke: 'var(--color-sky-strong)' },
  { fill: 'oklch(0.61 0.14 345 / 0.36)', stroke: 'var(--color-berry-strong)' },
];

const SHAPE_VI_NAMES: Record<GeometryTargetShape, string> = {
  square: 'Hình vuông',
  circle: 'Hình tròn',
  triangle: 'Hình tam giác',
  rectangle: 'Hình chữ nhật',
  cube: 'Khối lập phương',
  cuboid: 'Khối hộp chữ nhật',
};

function computeSubShapes(payload: GeometryCountVisualPayload): SubShapeItem[] {
  const { variant, highlightSubShapes } = payload;

  if (variant === 'triangles_rays') {
    const n = Math.max(1, Math.min(6, payload.countParam ?? 3));
    if (highlightSubShapes && highlightSubShapes.length > 0) {
      return highlightSubShapes.map((item, idx) => ({
        id: `tri-${idx}`,
        label: item.label,
        indices: item.indices,
      }));
    }
    const result: SubShapeItem[] = [];
    for (let size = 1; size <= n; size++) {
      for (let start = 0; start <= n - size; start++) {
        const indices = Array.from({ length: size }, (_, k) => start + k);
        const piecesLabel = indices.map((i) => i + 1).join(' + ');
        result.push({
          id: `tri-${start}-${size}`,
          label:
            size === 1
              ? `Tam giác đơn (${piecesLabel})`
              : `Tam giác ghép (${piecesLabel})`,
          indices,
        });
      }
    }
    return result;
  }

  if (variant === 'segments_line') {
    const k = Math.max(2, Math.min(7, payload.countParam ?? 4));
    if (highlightSubShapes && highlightSubShapes.length > 0) {
      const maxIndex = Math.max(
        0,
        ...highlightSubShapes.flatMap((item) => item.indices),
      );
      const isPointPairMode =
        highlightSubShapes.every((item) => item.indices.length === 2) &&
        maxIndex >= k - 1;

      return highlightSubShapes.map((item, idx) => {
        if (isPointPairMode) {
          const a = Math.min(item.indices[0], item.indices[1]);
          const b = Math.max(item.indices[0], item.indices[1]);
          return {
            id: `seg-${idx}`,
            label: item.label,
            indices: item.indices,
            pointPair: [a, b],
          };
        }
        const a = Math.min(...item.indices);
        const b = Math.max(...item.indices) + 1;
        return {
          id: `seg-${idx}`,
          label: item.label,
          indices: item.indices,
          pointPair: [a, b],
        };
      });
    }

    const result: SubShapeItem[] = [];
    for (let len = 1; len <= k - 1; len++) {
      for (let start = 0; start <= k - 1 - len; start++) {
        const end = start + len;
        const indices = Array.from({ length: len }, (_, t) => start + t);
        const name = `${POINT_LETTERS[start] ?? start + 1}${POINT_LETTERS[end] ?? end + 1}`;
        result.push({
          id: `seg-${start}-${end}`,
          label:
            len === 1
              ? `Đoạn thẳng ngắn ${name}`
              : `Đoạn thẳng ghép ${name}`,
          indices,
          pointPair: [start, end],
        });
      }
    }
    return result;
  }

  if (variant === 'grid_squares' || variant === 'grid_rectangles') {
    const rows = Math.max(1, Math.min(5, payload.rows ?? 2));
    const cols = Math.max(1, Math.min(5, payload.cols ?? 2));

    if (highlightSubShapes && highlightSubShapes.length > 0) {
      return highlightSubShapes.map((item, idx) => {
        const coords = item.indices.map((cellIdx) => ({
          r: Math.floor(cellIdx / cols),
          c: cellIdx % cols,
        }));
        const r1 = Math.min(...coords.map((p) => p.r));
        const r2 = Math.max(...coords.map((p) => p.r));
        const c1 = Math.min(...coords.map((p) => p.c));
        const c2 = Math.max(...coords.map((p) => p.c));
        return {
          id: `grid-${idx}`,
          label: item.label,
          indices: item.indices,
          rectBox: { r1, c1, r2, c2 },
        };
      });
    }

    const result: SubShapeItem[] = [];
    if (variant === 'grid_squares') {
      const maxSize = Math.min(rows, cols);
      for (let size = 1; size <= maxSize; size++) {
        for (let r = 0; r <= rows - size; r++) {
          for (let c = 0; c <= cols - size; c++) {
            const indices: number[] = [];
            for (let dr = 0; dr < size; dr++) {
              for (let dc = 0; dc < size; dc++) {
                indices.push((r + dr) * cols + (c + dc));
              }
            }
            result.push({
              id: `sq-${size}-${r}-${c}`,
              label:
                size === 1
                  ? `Hình vuông nhỏ (ô ${r * cols + c + 1})`
                  : `Hình vuông ghép ${size}×${size}`,
              indices,
              rectBox: { r1: r, c1: c, r2: r + size - 1, c2: c + size - 1 },
            });
          }
        }
      }
    } else {
      // grid_rectangles: all axis-aligned sub-rectangles ordered by cell count
      const temp: Array<SubShapeItem & { area: number }> = [];
      for (let h = 1; h <= rows; h++) {
        for (let w = 1; w <= cols; w++) {
          for (let r = 0; r <= rows - h; r++) {
            for (let c = 0; c <= cols - w; c++) {
              const indices: number[] = [];
              for (let dr = 0; dr < h; dr++) {
                for (let dc = 0; dc < w; dc++) {
                  indices.push((r + dr) * cols + (c + dc));
                }
              }
              temp.push({
                id: `rect-${h}x${w}-${r}-${c}`,
                label:
                  h * w === 1
                    ? `Hình đơn (ô ${r * cols + c + 1})`
                    : `Hình ghép ${h}×${w} (${indices.map((i) => i + 1).join('+')})`,
                indices,
                rectBox: { r1: r, c1: c, r2: r + h - 1, c2: c + w - 1 },
                area: h * w,
              });
            }
          }
        }
      }
      temp.sort((a, b) => a.area - b.area);
      return temp.map(({ area: _area, ...rest }) => rest);
    }

    return result;
  }

  return [];
}

export const GeometryCountingVisual: React.FC<GeometryCountingVisualProps> = ({
  payload,
  interactive = false,
  explainMode = false,
  showAnswer = false,
  compact = false,
  className = '',
}) => {
  const isCountable =
    payload.variant === 'triangles_rays' ||
    payload.variant === 'segments_line' ||
    payload.variant === 'grid_squares' ||
    payload.variant === 'grid_rectangles';

  const allowStepper = isCountable && (interactive || explainMode || showAnswer);
  const subShapes = useMemo(() => computeSubShapes(payload), [payload]);
  const payloadKey = JSON.stringify(payload);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [showAllOverview, setShowAllOverview] = useState<boolean>(false);

  useEffect(() => {
    setActiveIndex(0);
    setShowAllOverview(false);
  }, [payloadKey]);

  const currentShape =
    allowStepper && subShapes.length > 0
      ? subShapes[Math.min(activeIndex, subShapes.length - 1)]
      : null;

  const activeStyle = HIGHLIGHT_STYLES[activeIndex % HIGHLIGHT_STYLES.length];

  const handlePrev = () => {
    if (subShapes.length === 0) return;
    setShowAllOverview(false);
    setActiveIndex((prev) => (prev - 1 + subShapes.length) % subShapes.length);
  };

  const handleNext = () => {
    if (subShapes.length === 0) return;
    setShowAllOverview(false);
    setActiveIndex((prev) => (prev + 1) % subShapes.length);
  };

  const renderTrianglesRays = () => {
    const n = Math.max(1, Math.min(6, payload.countParam ?? 3));
    const width = 440;
    const height = 248;
    const apexX = width / 2;
    const apexY = 30;
    const baseY = 204;
    const baseLeft = 48;
    const baseRight = width - 48;
    const stepX = (baseRight - baseLeft) / n;

    const basePtX = (i: number) => baseLeft + i * stepX;

    const renderHighlightPolygon = (shape: SubShapeItem, styleIdx: number, isAll: boolean) => {
      if (shape.indices.length === 0) return null;
      const startIdx = Math.min(...shape.indices);
      const endIdx = Math.max(...shape.indices) + 1;
      const style = HIGHLIGHT_STYLES[styleIdx % HIGHLIGHT_STYLES.length];
      return (
        <polygon
          key={shape.id}
          points={`${apexX},${apexY} ${basePtX(startIdx)},${baseY} ${basePtX(endIdx)},${baseY}`}
          fill={style.fill}
          stroke={style.stroke}
          strokeWidth={isAll ? 2.5 : 4.2}
          strokeLinejoin="round"
          opacity={isAll ? 0.45 : 1}
        />
      );
    };

    const ariaLabel = `Hình tam giác lớn được chia thành ${n} phần bằng các đoạn thẳng từ đỉnh xuống đáy${
      allowStepper ? `, có tất cả ${subShapes.length} hình tam giác` : ''
    }.`;

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-w-[440px]"
        role="img"
        aria-label={ariaLabel}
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

        {/* Base triangle fill */}
        <polygon
          points={`${apexX},${apexY} ${baseLeft},${baseY} ${baseRight},${baseY}`}
          fill="var(--color-sky-soft)"
          opacity={0.45}
        />

        {/* Highlight overlay */}
        {allowStepper && showAllOverview
          ? subShapes.map((s, idx) => renderHighlightPolygon(s, idx, true))
          : currentShape && renderHighlightPolygon(currentShape, activeIndex, false)}

        {/* Base rays & outer edges */}
        {Array.from({ length: n + 1 }).map((_, idx) => (
          <line
            key={idx}
            x1={apexX}
            y1={apexY}
            x2={basePtX(idx)}
            y2={baseY}
            stroke="var(--color-ink)"
            strokeWidth={idx === 0 || idx === n ? 3 : 2.3}
            strokeLinecap="round"
          />
        ))}
        <line
          x1={baseLeft}
          y1={baseY}
          x2={baseRight}
          y2={baseY}
          stroke="var(--color-ink)"
          strokeWidth={3}
          strokeLinecap="round"
        />

        {/* Subtle piece numbers 1..n along base */}
        {Array.from({ length: n }).map((_, idx) => {
          const midX = (basePtX(idx) + basePtX(idx + 1)) / 2;
          const isInCurrent = currentShape?.indices.includes(idx) && !showAllOverview;
          return (
            <g key={idx} transform={`translate(${midX}, ${baseY + 20})`}>
              <circle
                cx={0}
                cy={0}
                r={11}
                fill={isInCurrent ? activeStyle.stroke : 'var(--color-surface)'}
                stroke="var(--color-line-strong)"
                strokeWidth={1.4}
              />
              <text
                x={0}
                y={4.5}
                textAnchor="middle"
                fill={isInCurrent ? 'var(--color-on-accent)' : 'var(--color-ink-muted)'}
                fontSize={12}
                fontWeight={800}
                style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
              >
                {idx + 1}
              </text>
            </g>
          );
        })}

        {/* Apex dot */}
        <circle cx={apexX} cy={apexY} r={4.5} fill="var(--color-ink)" />
      </svg>
    );
  };

  const renderSegmentsLine = () => {
    const k = Math.max(2, Math.min(7, payload.countParam ?? 4));
    const width = 520;
    const height = allowStepper ? 196 : 132;
    const lineY = allowStepper ? 132 : 76;
    const leftX = 54;
    const rightX = width - 54;
    const stepX = (rightX - leftX) / (k - 1);
    const ptX = (i: number) => leftX + i * stepX;

    const ariaLabel = `Đoạn thẳng có ${k} điểm ${POINT_LETTERS.slice(0, k).join(', ')} nằm thẳng hàng${
      allowStepper ? `, tạo thành ${subShapes.length} đoạn thẳng` : ''
    }.`;

    const drawSegmentArc = (shape: SubShapeItem, idx: number, isAll: boolean) => {
      if (!shape.pointPair) return null;
      const [a, b] = shape.pointPair;
      const x1 = ptX(a);
      const x2 = ptX(b);
      const len = b - a;
      const arcH = isAll ? 22 + len * 18 + (a % 2) * 8 : 34 + len * 14;
      const style = HIGHLIGHT_STYLES[idx % HIGHLIGHT_STYLES.length];
      const midX = (x1 + x2) / 2;

      return (
        <g key={shape.id}>
          {!isAll && (
            <line
              x1={x1}
              y1={lineY}
              x2={x2}
              y2={lineY}
              stroke={style.stroke}
              strokeWidth={8}
              strokeLinecap="round"
              opacity={0.45}
            />
          )}
          <path
            d={`M ${x1} ${lineY - 8} Q ${midX} ${lineY - arcH * 1.4} ${x2} ${lineY - 8}`}
            fill="none"
            stroke={style.stroke}
            strokeWidth={isAll ? 2.4 : 3.6}
            strokeLinecap="round"
          />
          {!isAll && (
            <g transform={`translate(${midX}, ${lineY - arcH * 0.72 - 12})`}>
              <rect
                x={-34}
                y={-12}
                width={68}
                height={24}
                rx={12}
                fill="var(--color-surface-elevated)"
                stroke={style.stroke}
                strokeWidth={2}
              />
              <text
                x={0}
                y={4.5}
                textAnchor="middle"
                fill={style.stroke}
                fontSize={13}
                fontWeight={800}
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {`${POINT_LETTERS[a] ?? a + 1}${POINT_LETTERS[b] ?? b + 1}`}
              </text>
            </g>
          )}
        </g>
      );
    };

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-w-[540px]"
        role="img"
        aria-label={ariaLabel}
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

        {/* Highlight arcs */}
        {allowStepper && showAllOverview
          ? subShapes.map((s, idx) => drawSegmentArc(s, idx, true))
          : currentShape && drawSegmentArc(currentShape, activeIndex, false)}

        {/* Main horizontal line */}
        <line
          x1={leftX - 18}
          y1={lineY}
          x2={rightX + 18}
          y2={lineY}
          stroke="var(--color-ink)"
          strokeWidth={3.2}
          strokeLinecap="round"
        />

        {/* Labeled points */}
        {Array.from({ length: k }).map((_, idx) => {
          const x = ptX(idx);
          const isEndpoint =
            !showAllOverview &&
            currentShape?.pointPair &&
            (currentShape.pointPair[0] === idx || currentShape.pointPair[1] === idx);

          return (
            <g key={idx}>
              <circle
                cx={x}
                cy={lineY}
                r={isEndpoint ? 8 : 6}
                fill={isEndpoint ? activeStyle.stroke : 'var(--color-sky)'}
                stroke="var(--color-ink)"
                strokeWidth={2.2}
              />
              <text
                x={x}
                y={lineY + 30}
                textAnchor="middle"
                fill={isEndpoint ? activeStyle.stroke : 'var(--color-ink)'}
                fontSize={16}
                fontWeight={800}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {POINT_LETTERS[idx] ?? idx + 1}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  const renderGridShapes = () => {
    const rows = Math.max(1, Math.min(5, payload.rows ?? 2));
    const cols = Math.max(1, Math.min(5, payload.cols ?? 2));
    const isRectGrid = payload.variant === 'grid_rectangles';
    const cellW = isRectGrid && rows === 1 ? 84 : 74;
    const cellH = 74;
    const pad = 28;
    const gridW = cols * cellW;
    const gridH = rows * cellH;
    const width = Math.max(240, gridW + pad * 2);
    const height = Math.max(140, gridH + pad * 2);
    const offsetX = (width - gridW) / 2;
    const offsetY = (height - gridH) / 2;

    const ariaLabel = `Lưới ô kích thước ${rows} hàng nhân ${cols} cột để đếm ${
      payload.variant === 'grid_squares' ? 'hình vuông' : 'hình chữ nhật'
    }${allowStepper ? `, có tất cả ${subShapes.length} hình` : ''}.`;

    const drawBox = (shape: SubShapeItem, idx: number, isAll: boolean) => {
      if (!shape.rectBox) return null;
      const { r1, c1, r2, c2 } = shape.rectBox;
      const style = HIGHLIGHT_STYLES[idx % HIGHLIGHT_STYLES.length];
      const inset = isAll ? 3 + (idx % 4) * 2 : 3;
      const bx = offsetX + c1 * cellW + inset;
      const by = offsetY + r1 * cellH + inset;
      const bw = (c2 - c1 + 1) * cellW - inset * 2;
      const bh = (r2 - r1 + 1) * cellH - inset * 2;

      return (
        <rect
          key={shape.id}
          x={bx}
          y={by}
          width={Math.max(8, bw)}
          height={Math.max(8, bh)}
          rx={6}
          fill={isAll ? 'none' : style.fill}
          stroke={style.stroke}
          strokeWidth={isAll ? 2.4 : 4.5}
          strokeDasharray={isAll && idx >= rows * cols ? '6 4' : undefined}
        />
      );
    };

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={`w-full h-auto ${compact ? 'max-w-[280px]' : 'max-w-[360px]'}`}
        role="img"
        aria-label={ariaLabel}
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

        {/* Grid cells */}
        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((__, c) => {
            const cellNum = r * cols + c + 1;
            const cx = offsetX + c * cellW;
            const cy = offsetY + r * cellH;
            return (
              <g key={`${r}-${c}`}>
                <rect
                  x={cx}
                  y={cy}
                  width={cellW}
                  height={cellH}
                  fill="var(--color-surface)"
                  stroke="var(--color-ink)"
                  strokeWidth={2.6}
                />
                {allowStepper && (
                  <text
                    x={cx + cellW / 2}
                    y={cy + cellH / 2 + 6}
                    textAnchor="middle"
                    fill="var(--color-ink-muted)"
                    fontSize={16}
                    fontWeight={700}
                    opacity={0.7}
                    style={{
                      fontFamily: 'var(--font-num)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {cellNum}
                  </text>
                )}
              </g>
            );
          }),
        )}

        {/* Highlight current or all sub-shapes */}
        {allowStepper && showAllOverview
          ? subShapes.map((s, idx) => drawBox(s, idx, true))
          : currentShape && drawBox(currentShape, activeIndex, false)}
      </svg>
    );
  };

  const renderShapeIdentify = () => {
    const shape: GeometryTargetShape = payload.targetShape ?? 'square';
    const w = 240;
    const h = 190;
    const cx = w / 2;
    const cy = h / 2;

    const renderBody = () => {
      switch (shape) {
        case 'square':
          return (
            <g>
              <rect
                x={cx - 56}
                y={cy - 56}
                width={112}
                height={112}
                fill="var(--color-sky-soft)"
                stroke="var(--color-ink)"
                strokeWidth={3.2}
                strokeLinejoin="round"
              />
              {/* Equal side tick marks */}
              <line x1={cx} y1={cy - 62} x2={cx} y2={cy - 50} stroke="var(--color-sky-strong)" strokeWidth={2.4} />
              <line x1={cx} y1={cy + 50} x2={cx} y2={cy + 62} stroke="var(--color-sky-strong)" strokeWidth={2.4} />
              <line x1={cx - 62} y1={cy} x2={cx - 50} y2={cy} stroke="var(--color-sky-strong)" strokeWidth={2.4} />
              <line x1={cx + 50} y1={cy} x2={cx + 62} y2={cy} stroke="var(--color-sky-strong)" strokeWidth={2.4} />
            </g>
          );

        case 'rectangle':
          return (
            <rect
              x={cx - 78}
              y={cy - 44}
              width={156}
              height={88}
              fill="var(--color-mint-soft)"
              stroke="var(--color-ink)"
              strokeWidth={3.2}
              strokeLinejoin="round"
            />
          );

        case 'circle':
          return (
            <circle
              cx={cx}
              cy={cy}
              r={60}
              fill="var(--color-peach-soft)"
              stroke="var(--color-ink)"
              strokeWidth={3.2}
            />
          );

        case 'triangle':
          return (
            <polygon
              points={`${cx},${cy - 58} ${cx - 68},${cy + 54} ${cx + 68},${cy + 54}`}
              fill="var(--color-honey-soft)"
              stroke="var(--color-ink)"
              strokeWidth={3.2}
              strokeLinejoin="round"
            />
          );

        case 'cube': {
          const u = 52;
          const v = 26;
          const d = 56;
          const topY = cy - 26;
          return (
            <g>
              <polygon
                points={`${cx},${topY - v} ${cx + u},${topY} ${cx},${topY + v} ${cx - u},${topY}`}
                fill="oklch(0.92 0.05 242)"
                stroke="var(--color-ink)"
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
              <polygon
                points={`${cx - u},${topY} ${cx},${topY + v} ${cx},${topY + v + d} ${cx - u},${topY + d}`}
                fill="oklch(0.79 0.095 242)"
                stroke="var(--color-ink)"
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
              <polygon
                points={`${cx},${topY + v} ${cx + u},${topY} ${cx + u},${topY + d} ${cx},${topY + v + d}`}
                fill="oklch(0.66 0.115 244)"
                stroke="var(--color-ink)"
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
            </g>
          );
        }

        case 'cuboid': {
          // Wide rectangular prism (length clearly greater than width & height)
          const lx = 66;
          const ly = 24;
          const rx = 38;
          const ry = 20;
          const d = 44;
          const topX = cx - 10;
          const topY = cy - 42;
          // Top face vertices: back(topX, topY), right(topX+lx, topY+ly), front(topX+lx-rx, topY+ly+ry), left(topX-rx, topY+ry)
          const pBack = [topX, topY];
          const pRight = [topX + lx, topY + ly];
          const pFront = [topX + lx - rx, topY + ly + ry];
          const pLeft = [topX - rx, topY + ry];

          return (
            <g>
              <polygon
                points={`${pBack[0]},${pBack[1]} ${pRight[0]},${pRight[1]} ${pFront[0]},${pFront[1]} ${pLeft[0]},${pLeft[1]}`}
                fill="oklch(0.94 0.065 86)"
                stroke="var(--color-ink)"
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
              <polygon
                points={`${pLeft[0]},${pLeft[1]} ${pFront[0]},${pFront[1]} ${pFront[0]},${pFront[1] + d} ${pLeft[0]},${pLeft[1] + d}`}
                fill="oklch(0.83 0.115 84)"
                stroke="var(--color-ink)"
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
              <polygon
                points={`${pFront[0]},${pFront[1]} ${pRight[0]},${pRight[1]} ${pRight[0]},${pRight[1] + d} ${pFront[0]},${pFront[1] + d}`}
                fill="oklch(0.71 0.125 78)"
                stroke="var(--color-ink)"
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
            </g>
          );
        }
      }
    };

    return (
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className={`w-full h-auto ${compact ? 'max-w-[200px]' : 'max-w-[250px]'}`}
        role="img"
        aria-label={showAnswer || explainMode ? `Hình học: ${SHAPE_VI_NAMES[shape]}` : 'Hình học cần nhận biết'}
      >
        <rect
          x={6}
          y={6}
          width={w - 12}
          height={h - 12}
          rx={18}
          fill="var(--color-surface-elevated)"
          stroke="var(--color-line)"
          strokeWidth={1.8}
        />
        {renderBody()}
      </svg>
    );
  };

  const renderPositionGrid = () => {
    const items = payload.gridItems ?? [];
    const maxRow = items.reduce((m, it) => Math.max(m, it.row), 0);
    const maxCol = items.reduce((m, it) => Math.max(m, it.col), 0);
    const rows = Math.max(payload.rows ?? 1, maxRow + 1);
    const cols = Math.max(payload.cols ?? 1, maxCol + 1);

    const cellW = 104;
    const cellH = 88;
    const gap = 10;
    const pad = 18;
    const width = pad * 2 + cols * cellW + (cols - 1) * gap;
    const height = pad * 2 + rows * cellH + (rows - 1) * gap;

    const itemMap = new Map<string, (typeof items)[number]>();
    items.forEach((it) => itemMap.set(`${it.row}-${it.col}`, it));

    const ariaDesc = items
      .map(
        (it) =>
          `${it.label} (${ICON_VI_NAMES[it.icon]}) ở hàng ${it.row + 1} cột ${it.col + 1}`,
      )
      .join('; ');

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-w-[460px]"
        role="img"
        aria-label={`Bảng vị trí gồm ${rows} hàng, ${cols} cột: ${ariaDesc}`}
      >
        {/* Wooden shelf background */}
        <rect
          x={4}
          y={4}
          width={width - 8}
          height={height - 8}
          rx={18}
          fill="var(--color-honey-soft)"
          stroke="var(--color-line-strong)"
          strokeWidth={2}
        />

        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((__, c) => {
            const x = pad + c * (cellW + gap);
            const y = pad + r * (cellH + gap);
            const cellItem = itemMap.get(`${r}-${c}`);

            return (
              <g key={`${r}-${c}`}>
                <rect
                  x={x}
                  y={y}
                  width={cellW}
                  height={cellH}
                  rx={12}
                  fill="var(--color-surface-elevated)"
                  stroke="var(--color-line-strong)"
                  strokeWidth={1.8}
                />
                {cellItem && (
                  <>
                    <VectorIcon
                      name={cellItem.icon}
                      x={x + cellW / 2}
                      y={y + 34}
                      scale={1.08}
                    />
                    <text
                      x={x + cellW / 2}
                      y={y + cellH - 12}
                      textAnchor="middle"
                      fill="var(--color-ink)"
                      fontSize={13}
                      fontWeight={700}
                      style={{ fontFamily: 'var(--font-body)' }}
                    >
                      {cellItem.label}
                    </text>
                  </>
                )}
              </g>
            );
          }),
        )}
      </svg>
    );
  };

  const renderSvg = () => {
    switch (payload.variant) {
      case 'triangles_rays':
        return renderTrianglesRays();
      case 'segments_line':
        return renderSegmentsLine();
      case 'grid_squares':
      case 'grid_rectangles':
        return renderGridShapes();
      case 'shape_identify':
        return renderShapeIdentify();
      case 'position_grid':
        return renderPositionGrid();
    }
  };

  return (
    <div className={`w-full flex flex-col items-center gap-3 ${className}`}>
      {renderSvg()}

      {/* Interactive sub-shape highlighter & stepper */}
      {allowStepper && subShapes.length > 0 && (
        <div className="no-print w-full max-w-[520px] flex flex-col items-center gap-2.5">
          {/* Active sub-shape caption */}
          <div
            className="inline-flex items-center gap-2 rounded-pill bg-honey-soft border-2 border-honey-strong px-4 py-1 text-xs sm:text-sm font-bold text-honey-strong"
            aria-live="polite"
          >
            {showAllOverview ? (
              <span className="font-num">
                Tổng cộng có tất cả {subShapes.length} hình hợp lệ
              </span>
            ) : (
              <>
                <span className="font-num">
                  Hình {activeIndex + 1}/{subShapes.length}:
                </span>
                <span>{currentShape?.label}</span>
              </>
            )}
          </div>

          {/* Stepper buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              className="transition-tactile rounded-pill border-2 border-line-strong bg-surface-elevated px-3.5 py-1.5 text-xs sm:text-sm font-bold text-ink hover:bg-surface active:translate-y-0.5"
            >
              Trước
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="transition-tactile rounded-pill border-2 border-ink bg-mint px-4 py-1.5 text-xs sm:text-sm font-bold text-on-accent shadow-sm hover:opacity-95 active:translate-y-0.5 font-num"
            >
              {`Xem tiếp hình kế tiếp (${activeIndex + 1}/${subShapes.length})`}
            </button>

            <button
              type="button"
              onClick={() => setShowAllOverview((prev) => !prev)}
              aria-pressed={showAllOverview}
              className={`transition-tactile rounded-pill border-2 px-3.5 py-1.5 text-xs sm:text-sm font-bold active:translate-y-0.5 ${
                showAllOverview
                  ? 'border-ink bg-sky text-on-accent'
                  : 'border-line-strong bg-surface-elevated text-ink hover:bg-surface'
              }`}
            >
              Hiện tất cả
            </button>
          </div>

          {/* Interactive chips list when "Hiện tất cả" is active */}
          {showAllOverview && (
            <div className="flex flex-wrap justify-center gap-1.5 pt-1">
              {subShapes.map((shape, idx) => (
                <button
                  key={shape.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setShowAllOverview(false);
                  }}
                  className="transition-tactile rounded-pill border border-line-strong bg-surface-elevated px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink hover:bg-honey-soft"
                >
                  <span className="font-num font-bold">{idx + 1}.</span> {shape.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
