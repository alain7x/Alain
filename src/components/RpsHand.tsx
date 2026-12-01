import React from 'react';
import { motion } from 'motion/react';
import type { RpsChoice } from '../shared/types';

interface RpsHandSvgProps {
  choice: RpsChoice;
  className?: string;
}

export const RpsHandSvg: React.FC<RpsHandSvgProps> = ({
  choice,
  className = 'w-14 h-14',
}) => {
  if (choice === 'stone') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        {/* Closed Fist (Stone) */}
        <path
          d="M17 28C17 22.5 20.5 19 25 19C26.2 19 27.3 19.3 28.2 19.8C29.1 18.4 30.7 17.5 32.5 17.5C34.2 17.5 35.7 18.3 36.6 19.6C37.6 18.9 38.8 18.5 40 18.5C43.6 18.5 46.5 21.4 46.5 25V36.5C46.5 44.5 40.3 50.5 32 50.5C23.5 50.5 17 44.5 17 36.5V28Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Knuckle creases */}
        <path
          d="M23.5 20V29.5M31 18.5V29.5M38.5 19.5V29.5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Curled thumb across fist */}
        <path
          d="M21 31.5H34.5C36.7 31.5 38.5 33.2 38.5 35.3C38.5 37.4 36.7 39 34.5 39H26.5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (choice === 'paper') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        {/* Open 5-Finger Hand (Paper) */}
        <path
          d="M20 34V17.5C20 15.6 21.5 14 23.4 14C25.3 14 26.8 15.6 26.8 17.5V29M26.8 29V13.5C26.8 11.5 28.4 10 30.3 10C32.2 10 33.8 11.5 33.8 13.5V29M33.8 29V15.5C33.8 13.6 35.3 12 37.2 12C39.1 12 40.6 13.6 40.6 15.5V30.5M40.6 30.5V21C40.6 19.2 42.1 17.8 43.9 17.8C45.7 17.8 47.2 19.2 47.2 21V38.5C47.2 46.8 40.8 53 32.5 53C25.5 53 20.5 48.8 18.2 42.5L13.5 32.5C12.7 30.8 13.4 28.8 15.1 28C16.7 27.3 18.6 28 19.5 29.6L20 30.8"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Scissor (Peace / Two-Finger Cut)
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Index + Middle V-fingers + curled fingers */}
      <path
        d="M24 31L18.5 14.2C17.9 12.3 19 10.3 20.9 9.7C22.8 9.1 24.8 10.2 25.4 12.1L31.2 29.5L36.8 12.1C37.4 10.2 39.4 9.1 41.3 9.7C43.2 10.3 44.3 12.3 43.7 14.2L38.2 31.2C42.2 31.6 45 34.8 45 38.8V41.5C45 48.2 39.5 53 32 53C24.5 53 19 48.2 19 41.5V36.5C19 33.4 21.1 31.3 24 31Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Curled ring/pinky + thumb */}
      <path
        d="M25.5 37.5H34.5C36.4 37.5 37.8 38.9 37.8 40.7C37.8 42.5 36.4 43.9 34.5 43.9H28"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M36.5 32.5C38.6 32.5 40.2 34 40.2 36"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
};

interface AnimatedClashHandProps {
  choice: RpsChoice;
  side: 'left' | 'right';
  shaking: boolean;
  outcome?: 'win' | 'lose' | 'tie' | 'idle';
  accentClass: string;
}

export const AnimatedClashHand: React.FC<AnimatedClashHandProps> = ({
  choice,
  side,
  shaking,
  outcome = 'idle',
  accentClass,
}) => {
  const dir = side === 'left' ? 1 : -1;

  return (
    <motion.div
      animate={
        shaking
          ? {
              y: [0, -18, 0, -18, 0, -18, 0],
              rotate: [0, -12 * dir, 0, -12 * dir, 0, -12 * dir, 0],
              scale: [1, 1.04, 1, 1.04, 1, 1.06, 1],
            }
          : outcome === 'win'
            ? {
                y: [0, -8, 0],
                scale: [1.14, 1.18, 1.12],
                rotate: [0, 6 * dir, 0],
              }
            : outcome === 'lose'
              ? {
                  y: 4,
                  scale: 0.94,
                  rotate: -8 * dir,
                  opacity: 0.85,
                }
              : {
                  y: 0,
                  scale: 1,
                  rotate: 0,
                  opacity: 1,
                }
      }
      transition={
        shaking
          ? { duration: 1.05, ease: 'easeInOut' }
          : outcome === 'win'
            ? { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
            : { type: 'spring', stiffness: 320, damping: 20 }
      }
      style={{ transformOrigin: 'center bottom' }}
      className="flex items-center justify-center"
    >
      <div style={{ transform: `scaleX(${dir})` }}>
        <RpsHandSvg
          choice={shaking ? 'stone' : choice}
          className={`w-16 h-16 sm:w-20 sm:h-20 ${accentClass}`}
        />
      </div>
    </motion.div>
  );
};
