import React from 'react';
import {
  Ban,
  Flame,
  Heart,
  RefreshCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { ActiveColor, Card, CardValue } from '../shared/types';
import { getCardDisplayLabel } from '../shared/rules';

const COLOR_STYLES: Record<
  ActiveColor | 'wild',
  { bg: string; text: string; accent: string; name: string }
> = {
  crimson: {
    bg: 'bg-gradient-to-br from-[#D92D4A] to-[#9E162E]',
    text: 'text-[#C8233E]',
    accent: 'border-[#F29BA8]/35',
    name: 'Crimson',
  },
  amber: {
    bg: 'bg-gradient-to-br from-[#E69322] to-[#B5650B]',
    text: 'text-[#C97310]',
    accent: 'border-[#FAD393]/35',
    name: 'Amber Gold',
  },
  emerald: {
    bg: 'bg-gradient-to-br from-[#21966B] to-[#116143]',
    text: 'text-[#177854]',
    accent: 'border-[#8CE0BE]/35',
    name: 'Emerald',
  },
  cobalt: {
    bg: 'bg-gradient-to-br from-[#2B6CB8] to-[#164178]',
    text: 'text-[#1D5B9B]',
    accent: 'border-[#9AC4F8]/35',
    name: 'Cobalt',
  },
  wild: {
    bg: 'bg-gradient-to-br from-[#292233] via-[#1C1624] to-[#120E18]',
    text: 'text-[#1C1624]',
    accent: 'border-[#E6B873]/45',
    name: 'Wild',
  },
};

function renderCornerSymbol(value: CardValue): string {
  switch (value) {
    case 'skip':
      return '⊘';
    case 'reverse':
      return '⇄';
    case 'draw2':
      return '+2';
    case 'dare2':
      return '+2♥';
    case 'wild':
      return '✦';
    case 'wild_dare':
      return '♥';
    case 'wild_draw4_dare':
      return '+4♥';
    default:
      return value;
  }
}

function renderCenterArt(value: CardValue, size: 'sm' | 'md' | 'lg') {
  const iconCls =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-9 h-9' : 'w-7 h-7';
  const numCls =
    size === 'sm'
      ? 'text-2xl'
      : size === 'lg'
        ? 'text-4xl'
        : 'text-3xl';

  switch (value) {
    case 'skip':
      return <Ban className={iconCls} strokeWidth={2.4} />;
    case 'reverse':
      return <RefreshCw className={iconCls} strokeWidth={2.4} />;
    case 'draw2':
      return (
        <span className={`font-display font-bold tracking-tight ${numCls}`}>
          +2
        </span>
      );
    case 'dare2':
      return (
        <div className="flex flex-col items-center leading-none gap-0.5">
          <Heart className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill="currentColor" />
          <span className="text-xs font-bold tracking-wide uppercase">
            +2 Dare
          </span>
        </div>
      );
    case 'wild':
      return <Shuffle className={iconCls} strokeWidth={2.2} />;
    case 'wild_dare':
      return (
        <div className="flex flex-col items-center leading-none gap-0.5">
          <Sparkles className={size === 'sm' ? 'w-4 h-4' : 'w-6 h-6'} />
          <span className="text-[11px] font-bold tracking-wide uppercase">
            Dare
          </span>
        </div>
      );
    case 'wild_draw4_dare':
      return (
        <div className="flex flex-col items-center leading-none gap-0.5">
          <Flame className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill="currentColor" />
          <span className="text-[11px] font-bold tracking-wide uppercase">
            +4 Dare
          </span>
        </div>
      );
    default:
      return (
        <span className={`font-display font-bold tabular-nums ${numCls}`}>
          {value}
        </span>
      );
  }
}

interface UnoCardProps {
  card: Card;
  size?: 'sm' | 'md' | 'lg';
  playable?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
  className?: string;
}

export const UnoCard: React.FC<UnoCardProps> = ({
  card,
  size = 'md',
  playable = false,
  dimmed = false,
  onClick,
  className = '',
}) => {
  const palette = COLOR_STYLES[card.color];
  const corner = renderCornerSymbol(card.value);
  const label = `${palette.name} ${getCardDisplayLabel(card.value)}`;

  const sizeClasses =
    size === 'sm'
      ? 'w-16 h-24 p-1 rounded-lg'
      : size === 'lg'
        ? 'w-28 h-40 sm:w-32 sm:h-46 p-1.5 rounded-2xl'
        : 'w-20 h-30 sm:w-24 sm:h-36 p-1.5 rounded-xl';

  const interactiveClasses = onClick
    ? playable
      ? 'cursor-pointer ring-2 ring-[#E6B873] shadow-[0_12px_28px_rgba(230,184,115,0.32)]'
      : 'cursor-not-allowed'
    : '';

  const dimmedClasses = dimmed ? 'opacity-45 saturate-75' : 'opacity-100';

  const cardInner = (
    <div
      className={`relative w-full h-full rounded-[inherit] overflow-hidden flex items-center justify-center border ${palette.accent} ${palette.bg}`}
    >
      {/* Wild 4-color subtle quadrant accent */}
      {card.color === 'wild' && (
        <div
          aria-hidden="true"
          className="absolute inset-1.5 rounded-[inherit] opacity-35 pointer-events-none grid grid-cols-2 grid-rows-2 gap-1"
        >
          <div className="bg-[#D92D4A] rounded-tl-md" />
          <div className="bg-[#E69322] rounded-tr-md" />
          <div className="bg-[#21966B] rounded-bl-md" />
          <div className="bg-[#2B6CB8] rounded-br-md" />
        </div>
      )}

      {/* Top-left corner index */}
      <span className="absolute top-1.5 left-1.5 text-[11px] sm:text-xs font-bold leading-none text-[#FCF9F5] drop-shadow-sm tabular-nums">
        {corner}
      </span>

      {/* Bottom-right corner index */}
      <span className="absolute bottom-1.5 right-1.5 text-[11px] sm:text-xs font-bold leading-none text-[#FCF9F5] rotate-180 drop-shadow-sm tabular-nums">
        {corner}
      </span>

      {/* Central tilted medallion */}
      <div
        className={`relative z-10 flex items-center justify-center rounded-full bg-[#FCF9F5] shadow-inner ${
          size === 'sm'
            ? 'w-11 h-14'
            : size === 'lg'
              ? 'w-20 h-26 sm:w-22 sm:h-28'
              : 'w-14 h-20 sm:w-16 sm:h-22'
        } -rotate-12`}
      >
        <div className={`rotate-12 ${palette.text} flex items-center justify-center`}>
          {renderCenterArt(card.value, size)}
        </div>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <motion.button
        type="button"
        onClick={onClick}
        disabled={!playable}
        aria-label={label}
        animate={playable ? { y: -6 } : { y: 0 }}
        whileHover={
          playable ? { y: -16, scale: 1.05, rotate: -1.5 } : undefined
        }
        whileTap={playable ? { scale: 0.96, y: -4 } : undefined}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className={`relative select-none bg-[#FCF9F5] shadow-[0_8px_20px_rgba(0,0,0,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B873] ${sizeClasses} ${interactiveClasses} ${dimmedClasses} ${className}`}
      >
        {cardInner}
      </motion.button>
    );
  }

  return (
    <div
      aria-label={label}
      className={`relative select-none bg-[#FCF9F5] shadow-[0_8px_20px_rgba(0,0,0,0.45)] ${sizeClasses} ${dimmedClasses} ${className}`}
    >
      {cardInner}
    </div>
  );
};

