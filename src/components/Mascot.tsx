import React from 'react';
import type { MascotProps } from '../contracts';
import type { AccessoryId, MascotId, MascotMood } from '../types';

const MASCOT_NAMES: Record<MascotId, string> = {
  tho_bong: 'Thỏ Bông',
  cu_meo: 'Cú Mèo',
  gau_nho: 'Gấu Nhỏ',
};

const MOOD_LABELS: Record<MascotMood, string> = {
  idle: 'đang mỉm cười thân thiện',
  happy: 'đang vui vẻ',
  thinking: 'đang suy nghĩ',
  encouraging: 'đang cổ vũ bé',
  celebrate: 'đang ăn mừng chiến thắng',
};

const SIZE_CLASSES: Record<NonNullable<MascotProps['size']>, string> = {
  sm: 'w-16 h-16',
  md: 'w-24 h-24',
  lg: 'w-32 h-32',
};

const INK = 'var(--color-ink)';

const MascotEyes: React.FC<{
  mood: MascotMood;
  eyeY: number;
  eyeOffsetX: number;
  isOwl?: boolean;
}> = ({ mood, eyeY, eyeOffsetX, isOwl = false }) => {
  const lx = 60 - eyeOffsetX;
  const rx = 60 + eyeOffsetX;

  if (mood === 'happy' || mood === 'celebrate') {
    return (
      <g>
        {isOwl && (
          <>
            <circle cx={lx} cy={eyeY} r={12.5} fill="var(--color-surface-elevated)" stroke={INK} strokeWidth={2} />
            <circle cx={rx} cy={eyeY} r={12.5} fill="var(--color-surface-elevated)" stroke={INK} strokeWidth={2} />
          </>
        )}
        <path
          d={`M ${lx - 5.5} ${eyeY + 1} Q ${lx} ${eyeY - 6} ${lx + 5.5} ${eyeY + 1}`}
          fill="none"
          stroke={INK}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <path
          d={`M ${rx - 5.5} ${eyeY + 1} Q ${rx} ${eyeY - 6} ${rx + 5.5} ${eyeY + 1}`}
          fill="none"
          stroke={INK}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    );
  }

  const pupilShiftX = mood === 'thinking' ? 2 : 0;
  const pupilShiftY = mood === 'thinking' ? -2 : 0;

  return (
    <g>
      {isOwl ? (
        <>
          <circle cx={lx} cy={eyeY} r={12.5} fill="var(--color-surface-elevated)" stroke={INK} strokeWidth={2.2} />
          <circle cx={rx} cy={eyeY} r={12.5} fill="var(--color-surface-elevated)" stroke={INK} strokeWidth={2.2} />
          <circle cx={lx + pupilShiftX} cy={eyeY + pupilShiftY} r={5.4} fill={INK} />
          <circle cx={rx + pupilShiftX} cy={eyeY + pupilShiftY} r={5.4} fill={INK} />
          <circle cx={lx + pupilShiftX - 1.8} cy={eyeY + pupilShiftY - 1.8} r={1.8} fill="var(--color-surface-elevated)" />
          <circle cx={rx + pupilShiftX - 1.8} cy={eyeY + pupilShiftY - 1.8} r={1.8} fill="var(--color-surface-elevated)" />
        </>
      ) : (
        <>
          <circle cx={lx + pupilShiftX} cy={eyeY + pupilShiftY} r={4.5} fill={INK} />
          <circle cx={rx + pupilShiftX} cy={eyeY + pupilShiftY} r={4.5} fill={INK} />
          <circle cx={lx + pupilShiftX - 1.5} cy={eyeY + pupilShiftY - 1.5} r={1.6} fill="var(--color-surface-elevated)" />
          <circle cx={rx + pupilShiftX - 1.5} cy={eyeY + pupilShiftY - 1.5} r={1.6} fill="var(--color-surface-elevated)" />
        </>
      )}

      {mood === 'thinking' && (
        <>
          <line x1={lx - 6} y1={eyeY - 10} x2={lx + 4} y2={eyeY - 11} stroke={INK} strokeWidth={2} strokeLinecap="round" />
          <line x1={rx - 4} y1={eyeY - 12} x2={rx + 6} y2={eyeY - 9} stroke={INK} strokeWidth={2} strokeLinecap="round" />
        </>
      )}
    </g>
  );
};

