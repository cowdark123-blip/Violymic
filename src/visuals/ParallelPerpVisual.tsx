import React from 'react';
import type { ParallelPerpVisualPayload } from '../types';

interface ParallelPerpVisualProps {
  payload: ParallelPerpVisualPayload;
  interactive?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  compact?: boolean;
  printMode?: boolean;
  className?: string;
}

interface Pt {
  x: number;
  y: number;
}

function normalize(dx: number, dy: number): Pt {
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
}

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}

function lineIntersection(a1: Pt, a2: Pt, b1: Pt, b2: Pt): Pt | null {
  const d1x = a2.x - a1.x;
  const d1y = a2.y - a1.y;
  const d2x = b2.x - b1.x;
  const d2y = b2.y - b1.y;
  const denom = d1x * d2y - d1y * d2x;
  if (Math.abs(denom) < 1e-6) return null;
  const t = ((b1.x - a1.x) * d2y - (b1.y - a1.y) * d2x) / denom;
  return { x: a1.x + t * d1x, y: a1.y + t * d1y };
}

const PARALLEL_COLORS = [
  'var(--color-mint-strong)',
  'var(--color-sky-strong)',
  'var(--color-berry-strong)',
];

export const ParallelPerpVisual: React.FC<ParallelPerpVisualProps> = ({
  payload,
  explainMode = false,
  showAnswer = false,
  compact = false,
  className = '',
}) => {
  const { vertices, edges, parallelPairs = [], perpPairs = [], caption } = payload;
  const showExplain = explainMode || showAnswer;

  if (!vertices || vertices.length === 0) return null;

  const hasLegend = showExplain && (parallelPairs.length > 0 || perpPairs.length > 0);
  const svgW = 560;
  const svgH = (compact ? 250 : 284) + (hasLegend ? 32 : 0);
  const padX = 76;
  const padTop = 48;
  const padBottom = hasLegend ? 72 : 48;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const v of vertices) {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const availW = svgW - padX * 2;
  const availH = svgH - padTop - padBottom;

  // Strictly uniform scaling preserves exact 90° right angles & exact parallel slopes
  const scale = Math.min(availW / spanX, availH / spanY);
  const drawnW = spanX * scale;
  const drawnH = spanY * scale;
  const offsetX = padX + (availW - drawnW) / 2;
  const offsetY = padTop + (availH - drawnH) / 2;

  const posMap = new Map<string, Pt>();
  for (const v of vertices) {
    posMap.set(v.id, {
      x: offsetX + (v.x - minX) * scale,
      y: offsetY + (v.y - minY) * scale,
    });
  }

  // Centroid for fallback label push direction
  let centX = 0;
  let centY = 0;
  for (const pt of posMap.values()) {
    centX += pt.x;
    centY += pt.y;
  }
  centX /= posMap.size;
  centY /= posMap.size;

  // Build adjacency for outward vertex label placement
  const adj = new Map<string, string[]>();
  for (const v of vertices) adj.set(v.id, []);
  for (const [u, w] of edges) {
    adj.get(u)?.push(w);
    adj.get(w)?.push(u);
  }

  const getVertexLabelPos = (id: string): Pt => {
    const p = posMap.get(id)!;
    const neighbors = adj.get(id) ?? [];
    let sumX = 0;
    let sumY = 0;
    for (const nb of neighbors) {
      const np = posMap.get(nb);
      if (!np) continue;
      const u = normalize(np.x - p.x, np.y - p.y);
      sumX += u.x;
      sumY += u.y;
    }

    let dir: Pt;
    if (Math.hypot(sumX, sumY) > 0.25) {
      dir = normalize(-sumX, -sumY);
    } else if (Math.hypot(p.x - centX, p.y - centY) > 2) {
      dir = normalize(p.x - centX, p.y - centY);
    } else {
      dir = { x: 0, y: -1 };
    }

    return {
      x: p.x + dir.x * 21,
      y: p.y + dir.y * 21,
    };
  };

  // Lookup maps for explain-mode styling
  const parallelEdgeColor = new Map<string, string>();
  const perpEdgeSet = new Set<string>();

  if (showExplain) {
    parallelPairs.forEach((pair, pIdx) => {
      const col = PARALLEL_COLORS[pIdx % PARALLEL_COLORS.length];
      parallelEdgeColor.set(edgeKey(pair[0][0], pair[0][1]), col);
      parallelEdgeColor.set(edgeKey(pair[1][0], pair[1][1]), col);
    });
    perpPairs.forEach((pair) => {
      perpEdgeSet.add(edgeKey(pair[0][0], pair[0][1]));
      perpEdgeSet.add(edgeKey(pair[1][0], pair[1][1]));
    });
  }

  // Render directional chevron arrows centered on a segment
  const renderChevrons = (p1: Pt, p2: Pt, dir: Pt, count: number, color: string) => {
    const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    const perp = { x: -dir.y, y: dir.x };
    const offsets = count === 1 ? [0] : [-5, 5];

    return offsets.map((off, idx) => {
      const tip = { x: mid.x + dir.x * (off + 4), y: mid.y + dir.y * (off + 4) };
      const back = { x: mid.x + dir.x * (off - 5), y: mid.y + dir.y * (off - 5) };
      const wing1 = { x: back.x + perp.x * 6, y: back.y + perp.y * 6 };
      const wing2 = { x: back.x - perp.x * 6, y: back.y - perp.y * 6 };

      return (
        <polyline
          key={idx}
          points={`${wing1.x.toFixed(1)},${wing1.y.toFixed(1)} ${tip.x.toFixed(1)},${tip.y.toFixed(1)} ${wing2.x.toFixed(1)},${wing2.y.toFixed(1)}`}
          fill="none"
          stroke={color}
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  };

  // Render crisp right-angle square for a perpendicular pair
  const renderPerpMarker = (pair: [[string, string], [string, string]], keyIdx: number) => {
    const [e1, e2] = pair;
    const a1 = posMap.get(e1[0]);
    const a2 = posMap.get(e1[1]);
    const b1 = posMap.get(e2[0]);
    const b2 = posMap.get(e2[1]);
    if (!a1 || !a2 || !b1 || !b2) return null;

    let corner: Pt | null = null;
    let u1: Pt | null = null;
    let u2: Pt | null = null;

    // Check shared vertex
    if (e1[0] === e2[0]) {
      corner = a1;
      u1 = normalize(a2.x - a1.x, a2.y - a1.y);
      u2 = normalize(b2.x - b1.x, b2.y - b1.y);
    } else if (e1[0] === e2[1]) {
      corner = a1;
      u1 = normalize(a2.x - a1.x, a2.y - a1.y);
      u2 = normalize(b1.x - b2.x, b1.y - b2.y);
    } else if (e1[1] === e2[0]) {
      corner = a2;
      u1 = normalize(a1.x - a2.x, a1.y - a2.y);
      u2 = normalize(b2.x - b1.x, b2.y - b1.y);
    } else if (e1[1] === e2[1]) {
      corner = a2;
      u1 = normalize(a1.x - a2.x, a1.y - a2.y);
      u2 = normalize(b1.x - b2.x, b1.y - b2.y);
    } else {
      // Crossing perpendicular segments
      corner = lineIntersection(a1, a2, b1, b2);
      if (corner) {
        u1 = normalize(a2.x - a1.x, a2.y - a1.y);
        u2 = normalize(b2.x - b1.x, b2.y - b1.y);
      }
    }

    if (!corner || !u1 || !u2) return null;

    const sq = 14;
    const q1 = { x: corner.x + u1.x * sq, y: corner.y + u1.y * sq };
    const q2 = { x: corner.x + u2.x * sq, y: corner.y + u2.y * sq };
    const q3 = { x: corner.x + (u1.x + u2.x) * sq, y: corner.y + (u1.y + u2.y) * sq };

    return (
      <g key={keyIdx}>
        <polygon
          points={`${corner.x.toFixed(1)},${corner.y.toFixed(1)} ${q1.x.toFixed(1)},${q1.y.toFixed(1)} ${q3.x.toFixed(1)},${q3.y.toFixed(1)} ${q2.x.toFixed(1)},${q2.y.toFixed(1)}`}
          fill="var(--color-danger-soft)"
          fillOpacity={0.85}
        />
        <polyline
          points={`${q1.x.toFixed(1)},${q1.y.toFixed(1)} ${q3.x.toFixed(1)},${q3.y.toFixed(1)} ${q2.x.toFixed(1)},${q2.y.toFixed(1)}`}
          fill="none"
          stroke="var(--color-danger)"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      </g>
    );
  };

  // Optional subtle closed-polygon fill if vertices form a simple cycle (3+ edges)
  const vertexNames = vertices.map((v) => v.id).join(', ');
  const legendSegments: string[] = [];
  if (parallelPairs.length > 0) {
    legendSegments.push(
      `Song song: ${parallelPairs.map((p) => `${p[0][0]}${p[0][1]} // ${p[1][0]}${p[1][1]}`).join(', ')}`,
    );
  }
  if (perpPairs.length > 0) {
    legendSegments.push(
      `Vuông góc: ${perpPairs.map((p) => `${p[0][0]}${p[0][1]} ⊥ ${p[1][0]}${p[1][1]}`).join(', ')}`,
    );
  }

  const ariaLabel = `Hình học gồm các đỉnh ${vertexNames} và ${edges.length} đoạn thẳng.${
    showExplain && legendSegments.length > 0 ? ` ${legendSegments.join('. ')}.` : ''
  }`;

  return (
    <div className={`w-full flex flex-col items-center ${className}`}>
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto max-w-[560px]"
        role="img"
        aria-label={ariaLabel}
      >
        {/* Outer card frame */}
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

        {/* Right-angle square markers in explain mode (drawn under strokes for crisp corners) */}
        {showExplain && perpPairs.map((pair, idx) => renderPerpMarker(pair, idx))}

        {/* Edges */}
        {edges.map(([u, w], idx) => {
          const p1 = posMap.get(u);
          const p2 = posMap.get(w);
          if (!p1 || !p2) return null;
          const k = edgeKey(u, w);
          const parallelCol = parallelEdgeColor.get(k);
          const isPerp = perpEdgeSet.has(k);

          const strokeColor = showExplain
            ? parallelCol ?? (isPerp ? 'var(--color-peach-strong)' : 'var(--color-ink-muted)')
            : 'var(--color-ink)';
          const strokeWidth = showExplain && (parallelCol || isPerp) ? 3.4 : 2.5;

          return (
            <line
              key={idx}
              x1={p1.x.toFixed(1)}
              y1={p1.y.toFixed(1)}
              x2={p2.x.toFixed(1)}
              y2={p2.y.toFixed(1)}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          );
        })}

        {/* Parallel directional chevron arrows aligned in the same direction */}
        {showExplain &&
          parallelPairs.map((pair, pIdx) => {
            const p1a = posMap.get(pair[0][0]);
            const p1b = posMap.get(pair[0][1]);
            const p2a = posMap.get(pair[1][0]);
            const p2b = posMap.get(pair[1][1]);
            if (!p1a || !p1b || !p2a || !p2b) return null;

            const u1 = normalize(p1b.x - p1a.x, p1b.y - p1a.y);
            let u2 = normalize(p2b.x - p2a.x, p2b.y - p2a.y);
            // Align arrow direction so both parallel edges point the same way
            if (u1.x * u2.x + u1.y * u2.y < 0) {
              u2 = { x: -u2.x, y: -u2.y };
            }
            const col = PARALLEL_COLORS[pIdx % PARALLEL_COLORS.length];
            const arrowCount = pIdx % 2 === 0 ? 1 : 2;

            return (
              <g key={pIdx}>
                {renderChevrons(p1a, p1b, u1, arrowCount, col)}
                {renderChevrons(p2a, p2b, u2, arrowCount, col)}
              </g>
            );
          })}

        {/* Bold vertex dots & non-overlapping labels */}
        {vertices.map((v) => {
          const pt = posMap.get(v.id)!;
          const lbl = getVertexLabelPos(v.id);
          return (
            <g key={v.id}>
              <circle
                cx={pt.x.toFixed(1)}
                cy={pt.y.toFixed(1)}
                r={4.8}
                fill="var(--color-ink)"
                stroke="var(--color-surface-elevated)"
                strokeWidth={1.8}
              />
              <text
                x={lbl.x.toFixed(1)}
                y={(lbl.y + 6).toFixed(1)}
                textAnchor="middle"
                fill="var(--color-surface-elevated)"
                stroke="var(--color-surface-elevated)"
                strokeWidth={4.5}
                strokeLinejoin="round"
                fontSize={16}
                fontWeight={800}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {v.id}
              </text>
              <text
                x={lbl.x.toFixed(1)}
                y={(lbl.y + 6).toFixed(1)}
                textAnchor="middle"
                fill="var(--color-ink)"
                fontSize={16}
                fontWeight={800}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {v.id}
              </text>
            </g>
          );
        })}

        {/* Explain legend pill */}
        {hasLegend && (
          <g transform={`translate(${svgW / 2}, ${svgH - 24})`}>
            {(() => {
              const text = legendSegments.join('   |   ');
              const pillW = Math.min(svgW - 40, Math.max(220, text.length * 7.2 + 28));
              return (
                <>
                  <rect
                    x={-pillW / 2}
                    y={-14}
                    width={pillW}
                    height={28}
                    rx={14}
                    fill="var(--color-surface)"
                    stroke="var(--color-line-strong)"
                    strokeWidth={1.6}
                  />
                  <text
                    x={0}
                    y={4.5}
                    textAnchor="middle"
                    fill="var(--color-ink)"
                    fontSize={12.5}
                    fontWeight={800}
                    style={{ fontFamily: 'var(--font-body)' }}
                  >
                    {text}
                  </text>
                </>
              );
            })()}
          </g>
        )}
      </svg>
      {caption && (
        <p className="mt-1 text-center text-xs font-semibold text-ink-muted">{caption}</p>
      )}
    </div>
  );
};
