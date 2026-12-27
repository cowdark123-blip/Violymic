import React from 'react';
import type { CountingItemType, PositionGridIcon, ScaleItemType } from '../types';

export type AnyVectorIcon = CountingItemType | ScaleItemType | PositionGridIcon;

export const ICON_VI_NAMES: Record<AnyVectorIcon, string> = {
  apple: 'quả táo',
  star: 'ngôi sao',
  candy: 'viên kẹo',
  flower: 'bông hoa',
  balloon: 'quả bóng bay',
  fish: 'con cá',
  melon: 'quả dưa hấu',
  pear: 'quả lê',
  box: 'hộp quà',
  ball: 'quả bóng',
  book: 'quyển sách',
  cat: 'con mèo',
  bird: 'chú chim',
  car: 'chiếc ô tô',
};

interface VectorIconProps {
  name: AnyVectorIcon;
  x?: number;
  y?: number;
  scale?: number;
  opacity?: number;
}

const INK = 'var(--color-ink)';

/**
 * Pure flat editorial pastel vector icon centered at (0, 0) in a ~36x36 coordinate box.
 * Designed for crisp rendering on screen and A4 print with zero emoji dependency.
 */
export const VectorIcon: React.FC<VectorIconProps> = ({
  name,
  x = 0,
  y = 0,
  scale = 1,
  opacity = 1,
}) => {
  const renderShape = () => {
    switch (name) {
      case 'apple':
        return (
          <>
            <path
              d="M0,-10 C-6,-15 -14,-11 -14,-2 C-14,7 -8,14 -3,14 C-1,14 0,13 0,13 C0,13 1,14 3,14 C8,14 14,7 14,-2 C14,-11 6,-15 0,-10 Z"
              fill="var(--color-peach)"
              stroke={INK}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            <path
              d="M-8,-5 C-9,-2 -9,1 -7,3"
              fill="none"
              stroke="var(--color-surface-elevated)"
              strokeWidth={2}
              strokeLinecap="round"
              opacity={0.7}
            />
            <path
              d="M0,-10 C0,-14 2,-16 4,-17"
              fill="none"
              stroke={INK}
              strokeWidth={2}
              strokeLinecap="round"
            />
            <path
              d="M2,-13 C6,-17 11,-15 11,-11 C7,-9 4,-10 2,-13 Z"
              fill="var(--color-mint)"
              stroke={INK}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          </>
        );

      case 'star':
        return (
          <path
            d="M0,-15 L4.3,-5.4 L14.8,-4.2 L7,2.9 L9.1,13.2 L0,8.1 L-9.1,13.2 L-7,2.9 L-14.8,-4.2 L-4.3,-5.4 Z"
            fill="var(--color-honey)"
            stroke={INK}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        );

      case 'candy':
        return (
          <>
            <path
              d="M-10,0 L-16,-7 L-15,0 L-16,7 Z"
              fill="var(--color-berry-soft)"
              stroke={INK}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
            <path
              d="M10,0 L16,-7 L15,0 L16,7 Z"
              fill="var(--color-berry-soft)"
              stroke={INK}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
            <ellipse
              cx={0}
              cy={0}
              rx={10.5}
              ry={8.5}
              fill="var(--color-berry)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <path
              d="M-5,-7.5 C-2,-2 -2,2 -5,7.5 M2,-8 C5,-2 5,2 2,8"
              fill="none"
              stroke="var(--color-surface-elevated)"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          </>
        );

      case 'flower':
        return (
          <>
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse
                key={deg}
                cx={0}
                cy={-9}
                rx={4.5}
                ry={6.5}
                transform={`rotate(${deg})`}
                fill="var(--color-peach-soft)"
                stroke={INK}
                strokeWidth={1.5}
              />
            ))}
            <circle
              cx={0}
              cy={0}
              r={5.5}
              fill="var(--color-honey)"
              stroke={INK}
              strokeWidth={1.7}
            />
          </>
        );

      case 'balloon':
        return (
          <>
            <path
              d="M0,10 C-2,13 2,15 0,18"
              fill="none"
              stroke={INK}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
            <path
              d="M-2.5,10 L2.5,10 L0,7 Z"
              fill="var(--color-sky)"
              stroke={INK}
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
            <ellipse
              cx={0}
              cy={-3}
              rx={11}
              ry={12.5}
              fill="var(--color-sky)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <path
              d="M-5.5,-8 C-6.5,-5 -6.5,-2 -5,0"
              fill="none"
              stroke="var(--color-surface-elevated)"
              strokeWidth={2}
              strokeLinecap="round"
              opacity={0.75}
            />
          </>
        );

      case 'fish':
        return (
          <>
            <path
              d="M7,0 L16,-7 L14,0 L16,7 Z"
              fill="var(--color-sky-soft)"
              stroke={INK}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
            <path
              d="M-15,0 C-11,-9 2,-10 9,0 C2,10 -11,9 -15,0 Z"
              fill="var(--color-mint)"
              stroke={INK}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            <path
              d="M-3,-7.5 C0,-2 0,2 -3,7.5"
              fill="none"
              stroke="var(--color-mint-strong)"
              strokeWidth={1.8}
              strokeLinecap="round"
            />
            <circle cx={-8} cy={-1.5} r={2} fill={INK} />
            <circle cx={-8.6} cy={-2.1} r={0.7} fill="var(--color-surface-elevated)" />
          </>
        );

      case 'melon':
        return (
          <>
            <circle
              cx={0}
              cy={1}
              r={13.5}
              fill="var(--color-mint)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <path
              d="M-6,-11 C-9,-3 -9,5 -5,13 M0,-12.5 C-1,-3 -1,5 0,14.5 M6,-11 C9,-3 9,5 5,13"
              fill="none"
              stroke="var(--color-mint-strong)"
              strokeWidth={2}
              strokeLinecap="round"
            />
            <path
              d="M0,-12.5 C0,-15.5 3,-16.5 5,-16"
              fill="none"
              stroke={INK}
              strokeWidth={1.8}
              strokeLinecap="round"
            />
          </>
        );

      case 'pear':
        return (
          <>
            <path
              d="M0,-12 C4,-12 5,-7 6,-3 C10,1 12,5 10,10 C8,14 4,15 0,15 C-4,15 -8,14 -10,10 C-12,5 -10,1 -6,-3 C-5,-7 -4,-12 0,-12 Z"
              fill="var(--color-honey)"
              stroke={INK}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            <path
              d="M0,-12 L1,-16"
              fill="none"
              stroke={INK}
              strokeWidth={1.8}
              strokeLinecap="round"
            />
            <path
              d="M1,-14 C5,-17 9,-15 8,-12 C5,-11 3,-12 1,-14 Z"
              fill="var(--color-mint)"
              stroke={INK}
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          </>
        );

      case 'box':
        return (
          <>
            <rect
              x={-12}
              y={-7}
              width={24}
              height={20}
              rx={3}
              fill="var(--color-honey-soft)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <rect
              x={-14}
              y={-12}
              width={28}
              height={6}
              rx={2}
              fill="var(--color-peach)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <rect
              x={-3}
              y={-12}
              width={6}
              height={25}
              fill="var(--color-peach-soft)"
              stroke={INK}
              strokeWidth={1.4}
            />
            <path
              d="M0,-12 C-4,-17 -9,-16 -6,-12 M0,-12 C4,-17 9,-16 6,-12"
              fill="none"
              stroke={INK}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          </>
        );

      case 'ball':
        return (
          <>
            <circle
              cx={0}
              cy={0}
              r={13}
              fill="var(--color-sky-soft)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <path
              d="M-11,-6 C-3,-2 3,-2 11,-6 M-11,6 C-3,2 3,2 11,6 M0,-13 L0,13"
              fill="none"
              stroke="var(--color-sky-strong)"
              strokeWidth={1.8}
              strokeLinecap="round"
            />
          </>
        );

      case 'book':
        return (
          <>
            <rect
              x={-12}
              y={-13}
              width={24}
              height={26}
              rx={3}
              fill="var(--color-sky)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <rect
              x={-12}
              y={-13}
              width={5}
              height={26}
              rx={2}
              fill="var(--color-sky-strong)"
              stroke={INK}
              strokeWidth={1.6}
            />
            <rect
              x={-4}
              y={-7}
              width={12}
              height={7}
              rx={1.5}
              fill="var(--color-surface-elevated)"
              stroke={INK}
              strokeWidth={1.4}
            />
            <line
              x1={-4}
              y1={5}
              x2={8}
              y2={5}
              stroke="var(--color-surface-elevated)"
              strokeWidth={1.8}
              strokeLinecap="round"
            />
          </>
        );

      case 'cat':
        return (
          <>
            <path
              d="M-11,-5 L-12,-15 L-4,-10 Z M11,-5 L12,-15 L4,-10 Z"
              fill="var(--color-honey)"
              stroke={INK}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            <ellipse
              cx={0}
              cy={2}
              rx={12.5}
              ry={11}
              fill="var(--color-honey-soft)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <circle cx={-4.5} cy={0} r={1.8} fill={INK} />
            <circle cx={4.5} cy={0} r={1.8} fill={INK} />
            <polygon points="0,2 -2,4.5 2,4.5" fill="var(--color-peach)" />
            <path
              d="M-3,6.5 Q0,8.5 3,6.5"
              fill="none"
              stroke={INK}
              strokeWidth={1.4}
              strokeLinecap="round"
            />
            <path
              d="M-15,2 L-9,3 M-15,6 L-9,5.5 M15,2 L9,3 M15,6 L9,5.5"
              stroke={INK}
              strokeWidth={1.3}
              strokeLinecap="round"
            />
          </>
        );

      case 'bird':
        return (
          <>
            <path
              d="M-12,2 C-12,-8 -4,-13 4,-10 C10,-8 12,-2 11,4 C10,10 2,13 -6,11 C-10,10 -12,6 -12,2 Z"
              fill="var(--color-sky)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <path
              d="M11,-2 L16,0 L11,3 Z"
              fill="var(--color-honey)"
              stroke={INK}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            <path
              d="M-4,1 C1,-2 5,1 3,6 C0,8 -4,6 -4,1 Z"
              fill="var(--color-sky-soft)"
              stroke={INK}
              strokeWidth={1.5}
            />
            <circle cx={5} cy={-3.5} r={1.8} fill={INK} />
            <path
              d="M-12,3 L-16,0 L-15,5 Z"
              fill="var(--color-sky-strong)"
              stroke={INK}
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          </>
        );

      case 'car':
        return (
          <>
            <path
              d="M-10,0 L-7,-9 L6,-9 L10,0 Z"
              fill="var(--color-sky-soft)"
              stroke={INK}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            <rect
              x={-15}
              y={-1}
              width={30}
              height={10}
              rx={4}
              fill="var(--color-peach)"
              stroke={INK}
              strokeWidth={1.8}
            />
            <circle cx={-8} cy={10} r={4} fill="var(--color-ink)" />
            <circle cx={-8} cy={10} r={1.6} fill="var(--color-surface-elevated)" />
            <circle cx={8} cy={10} r={4} fill="var(--color-ink)" />
            <circle cx={8} cy={10} r={1.6} fill="var(--color-surface-elevated)" />
          </>
        );
    }
  };

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={opacity}>
      {renderShape()}
    </g>
  );
};
