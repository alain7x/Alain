import React from 'react';
import { Heart } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

const AMBIENT_MOTES = [
  { id: 1, left: '8%', top: '78%', size: 14, duration: 13, delay: 0 },
  { id: 2, left: '22%', top: '86%', size: 10, duration: 16, delay: 2.5 },
  { id: 3, left: '42%', top: '82%', size: 12, duration: 14, delay: 1.2 },
  { id: 4, left: '66%', top: '88%', size: 15, duration: 17, delay: 3.4 },
  { id: 5, left: '81%', top: '76%', size: 11, duration: 15, delay: 0.8 },
  { id: 6, left: '92%', top: '84%', size: 13, duration: 12, delay: 2.1 },
];

export const AmbientBackdrop: React.FC<{ intensity?: 'soft' | 'play' }> = ({
  intensity = 'soft',
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Candlelit radial warmth orbs */}
      <motion.div
        animate={{
          scale: [1, 1.08, 1],
          opacity: intensity === 'soft' ? [0.22, 0.32, 0.22] : [0.16, 0.24, 0.16],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#C8233E]/30 blur-3xl"
      />
      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          opacity: intensity === 'soft' ? [0.18, 0.28, 0.18] : [0.14, 0.22, 0.14],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 1.5,
        }}
        className="absolute -bottom-24 -right-24 w-[28rem] h-[28rem] rounded-full bg-[#E6B873]/25 blur-3xl"
      />

      {/* Slow rising velvet heart motes */}
      {AMBIENT_MOTES.map((mote) => (
        <motion.div
          key={mote.id}
          style={{ left: mote.left, top: mote.top }}
          initial={{ y: 0, opacity: 0, rotate: -8 }}
          animate={{
            y: [-10, -240, -440],
            x: [0, mote.id % 2 === 0 ? 18 : -18, 0],
            opacity: [0, 0.24, 0],
            rotate: [-8, 10, -6],
          }}
          transition={{
            duration: mote.duration,
            repeat: Infinity,
            delay: mote.delay,
            ease: 'easeInOut',
          }}
          className="absolute text-[#E6B873]/70"
        >
          <Heart
            style={{ width: mote.size, height: mote.size }}
            fill="currentColor"
          />
        </motion.div>
      ))}
    </div>
  );
};

export interface HeartBurstEvent {
  id: number;
  label?: string;
  emoji?: string;
}

const BURST_PARTICLES = [
  { dx: -70, dy: -160, scale: 1.1, delay: 0, color: 'text-[#E6B873]' },
  { dx: -25, dy: -210, scale: 1.35, delay: 0.06, color: 'text-[#F26B7A]' },
  { dx: 18, dy: -185, scale: 0.95, delay: 0.1, color: 'text-[#E6B873]' },
  { dx: 64, dy: -155, scale: 1.2, delay: 0.04, color: 'text-[#F26B7A]' },
  { dx: -42, dy: -130, scale: 0.85, delay: 0.14, color: 'text-[#F9B4BF]' },
  { dx: 44, dy: -225, scale: 1.05, delay: 0.12, color: 'text-[#E6B873]' },
];

export const FloatingHeartBurst: React.FC<{ burst: HeartBurstEvent | null }> = ({
  burst,
}) => {
  return (
    <AnimatePresence>
      {burst && (
        <div
          key={burst.id}
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-28 z-40 flex items-center justify-center"
        >
          <div className="relative">
            {BURST_PARTICLES.map((p, idx) => (
              <motion.div
                key={idx}
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                animate={{
                  x: p.dx,
                  y: p.dy,
                  opacity: [0, 1, 1, 0],
                  scale: [0.4, p.scale, p.scale * 0.9],
                  rotate: [0, p.dx > 0 ? 18 : -18],
                }}
                transition={{
                  duration: 1.45,
                  delay: p.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`absolute ${p.color}`}
              >
                {burst.emoji ? (
                  <span className="text-2xl leading-none select-none drop-shadow">
                    {burst.emoji}
                  </span>
                ) : (
                  <Heart className="w-6 h-6 drop-shadow" fill="currentColor" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
