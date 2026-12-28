import React, { useEffect, useState } from 'react';
import type { ProtractorAngleVisualPayload } from '../types';

interface ProtractorAngleVisualProps {
  payload: ProtractorAngleVisualPayload;
  interactive?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  compact?: boolean;
  printMode?: boolean;
  className?: string;
}

const DEG_TO_RAD = Math.PI / 180;

/** Convert math polar coordinates (CCW from +x axis) to SVG offset (where +y is down) */
function polarToSvg(r: number, degCCW: number): { x: number; y: number } {
  const rad = degCCW * DEG_TO_RAD;
  return {
    x: r * Math.cos(rad),
    y: -r * Math.sin(rad),
  };
}

function classifyAngleVi(deg: number): string {
  if (deg < 90) return 'góc nhọn';
  if (deg === 90) return 'góc vuông';
  if (deg < 180) return 'góc tù';
  return 'góc bẹt';
}

export const ProtractorAngleVisual: React.FC<ProtractorAngleVisualProps> = ({
  payload,
  interactive = false,
  explainMode = false,
  showAnswer = false,
  compact = false,
  printMode = false,
  className = '',
}) => {
  const {
    degrees: rawDegrees,
    baseRotation: rawBaseRotation,
    vertexLabel,
    ray1Label,
    ray2Label,
    showProtractorDefault = false,
    splitTotalDegrees,
    hideDegreeLabel = false,
  } = payload;

  const degrees = Math.max(5, Math.min(180, rawDegrees));
  const baseRotation = Number.isFinite(rawBaseRotation) ? rawBaseRotation : 0;
  const showExplain = explainMode || showAnswer;

  const [localOverride, setLocalOverride] = useState<boolean | null>(null);

  useEffect(() => {
    setLocalOverride(null);
  }, [degrees, baseRotation, vertexLabel, ray1Label, ray2Label, showProtractorDefault]);

  const defaultVisible = Boolean(showProtractorDefault || explainMode || showAnswer);
  const protractorVisible = printMode
    ? Boolean(showProtractorDefault)
    : localOverride !== null
      ? localOverride
      : defaultVisible;

  const revealDegrees = !hideDegreeLabel || showExplain;
  const showToggleButton = (interactive || explainMode) && !printMode;

  const ray1Angle = baseRotation;
  const ray2Angle = baseRotation + degrees;
  const splitAngle = splitTotalDegrees ? baseRotation + splitTotalDegrees : null;

  const protractorR = compact ? 152 : 168;
  const rayLen = protractorR + 30;
  const labelDist = rayLen + 24;

  // Compute exact dynamic bounding box around origin (0,0) so NO label or rotated protractor is ever clipped
  const pointsToBound: Array<{ x: number; y: number }> = [
    { x: -34, y: -34 },
    { x: 34, y: 34 },
    polarToSvg(labelDist, ray1Angle),
    polarToSvg(labelDist, ray2Angle),
  ];

  // Vertex label position (opposite the interior angle bisector)
  const midAngle = baseRotation + degrees / 2;
  const vertexLabelPt = polarToSvg(28, midAngle + 180);
  pointsToBound.push(
    { x: vertexLabelPt.x - 16, y: vertexLabelPt.y - 16 },
    { x: vertexLabelPt.x + 16, y: vertexLabelPt.y + 16 },
  );

  if (splitAngle !== null) {
    pointsToBound.push(polarToSvg(rayLen + 18, splitAngle));
  }

  // Always include protractor bounds so toggling protractor does not cause layout jump
  for (let d = 0; d <= 180; d += 15) {
    pointsToBound.push(polarToSvg(protractorR + 14, baseRotation + d));
  }
  // Protractor base flat strip (extends 24px below Ray 1 in local coords)
  const baseDrop1 = polarToSvg(protractorR + 10, baseRotation);
  const baseDrop2 = polarToSvg(protractorR + 10, baseRotation + 180);
  const downPerp = polarToSvg(26, baseRotation - 90);
  pointsToBound.push(
    { x: baseDrop1.x + downPerp.x, y: baseDrop1.y + downPerp.y },
    { x: baseDrop2.x + downPerp.x, y: baseDrop2.y + downPerp.y },
    { x: downPerp.x, y: downPerp.y },
  );

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of pointsToBound) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const padX = 36;
  const padTop = 32;
  const padBottom = showExplain && splitTotalDegrees ? 58 : 34;

  const rawW = maxX - minX + padX * 2;
  const width = Math.max(520, Math.ceil(rawW));
  const extraX = (width - rawW) / 2;
  const cx = -minX + padX + extraX;
  const cy = -minY + padTop;
  const height = Math.ceil(maxY - minY + padTop + padBottom);

  const pLabel1 = polarToSvg(labelDist, ray1Angle);
  const pLabel2 = polarToSvg(labelDist, ray2Angle);

  // Angle arc path (CCW in math coords => sweepFlag = 0 in SVG)
  const arcR = 46;
  const arcStart = polarToSvg(arcR, ray1Angle);
  const arcEnd = polarToSvg(arcR, ray2Angle);
  const largeArc = degrees > 180 ? 1 : 0;
  const sectorPath = `M ${cx} ${cy} L ${(cx + arcStart.x).toFixed(2)} ${(cy + arcStart.y).toFixed(2)} A ${arcR} ${arcR} 0 ${largeArc} 0 ${(cx + arcEnd.x).toFixed(2)} ${(cy + arcEnd.y).toFixed(2)} Z`;
  const arcPath = `M ${(cx + arcStart.x).toFixed(2)} ${(cy + arcStart.y).toFixed(2)} A ${arcR} ${arcR} 0 ${largeArc} 0 ${(cx + arcEnd.x).toFixed(2)} ${(cy + arcEnd.y).toFixed(2)}`;

  // Right-angle square marker coordinates (when degrees === 90)
  const sqSize = 22;
  const sqU1 = polarToSvg(sqSize, ray1Angle);
  const sqU2 = polarToSvg(sqSize, ray2Angle);
  const sqCorner = { x: sqU1.x + sqU2.x, y: sqU1.y + sqU2.y };

  // Degree pill position along interior bisector
  const degLabelR = degrees < 35 ? 92 : degrees === 90 ? 64 : 74;
  const degLabelPt = polarToSvg(degLabelR, midAngle);

  // Split total angle reference (complementary 90 or supplementary 180)
  const remainDegrees = splitTotalDegrees ? Math.max(0, splitTotalDegrees - degrees) : 0;
  const splitRayPt = splitAngle !== null ? polarToSvg(rayLen - 6, splitAngle) : null;
  const splitArcR = 60;
  const splitArcStart = polarToSvg(splitArcR, ray2Angle);
  const splitArcEnd = splitAngle !== null ? polarToSvg(splitArcR, splitAngle) : null;
  const splitMidPt =
    splitTotalDegrees && remainDegrees > 0
      ? polarToSvg(86, ray2Angle + remainDegrees / 2)
      : null;

  // Arrowhead polygon helper along a ray direction
  const renderRayArrow = (angleDeg: number, len: number, strokeColor: string, dashed = false) => {
    const tip = polarToSvg(len, angleDeg);
    const back = polarToSvg(len - 13, angleDeg);
    const leftWing = polarToSvg(6, angleDeg + 90);
    const rightWing = polarToSvg(6, angleDeg - 90);
    const p1 = `${(cx + tip.x).toFixed(2)},${(cy + tip.y).toFixed(2)}`;
    const p2 = `${(cx + back.x + leftWing.x).toFixed(2)},${(cy + back.y + leftWing.y).toFixed(2)}`;
    const p3 = `${(cx + back.x + rightWing.x).toFixed(2)},${(cy + back.y + rightWing.y).toFixed(2)}`;

    return (
      <g>
        <line
          x1={cx}
          y1={cy}
          x2={cx + tip.x - (tip.x / len) * 6}
          y2={cy + tip.y - (tip.y / len) * 6}
          stroke={strokeColor}
          strokeWidth={dashed ? 2.2 : 3}
          strokeLinecap="round"
          strokeDasharray={dashed ? '7 5' : undefined}
        />
        <polygon points={`${p1} ${p2} ${p3}`} fill={strokeColor} />
      </g>
    );
  };

  const angleKindText = classifyAngleVi(degrees);
  const ariaLabel = `Góc đỉnh ${vertexLabel} tạo bởi hai tia ${vertexLabel}${ray1Label} và ${vertexLabel}${ray2Label}${
    revealDegrees ? ` có số đo ${degrees} độ (${angleKindText})` : ''
  }.${protractorVisible ? ' Có đặt thước đo góc căn vạch 0 độ trùng với tia ' + vertexLabel + ray1Label + '.' : ''}`;

  return (
    <div className={`w-full flex flex-col items-center gap-2.5 ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-w-[620px]"
        role="img"
        aria-label={ariaLabel}
      >
        {/* Outer frame */}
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

        {/* Semicircle Protractor rotated by -baseRotation so 0° aligns EXACTLY with Ray 1 */}
        {protractorVisible && (
          <g transform={`translate(${cx}, ${cy}) rotate(${-baseRotation})`}>
            {/* Translucent protractor body */}
            <path
              d={`M ${protractorR} 0 A ${protractorR} ${protractorR} 0 0 0 ${-protractorR} 0 L ${-protractorR} 22 L ${protractorR} 22 Z`}
              fill="var(--color-sky-soft)"
              fillOpacity={0.55}
              stroke="var(--color-sky-strong)"
              strokeWidth={1.8}
            />

            {/* Inner cutout arch */}
            <path
              d={`M ${protractorR * 0.52} 0 A ${protractorR * 0.52} ${protractorR * 0.52} 0 0 0 ${-protractorR * 0.52} 0 Z`}
              fill="var(--color-surface-elevated)"
              fillOpacity={0.78}
              stroke="var(--color-sky)"
              strokeWidth={1.2}
            />

            {/* Baseline (0° to 180°) */}
            <line
              x1={-protractorR}
              y1={0}
              x2={protractorR}
              y2={0}
              stroke="var(--color-sky-strong)"
              strokeWidth={1.3}
              opacity={0.75}
            />

            {/* Center crosshair on protractor */}
            <line
              x1={0}
              y1={-10}
              x2={0}
              y2={10}
              stroke="var(--color-sky-strong)"
              strokeWidth={1.4}
            />
            <circle
              cx={0}
              cy={0}
              r={5}
              fill="none"
              stroke="var(--color-sky-strong)"
              strokeWidth={1.4}
            />

            {/* Ticks every 5° (major 10° ticks + numbers 0, 10, ..., 180) */}
            {Array.from({ length: 37 }).map((_, idx) => {
              const d = idx * 5;
              const isMajor = d % 10 === 0;
              const isTargetTick = showExplain && (d === 0 || d === degrees);
              const outerPt = polarToSvg(protractorR, d);
              const innerLen = isMajor ? 14 : 8;
              const innerPt = polarToSvg(protractorR - innerLen, d);
              const numPt = polarToSvg(protractorR - 25, d);

              return (
                <g key={d}>
                  <line
                    x1={outerPt.x.toFixed(2)}
                    y1={outerPt.y.toFixed(2)}
                    x2={innerPt.x.toFixed(2)}
                    y2={innerPt.y.toFixed(2)}
                    stroke={isTargetTick ? 'var(--color-danger)' : 'var(--color-ink)'}
                    strokeWidth={isTargetTick ? 2.6 : isMajor ? 1.5 : 1}
                    opacity={isTargetTick ? 1 : isMajor ? 0.85 : 0.55}
                  />

                  {isMajor && (
                    <g transform={`translate(${numPt.x.toFixed(2)}, ${numPt.y.toFixed(2)}) rotate(${90 - d})`}>
                      <text
                        x={0}
                        y={3.5}
                        textAnchor="middle"
                        fill={isTargetTick ? 'var(--color-danger-strong)' : 'var(--color-ink)'}
                        fontSize={compact ? 9.5 : 10.5}
                        fontWeight={isTargetTick ? 800 : 700}
                        style={{
                          fontFamily: 'var(--font-num)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {d}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* Complementary / Supplementary split reference ray & remaining arc */}
        {splitTotalDegrees && splitAngle !== null && splitRayPt && (
          <g>
            {renderRayArrow(splitAngle, rayLen - 6, 'var(--color-ink-muted)', true)}
            {remainDegrees > 0 && splitArcEnd && (
              <path
                d={`M ${(cx + splitArcStart.x).toFixed(2)} ${(cy + splitArcStart.y).toFixed(2)} A ${splitArcR} ${splitArcR} 0 0 0 ${(cx + splitArcEnd.x).toFixed(2)} ${(cy + splitArcEnd.y).toFixed(2)}`}
                fill="none"
                stroke="var(--color-peach-strong)"
                strokeWidth={2.2}
                strokeDasharray="5 4"
              />
            )}
            {splitTotalDegrees === 90 && (
              <path
                d={`M ${(cx + sqU1.x * 1.15).toFixed(2)} ${(cy + sqU1.y * 1.15).toFixed(2)} L ${(cx + (sqU1.x + polarToSvg(sqSize, baseRotation + 90).x) * 1.15).toFixed(2)} ${(cy + (sqU1.y + polarToSvg(sqSize, baseRotation + 90).y) * 1.15).toFixed(2)} L ${(cx + polarToSvg(sqSize, baseRotation + 90).x * 1.15).toFixed(2)} ${(cy + polarToSvg(sqSize, baseRotation + 90).y * 1.15).toFixed(2)}`}
                fill="none"
                stroke="var(--color-danger)"
                strokeWidth={1.8}
                strokeDasharray="3 3"
              />
            )}
            {splitMidPt && remainDegrees > 0 && (
              <g transform={`translate(${(cx + splitMidPt.x).toFixed(2)}, ${(cy + splitMidPt.y).toFixed(2)})`}>
                <rect
                  x={-24}
                  y={-12}
                  width={48}
                  height={24}
                  rx={12}
                  fill="var(--color-peach-soft)"
                  stroke="var(--color-peach-strong)"
                  strokeWidth={1.6}
                />
                <text
                  x={0}
                  y={4.5}
                  textAnchor="middle"
                  fill="var(--color-peach-strong)"
                  fontSize={12.5}
                  fontWeight={800}
                  style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
                >
                  {showExplain ? `${remainDegrees}°` : '?°'}
                </text>
              </g>
            )}
          </g>
        )}

        {/* Right-angle square marker (90°) OR clean angle sector & arc */}
        {degrees === 90 ? (
          <g>
            <polygon
              points={`${cx},${cy} ${(cx + sqU1.x).toFixed(2)},${(cy + sqU1.y).toFixed(2)} ${(cx + sqCorner.x).toFixed(2)},${(cy + sqCorner.y).toFixed(2)} ${(cx + sqU2.x).toFixed(2)},${(cy + sqU2.y).toFixed(2)}`}
              fill="var(--color-danger-soft)"
              fillOpacity={0.85}
            />
            <path
              d={`M ${(cx + sqU1.x).toFixed(2)} ${(cy + sqU1.y).toFixed(2)} L ${(cx + sqCorner.x).toFixed(2)} ${(cy + sqCorner.y).toFixed(2)} L ${(cx + sqU2.x).toFixed(2)} ${(cy + sqU2.y).toFixed(2)}`}
              fill="none"
              stroke="var(--color-danger)"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          </g>
        ) : (
          <g>
            <path d={sectorPath} fill="var(--color-mint-soft)" fillOpacity={0.62} />
            <path
              d={arcPath}
              fill="none"
              stroke="var(--color-mint-strong)"
              strokeWidth={2.6}
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Two angle rays with crisp arrows */}
        {renderRayArrow(ray1Angle, rayLen, 'var(--color-ink)')}
        {renderRayArrow(ray2Angle, rayLen, 'var(--color-mint-strong)')}

        {/* Vertex point */}
        <circle
          cx={cx}
          cy={cy}
          r={5}
          fill="var(--color-ink)"
          stroke="var(--color-surface-elevated)"
          strokeWidth={1.8}
        />

        {/* Degree value badge */}
        <g transform={`translate(${(cx + degLabelPt.x).toFixed(2)}, ${(cy + degLabelPt.y).toFixed(2)})`}>
          <rect
            x={-26}
            y={-13}
            width={52}
            height={26}
            rx={13}
            fill={revealDegrees ? 'var(--color-mint-soft)' : 'var(--color-honey-soft)'}
            stroke={revealDegrees ? 'var(--color-mint-strong)' : 'var(--color-honey-strong)'}
            strokeWidth={1.8}
          />
          <text
            x={0}
            y={5}
            textAnchor="middle"
            fill={revealDegrees ? 'var(--color-mint-strong)' : 'var(--color-honey-strong)'}
            fontSize={13.5}
            fontWeight={800}
            style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
          >
            {revealDegrees ? `${degrees}°` : '?°'}
          </text>
        </g>

        {/* Vertex & Ray labels with protective halo so always legible */}
        {[
          { text: vertexLabel, x: cx + vertexLabelPt.x, y: cy + vertexLabelPt.y },
          { text: ray1Label, x: cx + pLabel1.x, y: cy + pLabel1.y },
          { text: ray2Label, x: cx + pLabel2.x, y: cy + pLabel2.y },
        ].map((lbl, idx) => (
          <g key={idx}>
            <text
              x={lbl.x.toFixed(2)}
              y={(lbl.y + 6).toFixed(2)}
              textAnchor="middle"
              fill="var(--color-surface-elevated)"
              stroke="var(--color-surface-elevated)"
              strokeWidth={5}
              strokeLinejoin="round"
              fontSize={17}
              fontWeight={800}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {lbl.text}
            </text>
            <text
              x={lbl.x.toFixed(2)}
              y={(lbl.y + 6).toFixed(2)}
              textAnchor="middle"
              fill="var(--color-ink)"
              fontSize={17}
              fontWeight={800}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {lbl.text}
            </text>
          </g>
        ))}

        {/* Explain banner for split complementary/supplementary angle */}
        {showExplain && splitTotalDegrees && (
          <g transform={`translate(${width / 2}, ${height - 24})`}>
            <rect
              x={-160}
              y={-14}
              width={320}
              height={28}
              rx={14}
              fill="var(--color-peach-soft)"
              stroke="var(--color-peach-strong)"
              strokeWidth={1.8}
            />
            <text
              x={0}
              y={5}
              textAnchor="middle"
              fill="var(--color-peach-strong)"
              fontSize={13.5}
              fontWeight={800}
              style={{ fontFamily: 'var(--font-num)', fontVariantNumeric: 'tabular-nums' }}
            >
              {`${splitTotalDegrees}° − ${degrees}° = ${remainDegrees}°`}
            </text>
          </g>
        )}
      </svg>

      {showToggleButton && (
        <button
          type="button"
          onClick={() => setLocalOverride(!protractorVisible)}
          className="no-print print:hidden transition-tactile rounded-pill px-4 py-1.5 text-xs sm:text-sm font-bold border-2 bg-surface-elevated text-ink border-line-strong hover:border-ink"
        >
          {protractorVisible ? 'Ẩn thước đo góc' : 'Hiện thước đo góc'}
        </button>
      )}
    </div>
  );
};
