import React, { useEffect, useMemo, useState } from 'react';
import type { Cubes3DVisualPayload } from '../types';

interface StackedCubes3DVisualProps {
  payload: Cubes3DVisualPayload;
  interactive?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  compact?: boolean;
  className?: string;
}

type ViewMode = 'original' | 'columns' | 'layers';

interface CubePalette {
  top: string;
  left: string;
  right: string;
  badgeBg: string;
  badgeText: string;
}

const CUBE_PALETTES: CubePalette[] = [
  {
    top: 'oklch(0.92 0.05 242)',
    left: 'oklch(0.79 0.095 242)',
    right: 'oklch(0.66 0.115 244)',
    badgeBg: 'var(--color-sky-soft)',
    badgeText: 'var(--color-sky-strong)',
  },
  {
    top: 'oklch(0.92 0.055 162)',
    left: 'oklch(0.78 0.10 162)',
    right: 'oklch(0.64 0.115 162)',
    badgeBg: 'var(--color-mint-soft)',
    badgeText: 'var(--color-mint-strong)',
  },
  {
    top: 'oklch(0.95 0.075 88)',
    left: 'oklch(0.84 0.125 84)',
    right: 'oklch(0.72 0.13 78)',
    badgeBg: 'var(--color-honey-soft)',
    badgeText: 'var(--color-honey-strong)',
  },
  {
    top: 'oklch(0.93 0.055 38)',
    left: 'oklch(0.80 0.11 38)',
    right: 'oklch(0.68 0.13 36)',
    badgeBg: 'var(--color-peach-soft)',
    badgeText: 'var(--color-peach-strong)',
  },
  {
    top: 'oklch(0.92 0.055 345)',
    left: 'oklch(0.79 0.105 345)',
    right: 'oklch(0.66 0.125 345)',
    badgeBg: 'var(--color-berry-soft)',
    badgeText: 'var(--color-berry-strong)',
  },
];

interface RenderedCube {
  key: string;
  row: number;
  col: number;
  z: number;
  cx: number;
  cy: number;
  palette: CubePalette;
}

