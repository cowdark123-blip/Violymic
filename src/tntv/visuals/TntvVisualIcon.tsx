import React, { useState } from 'react';
import { TNTV_ICON_CATALOG } from '../iconCatalog';

export type TntvIconSize = 'sm' | 'md' | 'lg' | 'xl';

const BOX: Record<TntvIconSize, string> = {
  sm: 'h-10 w-10 p-1',
  md: 'h-16 w-16 p-1.5',
  lg: 'h-24 w-24 p-2',
  xl: 'h-32 w-32 p-2.5',
};

const EMOJI_SIZE: Record<TntvIconSize, string> = {
  sm: 'text-2xl',
  md: 'text-4xl',
  lg: 'text-6xl',
  xl: 'text-7xl',
};

/** Flat Hallmark-style illustrations for Vietnamese items without a clear emoji. */
const CUSTOM_SVG: Record<string, React.ReactNode> = {
  non_la: (
    <>
      <path d="M4 44 L32 10 L60 44 Q32 54 4 44Z" fill="#E9C46A" stroke="#8A5A1F" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M32 10 L18 47 M32 10 L32 51 M32 10 L46 47" stroke="#B8842F" strokeWidth="1.6" fill="none" />
      <path d="M17 46 Q32 55 47 46" stroke="#E76F51" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M22 49 Q20 58 24 60 M42 49 Q44 58 40 60" stroke="#E76F51" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </>
  ),
  banh_chung: (
    <>
      <rect x="10" y="10" width="44" height="44" rx="6" fill="#4FA66B" stroke="#1F6B3E" strokeWidth="2.5" />
      <path d="M10 32 H54 M32 10 V54" stroke="#F4E3A1" strokeWidth="3.5" />
      <path d="M10 32 H54 M32 10 V54" stroke="#1F6B3E" strokeWidth="1" strokeDasharray="2 3" />
      <rect x="27" y="27" width="10" height="10" rx="2" fill="#F4E3A1" stroke="#1F6B3E" strokeWidth="1.5" />
    </>
  ),
  cay_tre: (
    <>
      {[16, 32, 48].map((x, i) => (
        <g key={x}>
          <rect x={x - 5} y={8 + i * 3} width="10" height={50 - i * 3} rx="3" fill="#6BBF59" stroke="#2F7A32" strokeWidth="2" />
          <path d={`M${x - 5} ${24 + i * 2} H${x + 5} M${x - 5} ${40 + i * 2} H${x + 5}`} stroke="#2F7A32" strokeWidth="2.5" />
        </g>
      ))}
      <path d="M21 20 Q34 14 40 22 Q30 26 21 20Z M43 34 Q54 30 58 38 Q50 42 43 34Z" fill="#8FD17A" stroke="#2F7A32" strokeWidth="1.5" />
    </>
  ),
  hoa_sen: (
    <>
      <path d="M8 46 Q32 58 56 46 Q32 64 8 46Z" fill="#4FA66B" stroke="#1F6B3E" strokeWidth="2" />
      <path d="M32 12 Q42 28 32 46 Q22 28 32 12Z" fill="#F6A6C1" stroke="#B9467A" strokeWidth="2.2" />
      <path d="M32 46 Q8 40 10 22 Q26 26 32 46Z" fill="#F9C1D6" stroke="#B9467A" strokeWidth="2.2" />
      <path d="M32 46 Q56 40 54 22 Q38 26 32 46Z" fill="#F9C1D6" stroke="#B9467A" strokeWidth="2.2" />
      <path d="M26 48 Q32 38 38 48Z" fill="#F4C542" stroke="#B9467A" strokeWidth="1.5" />
    </>
  ),
  con_trau: (
    <>
      <path d="M8 22 Q4 10 16 12 Q14 18 18 22Z M56 22 Q60 10 48 12 Q50 18 46 22Z" fill="#E8E0D0" stroke="#3E3A36" strokeWidth="2" />
      <ellipse cx="32" cy="34" rx="20" ry="18" fill="#6B6F78" stroke="#33363D" strokeWidth="2.5" />
      <ellipse cx="32" cy="44" rx="13" ry="9" fill="#A0A5AE" stroke="#33363D" strokeWidth="2" />
      <circle cx="26" cy="46" r="1.8" fill="#33363D" />
      <circle cx="38" cy="46" r="1.8" fill="#33363D" />
      <circle cx="23" cy="31" r="3" fill="#fff" stroke="#33363D" strokeWidth="1.5" />
      <circle cx="41" cy="31" r="3" fill="#fff" stroke="#33363D" strokeWidth="1.5" />
      <circle cx="23" cy="31" r="1.3" fill="#33363D" />
      <circle cx="41" cy="31" r="1.3" fill="#33363D" />
    </>
  ),
  den_ong_sao: (
    <>
      <path d="M32 6 L38 24 L58 24 L42 36 L48 56 L32 44 L16 56 L22 36 L6 24 L26 24Z" fill="#E63946" stroke="#8B1E2A" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M32 18 L35 28 L45 28 L37 34 L40 44 L32 38 L24 44 L27 34 L19 28 L29 28Z" fill="#F4C542" stroke="#B8842F" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M28 54 L26 62 M32 54 V62 M36 54 L38 62" stroke="#F4C542" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  ao_dai: (
    <>
      <path d="M24 6 H40 L44 20 L40 28 L46 60 H34 L32 34 L30 60 H18 L24 28 L20 20Z" fill="#5BA9E0" stroke="#2A5F8C" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M32 6 V34" stroke="#2A5F8C" strokeWidth="2" />
      <path d="M24 6 Q32 14 40 6" fill="#fff" stroke="#2A5F8C" strokeWidth="2" />
      <circle cx="32" cy="22" r="2" fill="#F4C542" />
      <circle cx="32" cy="29" r="2" fill="#F4C542" />
    </>
  ),
  trong_truong: (
    <>
      <ellipse cx="32" cy="18" rx="22" ry="8" fill="#F1D6A0" stroke="#7A2230" strokeWidth="2.5" />
      <path d="M10 18 V42 Q32 54 54 42 V18 Q32 30 10 18Z" fill="#C0392B" stroke="#7A2230" strokeWidth="2.5" />
      <path d="M10 28 Q32 40 54 28" stroke="#F4C542" strokeWidth="3" fill="none" strokeDasharray="1 5" strokeLinecap="round" />
      <path d="M18 54 L12 62 M46 54 L52 62 M32 54 V62" stroke="#7A4A1F" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  canh_dieu: (
    <>
      <path d="M32 4 L56 30 L32 50 L8 30Z" fill="#F4A261" stroke="#9C4A1A" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M32 4 V50 M8 30 H56" stroke="#9C4A1A" strokeWidth="2" />
      <path d="M32 4 L56 30 L32 30Z" fill="#E76F51" />
      <path d="M32 50 Q24 56 32 60 Q40 64 34 58" stroke="#2A9D8F" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M28 56 L22 54 L26 60Z M36 61 L42 58 L38 64Z" fill="#E9C46A" />
    </>
  ),
  chiec_luoc: (
    <>
      <path d="M8 12 H56 V30 Q56 36 50 36 H14 Q8 36 8 30Z" fill="#E9B872" stroke="#8A5A1F" strokeWidth="2.5" strokeLinejoin="round" />
      {[13, 20, 27, 34, 41, 48].map((x) => (
        <rect key={x} x={x} y="34" width="4" height="24" rx="2" fill="#E9B872" stroke="#8A5A1F" strokeWidth="2" />
      ))}
      <circle cx="32" cy="22" r="3.5" fill="#E76F51" stroke="#8A5A1F" strokeWidth="1.5" />
    </>
  ),
};

export interface TntvVisualIconProps {
  iconKey: string;
  size?: TntvIconSize;
  /** Show the Vietnamese label under the icon (only for non-answer reveals) */
  showLabel?: boolean;
  /** Drop the framed badge and render the bare artwork */
  bare?: boolean;
  className?: string;
}

export const TntvVisualIcon: React.FC<TntvVisualIconProps> = ({
  iconKey,
  size = 'md',
  showLabel = false,
  bare = false,
  className = '',
}) => {
  const entry = TNTV_ICON_CATALOG[iconKey];
  const [failed, setFailed] = useState(false);

  if (!entry) return null;

  let art: React.ReactNode;
  if (entry.kind === 'custom' && CUSTOM_SVG[entry.key]) {
    art = (
      <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label={entry.label}>
        {CUSTOM_SVG[entry.key]}
      </svg>
    );
  } else if (entry.kind === 'twemoji' && entry.codepoint && !failed) {
    art = (
      <img
        src={`${import.meta.env.BASE_URL}tntv-icons/${entry.codepoint}.svg`}
        alt={entry.label}
        draggable={false}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    );
  } else {
    art = (
      <span
        role="img"
        aria-label={entry.label}
        className={`flex h-full w-full items-center justify-center leading-none ${EMOJI_SIZE[size]}`}
      >
        {entry.fallbackEmoji}
      </span>
    );
  }

  const frame = bare
    ? `${BOX[size].split(' ')[0]} ${BOX[size].split(' ')[1]}`
    : `${BOX[size]} bg-surface border-2 border-line rounded-card shadow-card`;

  return (
    <span className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <span className={`inline-flex shrink-0 items-center justify-center ${frame}`}>{art}</span>
      {showLabel && <span className="text-xs font-bold text-ink">{entry.label}</span>}
    </span>
  );
};

export default TntvVisualIcon;