const MascotMouth: React.FC<{ mood: MascotMood; y: number }> = ({ mood, y }) => {
  if (mood === 'celebrate' || mood === 'happy') {
    return (
      <path
        d={`M 53 ${y} Q 60 ${y + 10} 67 ${y} Z`}
        fill="var(--color-peach)"
        stroke={INK}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    );
  }
  if (mood === 'thinking') {
    return (
      <path
        d={`M 56 ${y + 2} Q 60 ${y - 1} 64 ${y + 2}`}
        fill="none"
        stroke={INK}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    );
  }
  if (mood === 'encouraging') {
    return (
      <path
        d={`M 53 ${y} Q 60 ${y + 7} 67 ${y}`}
        fill="none"
        stroke={INK}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    );
  }
  return (
    <path
      d={`M 54 ${y} Q 60 ${y + 5.5} 66 ${y}`}
      fill="none"
      stroke={INK}
      strokeWidth={2.2}
      strokeLinecap="round"
    />
  );
};

const MascotCapeBack: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) return null;
  return (
    <path
      d="M 28 84 Q 16 106 24 114 L 96 114 Q 104 106 92 84 Z"
      fill="var(--color-peach)"
      stroke={INK}
      strokeWidth={2.2}
      strokeLinejoin="round"
    />
  );
};

const MascotAccessoryFront: React.FC<{
  accessory: AccessoryId;
  mascotId: MascotId;
  eyeY: number;
  eyeOffsetX: number;
}> = ({ accessory, mascotId, eyeY, eyeOffsetX }) => {
  if (accessory === 'none') return null;

  if (accessory === 'crown') {
    const crownY = mascotId === 'tho_bong' ? 30 : 22;
    return (
      <g transform={`translate(60, ${crownY})`}>
        <polygon
          points="-16,8 -19,-7 -7,0 0,-11 7,0 19,-7 16,8"
          fill="var(--color-honey)"
          stroke={INK}
          strokeWidth={2.1}
          strokeLinejoin="round"
        />
        <circle cx={0} cy={1} r={2.5} fill="var(--color-peach)" />
        <circle cx={-9} cy={3} r={2} fill="var(--color-sky)" />
        <circle cx={9} cy={3} r={2} fill="var(--color-mint)" />
      </g>
    );
  }

  if (accessory === 'glasses') {
    const lx = 60 - eyeOffsetX;
    const rx = 60 + eyeOffsetX;
    const r = mascotId === 'cu_meo' ? 14 : 11;
    return (
      <g>
        <circle
          cx={lx}
          cy={eyeY}
          r={r}
          fill="oklch(0.95 0.03 242 / 0.25)"
          stroke={INK}
          strokeWidth={2.4}
        />
        <circle
          cx={rx}
          cy={eyeY}
          r={r}
          fill="oklch(0.95 0.03 242 / 0.25)"
          stroke={INK}
          strokeWidth={2.4}
        />
        <line
          x1={lx + r}
          y1={eyeY}
          x2={rx - r}
          y2={eyeY}
          stroke={INK}
          strokeWidth={2.4}
        />
      </g>
    );
  }

  if (accessory === 'bow') {
    const bx = mascotId === 'tho_bong' ? 76 : 79;
    const by = mascotId === 'tho_bong' ? 36 : 34;
    return (
      <g transform={`translate(${bx}, ${by}) rotate(14)`}>
        <path
          d="M 0,0 L -11,-7 C -14,-2 -14,3 -11,7 Z"
          fill="var(--color-berry)"
          stroke={INK}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <path
          d="M 0,0 L 11,-7 C 14,-2 14,3 11,7 Z"
          fill="var(--color-berry)"
          stroke={INK}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <circle cx={0} cy={0} r={3.6} fill="var(--color-honey)" stroke={INK} strokeWidth={1.8} />
      </g>
    );
  }

  if (accessory === 'cape') {
    // Clasp around collar
    return (
      <g transform="translate(60, 88)">
        <path
          d="M -18,-3 Q 0,6 18,-3"
          fill="none"
          stroke="var(--color-peach-strong)"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <circle cx={0} cy={2} r={5} fill="var(--color-honey)" stroke={INK} strokeWidth={1.8} />
      </g>
    );
  }

  return null;
};