export const StackedCubes3DVisual: React.FC<StackedCubes3DVisualProps> = ({
  payload,
  interactive = false,
  explainMode = false,
  showAnswer = false,
  compact = false,
  className = '',
}) => {
  const { heights, caption } = payload;
  const allowControls = interactive || explainMode || showAnswer;
  const heightsKey = JSON.stringify(heights);

  const [mode, setMode] = useState<ViewMode>('original');

  useEffect(() => {
    setMode('original');
  }, [heightsKey]);

  const rows = heights.length;
  const cols = useMemo(
    () => heights.reduce((maxC, r) => Math.max(maxC, r.length), 0),
    [heights],
  );

  // Compute summary stats strictly from heights[row][col]
  const stats = useMemo(() => {
    const columnCounts: Array<{ row: number; col: number; count: number; colorIdx: number }> = [];
    let total = 0;
    let maxZ = 0;
    let colorCounter = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < (heights[r]?.length ?? 0); c++) {
        const h = Math.max(0, Math.floor(heights[r][c] ?? 0));
        if (h > 0) {
          columnCounts.push({ row: r, col: c, count: h, colorIdx: colorCounter++ });
          total += h;
          if (h > maxZ) maxZ = h;
        }
      }
    }

    const layerCounts: number[] = [];
    for (let z = 0; z < maxZ; z++) {
      let countInLayer = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < (heights[r]?.length ?? 0); c++) {
          if ((heights[r][c] ?? 0) > z) countInLayer++;
        }
      }
      layerCounts.push(countInLayer);
    }

    return { columnCounts, total, maxZ, layerCounts };
  }, [heights, rows]);

  // Isometric cube geometry constants
  const u = compact ? 24 : 29; // half-width of diamond
  const v = compact ? 13 : 16; // half-height of diamond
  const cubeH = compact ? 24 : 29; // vertical edge length

  const spread = mode === 'columns' ? 1.52 : 1.0;
  const layerGap = mode === 'layers' ? (compact ? 46 : 56) : 0;

  const projectPoint = (row: number, col: number, z: number) => {
    const x = (col - row) * u * spread;
    const y = (col + row) * v * spread - z * (cubeH + layerGap);
    return { x, y };
  };

  // Build Painter's Algorithm cube list + top labels + bounding box
  const scene = useMemo(() => {
    const cubes: RenderedCube[] = [];
    const columnTopBadges: Array<{
      key: string;
      x: number;
      y: number;
      count: number;
      palette: CubePalette;
    }> = [];
    const layerGuides: Array<{
      z: number;
      count: number;
      y: number;
      rightX: number;
      palette: CubePalette;
    }> = [];

    const colColorMap = new Map<string, number>();
    stats.columnCounts.forEach((cc) => {
      colColorMap.set(`${cc.row}-${cc.col}`, cc.colorIdx);
    });

    if (mode === 'layers') {
      // Painter's Algorithm layer by layer (bottom layer z=0 -> top layer), within each layer row back-to-front, col back-to-front
      for (let z = 0; z < stats.maxZ; z++) {
        const palette = CUBE_PALETTES[z % CUBE_PALETTES.length];
        let layerRightX = -Infinity;
        let layerMinY = Infinity;
        let layerMaxY = -Infinity;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const h = Math.max(0, Math.floor(heights[r]?.[c] ?? 0));
            if (h > z) {
              const { x, y } = projectPoint(r, c, z);
              cubes.push({
                key: `${r}-${c}-${z}`,
                row: r,
                col: c,
                z,
                cx: x,
                cy: y,
                palette,
              });
              layerRightX = Math.max(layerRightX, x + u);
              layerMinY = Math.min(layerMinY, y - v);
              layerMaxY = Math.max(layerMaxY, y + v + cubeH);
            }
          }
        }

        if (layerRightX !== -Infinity) {
          layerGuides.push({
            z,
            count: stats.layerCounts[z],
            y: (layerMinY + layerMaxY) / 2,
            rightX: layerRightX,
            palette,
          });
        }
      }
    } else {
      // Strict Painter's Algorithm: row back-to-front, col back-to-front, z bottom-to-top
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const h = Math.max(0, Math.floor(heights[r]?.[c] ?? 0));
          if (h <= 0) continue;
          const colorIdx = colColorMap.get(`${r}-${c}`) ?? 0;
          const palette =
            mode === 'columns'
              ? CUBE_PALETTES[colorIdx % CUBE_PALETTES.length]
              : CUBE_PALETTES[0];

          for (let z = 0; z < h; z++) {
            const { x, y } = projectPoint(r, c, z);
            cubes.push({
              key: `${r}-${c}-${z}`,
              row: r,
              col: c,
              z,
              cx: x,
              cy: y,
              palette,
            });
          }

          if (mode === 'columns') {
            const topPos = projectPoint(r, c, h - 1);
            columnTopBadges.push({
              key: `badge-${r}-${c}`,
              x: topPos.x,
              y: topPos.y,
              count: h,
              palette,
            });
          }
        }
      }
    }

    // Compute exact bounding box
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const cb of cubes) {
      minX = Math.min(minX, cb.cx - u);
      maxX = Math.max(maxX, cb.cx + u);
      minY = Math.min(minY, cb.cy - v);
      maxY = Math.max(maxY, cb.cy + v + cubeH);
    }

    if (!Number.isFinite(minX)) {
      minX = -60;
      maxX = 60;
      minY = -50;
      maxY = 50;
    }

    const extraRight = mode === 'layers' ? 148 : 28;
    const padLeft = 28;
    const padTop = mode === 'columns' ? 30 : 24;
    const padBottom = 26;

    const vbX = minX - padLeft;
    const vbY = minY - padTop;
    const vbW = Math.max(240, maxX - minX + padLeft + extraRight);
    const vbH = Math.max(150, maxY - minY + padTop + padBottom);

    return { cubes, columnTopBadges, layerGuides, vbX, vbY, vbW, vbH, maxCubeX: maxX };
  }, [heights, rows, cols, mode, stats, u, v, cubeH, spread, layerGap]);

  const ariaLabel = `Hình khối lập phương xếp chồng 3D gồm ${stats.columnCounts.length} cột, chiều cao tối đa ${stats.maxZ} tầng${
    showAnswer || explainMode ? `, tổng cộng ${stats.total} khối` : ''
  }${caption ? `. ${caption}` : ''}.`;

  const columnsFormula =
    stats.columnCounts.length > 0
      ? `${stats.columnCounts.map((c) => c.count).join(' + ')} = ${stats.total} khối`
      : '0 khối';

  const layersFormula =
    stats.layerCounts.length > 0
      ? `${stats.layerCounts.join(' + ')} = ${stats.total} khối`
      : '0 khối';

  return (
    <div className={`w-full flex flex-col items-center gap-3 ${className}`}>
      <div className="w-full max-w-[480px] rounded-card bg-surface-elevated border-2 border-line px-3 py-2">
        <svg
          viewBox={`${scene.vbX} ${scene.vbY} ${scene.vbW} ${scene.vbH}`}
          className="w-full h-auto max-h-[300px]"
          role="img"
          aria-label={ariaLabel}
        >
          {/* Render cubes in strict Painter's Algorithm order */}
          {scene.cubes.map((cube) => {
            const { cx, cy, palette } = cube;
            // Top diamond vertices: top, right, bottom, left
            const topPts = `${cx},${cy - v} ${cx + u},${cy} ${cx},${cy + v} ${cx - u},${cy}`;
            // Left face vertices: left-top, bottom-top, bottom-bot, left-bot
            const leftPts = `${cx - u},${cy} ${cx},${cy + v} ${cx},${cy + v + cubeH} ${cx - u},${cy + cubeH}`;
            // Right face vertices: bottom-top, right-top, right-bot, bottom-bot
            const rightPts = `${cx},${cy + v} ${cx + u},${cy} ${cx + u},${cy + cubeH} ${cx},${cy + v + cubeH}`;

            return (
              <g key={cube.key}>
                <polygon
                  points={topPts}
                  fill={palette.top}
                  stroke="var(--color-ink)"
                  strokeWidth={1.65}
                  strokeLinejoin="round"
                />
                <polygon
                  points={leftPts}
                  fill={palette.left}
                  stroke="var(--color-ink)"
                  strokeWidth={1.65}
                  strokeLinejoin="round"
                />
                <polygon
                  points={rightPts}
                  fill={palette.right}
                  stroke="var(--color-ink)"
                  strokeWidth={1.65}
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {/* Column height numbers on top faces in "Tách cột & hiện số" mode */}
          {mode === 'columns' &&
            scene.columnTopBadges.map((b) => (
              <g key={b.key} transform={`translate(${b.x}, ${b.y})`}>
                <circle
                  cx={0}
                  cy={0}
                  r={12.5}
                  fill="var(--color-surface-elevated)"
                  stroke="var(--color-ink)"
                  strokeWidth={2}
                />
                <text
                  x={0}
                  y={4.5}
                  textAnchor="middle"
                  fill={b.palette.badgeText}
                  fontSize={13.5}
                  fontWeight={800}
                  style={{
                    fontFamily: 'var(--font-num)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {b.count}
                </text>
              </g>
            ))}

          {/* Layer guide callouts in "Tách từng tầng" mode */}
          {mode === 'layers' &&
            scene.layerGuides.map((lg) => {
              const labelX = scene.maxCubeX + 20;
              return (
                <g key={`layer-${lg.z}`}>
                  <line
                    x1={lg.rightX + 6}
                    y1={lg.y}
                    x2={labelX - 4}
                    y2={lg.y}
                    stroke="var(--color-ink-muted)"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                  />
                  <rect
                    x={labelX}
                    y={lg.y - 14}
                    width={116}
                    height={28}
                    rx={12}
                    fill={lg.palette.badgeBg}
                    stroke="var(--color-ink)"
                    strokeWidth={1.6}
                  />
                  <text
                    x={labelX + 58}
                    y={lg.y + 4.5}
                    textAnchor="middle"
                    fill={lg.palette.badgeText}
                    fontSize={12.5}
                    fontWeight={800}
                    style={{
                      fontFamily: 'var(--font-num)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {`Tầng ${lg.z + 1}: ${lg.count} khối`}
                  </text>
                </g>
              );
            })}
        </svg>

        {caption && (
          <p className="mt-1 text-center text-xs font-semibold text-ink-muted">{caption}</p>
        )}
      </div>

      {/* Mode formula callout when inspecting columns or layers */}
      {allowControls && mode === 'columns' && (
        <div
          className="inline-flex items-center gap-2 rounded-pill bg-mint-soft border-2 border-mint-strong px-4 py-1.5 text-sm font-bold text-mint-strong font-num"
          aria-live="polite"
        >
          <span>Cộng từng cột:</span>
          <span>{columnsFormula}</span>
        </div>
      )}

      {allowControls && mode === 'layers' && (
        <div
          className="inline-flex items-center gap-2 rounded-pill bg-sky-soft border-2 border-sky-strong px-4 py-1.5 text-sm font-bold text-sky-strong font-num"
          aria-live="polite"
        >
          <span>Cộng từng tầng:</span>
          <span>{layersFormula}</span>
        </div>
      )}

      {/* Interactive segmented mode toggle */}
      {allowControls && (
        <div
          className="no-print inline-flex flex-wrap items-center justify-center gap-1.5 rounded-pill bg-surface p-1.5 border-2 border-line"
          role="tablist"
          aria-label="Chế độ xem hình khối 3D"
        >
          {(
            [
              { id: 'original', label: 'Hình gốc' },
              { id: 'columns', label: 'Tách cột & hiện số' },
              { id: 'layers', label: 'Tách từng tầng' },
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(tab.id)}
                className={`transition-tactile rounded-pill px-3.5 py-1.5 text-xs sm:text-sm font-bold border-2 ${
                  active
                    ? 'bg-sky text-on-accent border-ink shadow-sm'
                    : 'bg-surface-elevated text-ink border-transparent hover:border-line-strong'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