interface UnoCardBackProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
}

export const UnoCardBack: React.FC<UnoCardBackProps> = ({
  size = 'md',
  className = '',
  onClick,
  disabled = false,
  label = 'Card back',
}) => {
  const sizeClasses =
    size === 'xs'
      ? 'w-9 h-13 p-0.5 rounded-md'
      : size === 'sm'
        ? 'w-14 h-20 p-1 rounded-lg'
        : size === 'lg'
          ? 'w-28 h-40 sm:w-32 sm:h-46 p-1.5 rounded-2xl'
          : 'w-20 h-30 sm:w-24 sm:h-36 p-1.5 rounded-xl';

  const backInner = (
    <div className="relative w-full h-full rounded-[inherit] overflow-hidden bg-[#24101A] border border-[#E6B873]/40 flex items-center justify-center">
      <div
        aria-hidden="true"
        className="absolute inset-1 rounded-[inherit] border border-[#E6B873]/30 pointer-events-none"
      />
      <div className="flex flex-col items-center justify-center text-[#E6B873]">
        <Heart
          className={
            size === 'xs'
              ? 'w-3.5 h-3.5'
              : size === 'sm'
                ? 'w-5 h-5'
                : 'w-7 h-7'
          }
          strokeWidth={1.75}
        />
        {size !== 'xs' && (
          <span className="mt-1 font-display text-[10px] tracking-widest uppercase text-[#E6B873]/90">
            Dare
          </span>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <motion.button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        whileHover={!disabled ? { y: -6, scale: 1.03 } : undefined}
        whileTap={!disabled ? { scale: 0.94 } : undefined}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className={`relative select-none bg-[#FCF9F5] shadow-[0_8px_20px_rgba(0,0,0,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B873] ${
          !disabled ? 'cursor-pointer' : 'cursor-default'
        } ${sizeClasses} ${className}`}
      >
        {backInner}
      </motion.button>
    );
  }

  return (
    <div
      aria-label={label}
      className={`relative select-none bg-[#FCF9F5] shadow-[0_8px_20px_rgba(0,0,0,0.45)] ${sizeClasses} ${className}`}
    >
      {backInner}
    </div>
  );
};