const MoodAccents: React.FC<{ mood: MascotMood }> = ({ mood }) => {
  if (mood === 'celebrate') {
    return (
      <g>
        {/* Flat pastel celebration stars */}
        <path
          d="M 18,22 L 20,27 L 25,29 L 20,31 L 18,36 L 16,31 L 11,29 L 16,27 Z"
          fill="var(--color-honey)"
          stroke={INK}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <path
          d="M 103,18 L 105,23 L 110,25 L 105,27 L 103,32 L 101,27 L 96,25 L 101,23 Z"
          fill="var(--color-mint)"
          stroke={INK}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <circle cx={106} cy={46} r={3.2} fill="var(--color-peach)" />
        <circle cx={14} cy={50} r={3} fill="var(--color-sky)" />
      </g>
    );
  }

  if (mood === 'thinking') {
    return (
      <g>
        <circle cx={98} cy={38} r={3} fill="var(--color-sky-soft)" stroke={INK} strokeWidth={1.5} />
        <circle cx={105} cy={28} r={4.5} fill="var(--color-sky-soft)" stroke={INK} strokeWidth={1.5} />
        <circle cx={111} cy={16} r={6} fill="var(--color-sky-soft)" stroke={INK} strokeWidth={1.5} />
      </g>
    );
  }

  if (mood === 'encouraging') {
    return (
      <path
        d="M 103,36 C 98,32 95,28 96,24 C 97,21 101,21 103,24 C 105,21 109,21 110,24 C 111,28 108,32 103,36 Z"
        fill="var(--color-peach)"
        stroke={INK}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    );
  }

  return null;
};

export const Mascot: React.FC<MascotProps> = ({
  mascotId,
  mood = 'idle',
  accessory = 'none',
  message,
  size = 'md',
  className = '',
}) => {
  const mascotName = MASCOT_NAMES[mascotId];
  const ariaLabel = `Linh vật ${mascotName} ${MOOD_LABELS[mood]}`;

  const renderCharacter = () => {
    switch (mascotId) {
      case 'tho_bong':
        return (
          <g>
            <MascotCapeBack active={accessory === 'cape'} />
            {/* Bunny ears */}
            <ellipse
              cx={43}
              cy={26}
              rx={9.5}
              ry={22}
              transform="rotate(-10 43 26)"
              fill="var(--color-surface-elevated)"
              stroke={INK}
              strokeWidth={2.4}
            />
            <ellipse
              cx={43}
              cy={27}
              rx={4.8}
              ry={14}
              transform="rotate(-10 43 27)"
              fill="var(--color-peach-soft)"
            />
            <ellipse
              cx={77}
              cy={26}
              rx={9.5}
              ry={22}
              transform="rotate(10 77 26)"
              fill="var(--color-surface-elevated)"
              stroke={INK}
              strokeWidth={2.4}
            />
            <ellipse
              cx={77}
              cy={27}
              rx={4.8}
              ry={14}
              transform="rotate(10 77 27)"
              fill="var(--color-peach-soft)"
            />
            {/* Shoulders / body */}
            <path
              d="M 35 90 Q 36 112 60 112 Q 84 112 85 90 Q 82 78 60 78 Q 38 78 35 90 Z"
              fill="var(--color-mint-soft)"
              stroke={INK}
              strokeWidth={2.4}
            />
            {/* Head */}
            <ellipse
              cx={60}
              cy={62}
              rx={30}
              ry={26}
              fill="var(--color-surface-elevated)"
              stroke={INK}
              strokeWidth={2.5}
            />
            {/* Rosy cheeks */}
            <ellipse cx={39} cy={67} rx={5.5} ry={3.5} fill="var(--color-peach-soft)" />
            <ellipse cx={81} cy={67} rx={5.5} ry={3.5} fill="var(--color-peach-soft)" />
            <MascotEyes mood={mood} eyeY={59} eyeOffsetX={12} />
            {/* Cute pink nose */}
            <ellipse cx={60} cy={66} rx={3.5} ry={2.4} fill="var(--color-peach)" />
            <MascotMouth mood={mood} y={71} />
            <MascotAccessoryFront
              accessory={accessory}
              mascotId={mascotId}
              eyeY={59}
              eyeOffsetX={12}
            />
          </g>
        );

      case 'cu_meo':
        return (
          <g>
            <MascotCapeBack active={accessory === 'cape'} />
            {/* Ear tufts */}
            <polygon
              points="34,42 29,22 47,33"
              fill="var(--color-sky)"
              stroke={INK}
              strokeWidth={2.3}
              strokeLinejoin="round"
            />
            <polygon
              points="86,42 91,22 73,33"
              fill="var(--color-sky)"
              stroke={INK}
              strokeWidth={2.3}
              strokeLinejoin="round"
            />
            {/* Plump owl body */}
            <ellipse
              cx={60}
              cy={72}
              rx={33}
              ry={38}
              fill="var(--color-sky)"
              stroke={INK}
              strokeWidth={2.5}
            />
            {/* Wings */}
            <path
              d="M 28 68 Q 18 82 30 95"
              fill="var(--color-sky-strong)"
              stroke={INK}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <path
              d="M 92 68 Q 102 82 90 95"
              fill="var(--color-sky-strong)"
              stroke={INK}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            {/* Soft belly patch */}
            <ellipse
              cx={60}
              cy={86}
              rx={20}
              ry={19}
              fill="var(--color-sky-soft)"
            />
            {/* Scalloped feather marks */}
            <path
              d="M 50 85 Q 53 89 56 85 M 57 85 Q 60 89 63 85 M 64 85 Q 67 89 70 85 M 54 93 Q 57 97 60 93 M 60 93 Q 63 97 66 93"
              fill="none"
              stroke="var(--color-sky-strong)"
              strokeWidth={1.8}
              strokeLinecap="round"
            />
            {/* Eyes */}
            <MascotEyes mood={mood} eyeY={56} eyeOffsetX={13.5} isOwl />
            {/* Honey beak */}
            <polygon
              points="60,62 54.5,69 60,73 65.5,69"
              fill="var(--color-honey)"
              stroke={INK}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            {/* Feet */}
            <path
              d="M 48 109 L 48 113 M 52 109 L 52 113 M 68 109 L 68 113 M 72 109 L 72 113"
              stroke="var(--color-honey-strong)"
              strokeWidth={2.6}
              strokeLinecap="round"
            />
            <MascotAccessoryFront
              accessory={accessory}
              mascotId={mascotId}
              eyeY={56}
              eyeOffsetX={13.5}
            />
          </g>
        );

      case 'gau_nho':
        return (
          <g>
            <MascotCapeBack active={accessory === 'cape'} />
            {/* Round bear ears */}
            <circle cx={35} cy={38} r={11} fill="var(--color-honey)" stroke={INK} strokeWidth={2.4} />
            <circle cx={35} cy={38} r={5.5} fill="var(--color-honey-soft)" />
            <circle cx={85} cy={38} r={11} fill="var(--color-honey)" stroke={INK} strokeWidth={2.4} />
            <circle cx={85} cy={38} r={5.5} fill="var(--color-honey-soft)" />
            {/* Cozy sweater shoulders */}
            <path
              d="M 33 90 Q 34 112 60 112 Q 86 112 87 90 Q 84 78 60 78 Q 36 78 33 90 Z"
              fill="var(--color-mint)"
              stroke={INK}
              strokeWidth={2.4}
            />
            {/* Head */}
            <ellipse
              cx={60}
              cy={62}
              rx={30}
              ry={26}
              fill="var(--color-honey)"
              stroke={INK}
              strokeWidth={2.5}
            />
            {/* Cream muzzle */}
            <ellipse
              cx={60}
              cy={69}
              rx={13}
              ry={10}
              fill="var(--color-honey-soft)"
            />
            {/* Rosy cheeks */}
            <ellipse cx={38} cy={66} rx={5} ry={3.2} fill="var(--color-peach-soft)" />
            <ellipse cx={82} cy={66} rx={5} ry={3.2} fill="var(--color-peach-soft)" />
            <MascotEyes mood={mood} eyeY={56} eyeOffsetX={12} />
            {/* Bear nose */}
            <ellipse cx={60} cy={65} rx={4.5} ry={3.2} fill={INK} />
            <MascotMouth mood={mood} y={71} />
            <MascotAccessoryFront
              accessory={accessory}
              mascotId={mascotId}
              eyeY={56}
              eyeOffsetX={12}
            />
          </g>
        );
    }
  };

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div
        className={`shrink-0 ${SIZE_CLASSES[size]} ${
          mood === 'celebrate' ? 'animate-gentle-bounce' : ''
        }`}
      >
        <svg
          viewBox="0 0 120 120"
          className="w-full h-auto"
          role="img"
          aria-label={ariaLabel}
        >
          {/* Soft circular pastel backdrop */}
          <circle
            cx={60}
            cy={64}
            r={50}
            fill="var(--color-surface)"
            stroke="var(--color-line)"
            strokeWidth={2}
          />
          {renderCharacter()}
          <MoodAccents mood={mood} />
        </svg>
      </div>

      {message && (
        <div className="relative rounded-card border-2 border-line-strong bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-ink shadow-card max-w-[320px]">
          <span
            aria-hidden="true"
            className="absolute -left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 rotate-45 border-l-2 border-b-2 border-line-strong bg-surface-elevated"
          />
          <p className="relative z-10 leading-snug">{message}</p>
        </div>
      )}
    </div>
  );
};
