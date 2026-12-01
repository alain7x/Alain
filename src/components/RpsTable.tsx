import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Heart,
  MessageCircle,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LiveVoiceState } from '../hooks/useVoiceChat';
import type { ClientGameState, RpsChoice, RpsEdition } from '../shared/types';
import {
  AmbientBackdrop,
  FloatingHeartBurst,
  type HeartBurstEvent,
} from './AmbientBackdrop';
import {
  CoupleTimerControl,
  CoupleWhispersBody,
  LiveVoiceHudControl,
  VoiceMicButton,
  type SendChatFn,
} from './CoupleHudControls';
import { AnimatedClashHand, RpsHandSvg } from './RpsHand';

const QUICK_REACTIONS = [
  'Bold throw!',
  'Blushing',
  'You’re cute',
  'No mercy',
  'I dare you',
  'Sending a kiss',
];

const CHOICE_META: Record<
  RpsChoice,
  {
    label: string;
    beats: string;
    accent: string;
    ring: string;
    bg: string;
  }
> = {
  stone: {
    label: 'Stone',
    beats: 'Crushes Scissor',
    accent: 'text-[#F29BA8]',
    ring: 'border-[#D92D4A]/55 shadow-[0_10px_28px_rgba(217,45,74,0.22)]',
    bg: 'from-[#3D1422] to-[#1D0B12]',
  },
  paper: {
    label: 'Paper',
    beats: 'Wraps Stone',
    accent: 'text-[#E6B873]',
    ring: 'border-[#E6B873]/55 shadow-[0_10px_28px_rgba(230,184,115,0.2)]',
    bg: 'from-[#332111] to-[#1A100A]',
  },
  scissor: {
    label: 'Scissor',
    beats: 'Cuts Paper',
    accent: 'text-[#6FE0B4]',
    ring: 'border-[#21966B]/55 shadow-[0_10px_28px_rgba(33,150,107,0.2)]',
    bg: 'from-[#112E24] to-[#0A1813]',
  },
};

const EDITION_LABELS: Record<RpsEdition, string> = {
  cute_romantic: 'Cute & Romantic Edition',
  dark_night: 'Dark Night Edition',
  both: 'Cute & Dark Mix',
};

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface RpsTableProps {
  game: ClientGameState;
  liveVoice: LiveVoiceState;
  needsPrivacyCurtain: boolean;
  onRevealPrivacyCurtain: () => void;
  onPickChoice: (choice: RpsChoice) => void;
  onNextThrow: () => void;
  onSelectDare: (params: { dareId?: string; customText?: string }) => void;
  onShuffleDareOptions: () => void;
  onSubmitDareDone: () => void;
  onDeclineDare: (reason?: string) => void;
  onVerifyDare: (approved: boolean) => void;
  onSendChat: SendChatFn;
  onLeaveTable: () => void;
  errorMsg: string | null;
}

export const RpsTable: React.FC<RpsTableProps> = ({
  game,
  liveVoice,
  needsPrivacyCurtain,
  onRevealPrivacyCurtain,
  onPickChoice,
  onNextThrow,
  onSelectDare,
  onShuffleDareOptions,
  onSubmitDareDone,
  onDeclineDare,
  onVerifyDare,
  onSendChat,
  errorMsg,
}) => {
  const rps = game.rps;
  const [customDareDraft, setCustomDareDraft] = useState('');
  const [desktopChatOpen, setDesktopChatOpen] = useState(
    game.mode === 'online'
  );
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toastReaction, setToastReaction] = useState<{
    id: string;
    sender: string;
    text: string;
  } | null>(null);
  const [heartBurst, setHeartBurst] = useState<HeartBurstEvent | null>(null);
  const [dareSeconds, setDareSeconds] = useState(0);
  const [skipReasonOpen, setSkipReasonOpen] = useState(false);
  const [skipReasonText, setSkipReasonText] = useState('');
  const [clashPhase, setClashPhase] = useState<'idle' | 'shaking' | 'revealed' | 'done'>('idle');

  const lastSeenMsgId = useRef<string | null>(null);
  const animatedThrowRef = useRef<number | null>(null);
  const prevTotalDaresRef = useRef<number>(
    game.you.daresCompleted + (game.partner?.daresCompleted ?? 0)
  );

  const activeDare = rps?.activeDare ?? game.activeDare;
  const totalDaresTonight =
    game.you.daresCompleted + (game.partner?.daresCompleted ?? 0);

  const isPicking = rps?.rpsPhase === 'PICKING';
  const isTie = rps?.rpsPhase === 'REVEAL_TIE';
  const youWonThrow = rps?.throwWinnerId === game.you.id;
  const bothRevealed = Boolean(rps?.yourChoice && rps?.partnerChoice);

  // Trigger 3-beat hand shake + clash reveal animation once both partners throw
  useEffect(() => {
    if (!rps) return;
    if (rps.rpsPhase === 'PICKING') {
      setClashPhase('idle');
      return;
    }
    if (bothRevealed && animatedThrowRef.current !== rps.throwNumber) {
      animatedThrowRef.current = rps.throwNumber;
      setClashPhase('shaking');
      const t1 = window.setTimeout(() => setClashPhase('revealed'), 980);
      const t2 = window.setTimeout(() => setClashPhase('done'), 1950);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [rps?.throwNumber, rps?.rpsPhase, bothRevealed]);

  const triggerHeartBurst = (emoji?: string) => {
    setHeartBurst({ id: Date.now(), emoji });
  };

  useEffect(() => {
    if (totalDaresTonight > prevTotalDaresRef.current) {
      triggerHeartBurst();
    }
    prevTotalDaresRef.current = totalDaresTonight;
  }, [totalDaresTonight]);

  useEffect(() => {
    setSkipReasonOpen(false);
    setSkipReasonText('');
    if (activeDare?.status !== 'AWAITING_EXECUTION') {
      setDareSeconds(0);
      return;
    }
    setDareSeconds(0);
    const interval = window.setInterval(() => {
      setDareSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeDare?.id, activeDare?.status]);

  useEffect(() => {
    const latest = game.messages[game.messages.length - 1];
    if (!latest || latest.id === lastSeenMsgId.current) return;
    lastSeenMsgId.current = latest.id;

    if (latest.senderId !== game.you.id && !desktopChatOpen && !mobileChatOpen) {
      setUnreadCount((c) => c + 1);
    }

    if (
      (latest.kind === 'reaction' || latest.kind === 'voice' || latest.emoji) &&
      latest.senderId !== game.you.id
    ) {
      setToastReaction({
        id: latest.id,
        sender: latest.senderName,
        text: latest.kind === 'voice' ? 'Sent a voice note' : latest.text,
      });
      triggerHeartBurst(latest.emoji);
      const timer = setTimeout(() => setToastReaction(null), 3400);
      return () => clearTimeout(timer);
    }
  }, [game.messages, game.you.id, desktopChatOpen, mobileChatOpen]);

  const handleSendHeartLove = () => {
    triggerHeartBurst();
    onSendChat('Sending a kiss', 'reaction');
  };

  if (!rps) return null;

  const isShaking = clashPhase === 'shaking';
  const showDareModal = Boolean(activeDare) && clashPhase === 'done';

  return (
    <div className="relative flex-1 flex overflow-hidden bg-[radial-gradient(ellipse_at_center,_#371724_0%,_#180B11_70%,_#10070B_100%)]">
      {/* Subtle felt texture overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 mix-blend-soft-light"
      >
        <img
          src="/src/assets/images/couple_table_felt_1796139617166.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>

      <AmbientBackdrop intensity="play" />
      <FloatingHeartBurst burst={heartBurst} />

      <div className="relative z-10 flex-1 flex flex-col justify-between px-4 sm:px-6 py-4 max-w-5xl mx-auto w-full min-w-0">
        {/* TOP: Partner HUD */}
        <section aria-label="Partner zone" className="flex flex-col items-center gap-2.5">
          <div className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#140B10]/80 border border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm sm:text-base text-[#FCF9F5] truncate">
                    {game.partner?.name ?? 'Partner'}
                  </span>
                  {game.mode === 'online' && game.partner && (
                    <span className="text-xs text-[#B79D93] whitespace-nowrap">
                      · {game.partner.connected ? 'Online' : 'Reconnecting'}
                    </span>
                  )}
                  {isPicking && (
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        rps.partnerHasPicked ? 'text-[#6FE0B4]' : 'text-[#E6B873]'
                      }`}
                    >
                      · {rps.partnerHasPicked ? 'Locked in!' : 'Choosing...'}
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#B79D93] tabular-nums">
                  Score {game.partner?.score ?? 0} · {game.partner?.daresCompleted ?? 0} dares done
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <CoupleTimerControl variant="hud" defaultSeconds={30} />

              <LiveVoiceHudControl
                liveVoice={liveVoice}
                partnerName={game.partner?.name ?? 'Partner'}
              />

              <VoiceMicButton
                label="Voice Note"
                onSendVoice={(audioDataUrl, audioDurationSec) => {
                  triggerHeartBurst();
                  onSendChat('Voice Note', 'voice', {
                    audioDataUrl,
                    audioDurationSec,
                  });
                }}
              />

              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleSendHeartLove}
                aria-label="Send love reaction"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F9B4BF] bg-[#2B1520] hover:bg-[#3A1B2B] border border-[#F26B7A]/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 text-[#F26B7A]" fill="currentColor" />
                <span className="hidden sm:inline">Kiss</span>
              </motion.button>

              <button
                type="button"
                onClick={() => {
                  setUnreadCount(0);
                  if (window.innerWidth >= 1024) {
                    setDesktopChatOpen((v) => !v);
                  } else {
                    setMobileChatOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E6B873] bg-[#24161D] hover:bg-[#321E28] border border-[#E6B873]/30 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Chat</span>
                {unreadCount > 0 && (
                  <span className="font-mono text-[11px] font-bold text-[#FCF9F5]">
                    · {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* CENTER: Stone Paper Scissor Duel Arena */}
        <section
          aria-label="Stone Paper Scissor Arena"
          className="my-4 flex flex-col items-center justify-center gap-5"
        >
          <AnimatePresence>
            {toastReaction && (
              <motion.div
                key={toastReaction.id}
                initial={{ opacity: 0, y: 12, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#2B1721]/95 border border-[#E6B873]/50 text-xs sm:text-sm text-[#FCF9F5] shadow-xl"
              >
                <Heart className="w-3.5 h-3.5 text-[#F26B7A]" fill="currentColor" />
                <span>
                  <span className="font-semibold text-[#E6B873]">
                    {toastReaction.sender}:
                  </span>{' '}
                  {toastReaction.text}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="text-center space-y-1">
            <div className="text-xs font-medium text-[#E6B873] tabular-nums">
              Throw #{rps.throwNumber} · {EDITION_LABELS[game.rpsEdition]}
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#FCF9F5]">
              {isPicking
                ? rps.yourChoice
                  ? `Locked in ${CHOICE_META[rps.yourChoice].label}!`
                  : 'Choose Your Secret Hand'
                : isShaking
                  ? 'Stone... Paper... Scissor... SHOOT!'
                  : isTie
                    ? 'Tie Throw — Both Matched!'
                    : youWonThrow
                      ? `${game.partner?.name ?? 'Partner'} Lost — Gets the Dare!`
                      : 'You Lost — You Get the Dare!'}
            </h1>
          </div>

          {/* Duel Face-Off Cards with Animated Hands */}
          <div className="w-full max-w-2xl grid grid-cols-2 gap-4 sm:gap-6 items-stretch">
            {/* Your Duel Hand */}
            <motion.div
              key={`you-${rps.throwNumber}-${rps.yourChoice ?? 'none'}-${isShaking}`}
              initial={{ opacity: 0.85, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-5 sm:p-6 rounded-2xl bg-[#140B10]/85 border flex flex-col items-center justify-center text-center gap-2 min-h-[175px] ${
                !isShaking && rps.throwWinnerId === game.you.id
                  ? 'border-[#E6B873] shadow-[0_0_28px_rgba(230,184,115,0.25)]'
                  : !isShaking && bothRevealed && !isTie && !youWonThrow
                    ? 'border-[#C8233E]/60 shadow-[0_0_24px_rgba(200,35,62,0.18)]'
                    : rps.yourChoice
                      ? 'border-[#E6B873]/40'
                      : 'border-white/10'
              }`}
            >
              <span className="text-xs font-medium text-[#B79D93]">
                {game.you.name} (You)
              </span>
              {rps.yourChoice ? (
                (() => {
                  const meta = CHOICE_META[rps.yourChoice];
                  const handOutcome = isShaking
                    ? 'idle'
                    : !bothRevealed
                      ? 'idle'
                      : isTie
                        ? 'tie'
                        : youWonThrow
                          ? 'win'
                          : 'lose';
                  return (
                    <>
                      <AnimatedClashHand
                        choice={rps.yourChoice}
                        side="left"
                        shaking={isShaking}
                        outcome={handOutcome}
                        accentClass={isShaking ? 'text-[#E6B873]' : meta.accent}
                      />
                      <div className="font-display text-lg sm:text-xl font-bold text-[#FCF9F5]">
                        {isShaking ? 'Ready...' : meta.label}
                      </div>
                      {!isShaking && bothRevealed && !isTie && (
                        <span
                          className={`text-[11px] font-semibold ${
                            youWonThrow ? 'text-[#E6B873]' : 'text-[#F9B4BF]'
                          }`}
                        >
                          {youWonThrow ? 'Winner · Picks Dare' : 'Loser · Gets Dare'}
                        </span>
                      )}
                    </>
                  );
                })()
              ) : (
                <>
                  <div className="w-16 h-16 rounded-2xl bg-[#1F1219] border border-dashed border-white/20 flex items-center justify-center text-[#9D857C]">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div className="text-xs text-[#9D857C]">Pick hand below</div>
                </>
              )}
            </motion.div>

            {/* Partner Duel Hand */}
            <motion.div
              key={`partner-${rps.throwNumber}-${rps.partnerChoice ?? String(rps.partnerHasPicked)}-${isShaking}`}
              initial={{ opacity: 0.85, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-5 sm:p-6 rounded-2xl bg-[#140B10]/85 border flex flex-col items-center justify-center text-center gap-2 min-h-[175px] ${
                !isShaking && rps.throwWinnerId === game.partner?.id
                  ? 'border-[#E6B873] shadow-[0_0_28px_rgba(230,184,115,0.25)]'
                  : !isShaking && bothRevealed && !isTie && youWonThrow
                    ? 'border-[#C8233E]/60 shadow-[0_0_24px_rgba(200,35,62,0.18)]'
                    : rps.partnerHasPicked
                      ? 'border-[#21966B]/45'
                      : 'border-white/10'
              }`}
            >
              <span className="text-xs font-medium text-[#B79D93]">
                {game.partner?.name ?? 'Partner'}
              </span>
              {bothRevealed && rps.partnerChoice ? (
                (() => {
                  const meta = CHOICE_META[rps.partnerChoice];
                  const handOutcome = isShaking
                    ? 'idle'
                    : isTie
                      ? 'tie'
                      : youWonThrow
                        ? 'lose'
                        : 'win';
                  return (
                    <>
                      <AnimatedClashHand
                        choice={rps.partnerChoice}
                        side="right"
                        shaking={isShaking}
                        outcome={handOutcome}
                        accentClass={isShaking ? 'text-[#E6B873]' : meta.accent}
                      />
                      <div className="font-display text-lg sm:text-xl font-bold text-[#FCF9F5]">
                        {isShaking ? 'Ready...' : meta.label}
                      </div>
                      {!isShaking && !isTie && (
                        <span
                          className={`text-[11px] font-semibold ${
                            !youWonThrow ? 'text-[#E6B873]' : 'text-[#F9B4BF]'
                          }`}
                        >
                          {!youWonThrow ? 'Winner · Picks Dare' : 'Loser · Gets Dare'}
                        </span>
                      )}
                    </>
                  );
                })()
              ) : (
                <>
                  <motion.div
                    animate={
                      !rps.partnerHasPicked
                        ? { scale: [1, 1.07, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 1.8, repeat: Infinity }}
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center border ${
                      rps.partnerHasPicked
                        ? 'bg-[#21966B]/20 border-[#21966B]/45 text-[#6FE0B4]'
                        : 'bg-[#1F1219] border-dashed border-white/20 text-[#9D857C]'
                    }`}
                  >
                    {rps.partnerHasPicked ? (
                      <Check className="w-6 h-6" />
                    ) : (
                      <Heart className="w-6 h-6" />
                    )}
                  </motion.div>
                  <div className="text-xs text-[#C7B4AC]">
                    {rps.partnerHasPicked
                      ? 'Secret throw locked'
                      : 'Waiting to throw...'}
                  </div>
                </>
              )}
            </motion.div>
          </div>

          {/* Choice Buttons (During PICKING) */}
          {isPicking && (
            <div className="w-full max-w-2xl grid grid-cols-3 gap-3 sm:gap-4">
              {(['stone', 'paper', 'scissor'] as RpsChoice[]).map((choice) => {
                const meta = CHOICE_META[choice];
                const isSelected = rps.yourChoice === choice;
                const disabled = Boolean(rps.yourChoice);

                return (
                  <motion.button
                    key={choice}
                    type="button"
                    disabled={disabled}
                    whileHover={!disabled ? { y: -6, scale: 1.03 } : undefined}
                    whileTap={!disabled ? { scale: 0.94 } : undefined}
                    onClick={() => onPickChoice(choice)}
                    className={`p-4 sm:p-5 rounded-2xl bg-gradient-to-b ${meta.bg} border flex flex-col items-center justify-center gap-1.5 transition-all ${
                      isSelected
                        ? `${meta.ring} ring-2 ring-[#E6B873]`
                        : disabled
                          ? 'opacity-45 border-white/10 cursor-default'
                          : 'border-white/15 hover:border-[#E6B873]/65 cursor-pointer'
                    }`}
                  >
                    <RpsHandSvg
                      choice={choice}
                      className={`w-11 h-11 sm:w-12 sm:h-12 ${meta.accent}`}
                    />
                    <span className="font-display text-base sm:text-lg font-bold text-[#FCF9F5]">
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-[#B79D93] hidden sm:inline">
                      {meta.beats}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}

          {/* Skip Clash Wait Button during Reveal */}
          {activeDare && !isShaking && clashPhase === 'revealed' && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => setClashPhase('done')}
              className="px-5 py-2 text-xs font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-xl cursor-pointer"
            >
              Open Dare Now
            </motion.button>
          )}

          {/* Tie Rematch Action */}
          {isTie && !isShaking && (
            <motion.button
              type="button"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={onNextThrow}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#1A0E14] bg-gradient-to-r from-[#E6B873] to-[#F0C98A] rounded-xl shadow-[0_8px_22px_rgba(230,184,115,0.3)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tie! Throw Again</span>
            </motion.button>
          )}

          {/* Narrative & Error */}
          <AnimatePresence mode="wait">
            <motion.p
              key={game.lastActionText}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="text-xs sm:text-sm text-[#D6C7C0] text-center max-w-xl px-4"
            >
              {game.lastActionText}
            </motion.p>
          </AnimatePresence>

          {errorMsg && (
            <div
              role="alert"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#C8233E]/25 border border-[#C8233E]/60 text-xs text-[#F9B4BF]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </section>

        {/* BOTTOM: Personal HUD */}
        <section aria-label="Your status" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4 px-4 py-2.5 rounded-xl bg-[#140B10]/80 border border-white/10 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-semibold text-[#FCF9F5] truncate">
              <span>{game.you.name} (You)</span>
              <span className="text-xs text-[#E6B873] font-normal">
                · {totalDaresTonight} truths/dares tonight
              </span>
            </div>
            <div className="text-[#B79D93] tabular-nums whitespace-nowrap">
              Throw {rps.throwNumber} · Score {game.you.score} ·{' '}
              {game.you.daresCompleted} dares done
            </div>
          </div>
        </section>
      </div>

      {/* DESKTOP SIDE RAIL: Couple Whispers, Chat & Voice Notes */}
      {desktopChatOpen && (
        <aside className="hidden lg:flex w-76 shrink-0 flex-col border-l border-[#E6B873]/15 bg-[#140B10]/85 backdrop-blur-md">
          <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#FCF9F5]">
                Couple Whispers
              </h2>
              <p className="text-xs text-[#9D857C]">
                {game.mode === 'online'
                  ? `Room ${game.roomCode} · Chat & voice notes`
                  : 'Notes, reactions & voice mic'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDesktopChatOpen(false)}
              aria-label="Close chat panel"
              className="p-1.5 rounded-lg text-[#B79D93] hover:text-[#FCF9F5] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <CoupleWhispersBody
            messages={game.messages}
            yourId={game.you.id}
            partnerName={game.partner?.name ?? 'Partner'}
            quickReactions={QUICK_REACTIONS}
            onSendChat={onSendChat}
            onTriggerHeartBurst={triggerHeartBurst}
            liveVoice={liveVoice}
          />
        </aside>
      )}

      {/* MOBILE CHAT DRAWER */}
      <AnimatePresence>
        {mobileChatOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 lg:hidden bg-black/70 flex items-end"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              className="w-full h-[72vh] bg-[#1A0F15] border-t border-[#E6B873]/30 rounded-t-2xl flex flex-col"
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <span className="font-display font-bold text-[#FCF9F5]">
                  Couple Whispers
                </span>
                <button
                  type="button"
                  onClick={() => setMobileChatOpen(false)}
                  className="p-1.5 rounded-lg text-[#D6C7C0] hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <CoupleWhispersBody
                messages={game.messages}
                yourId={game.you.id}
                partnerName={game.partner?.name ?? 'Partner'}
                quickReactions={QUICK_REACTIONS}
                onSendChat={onSendChat}
                onTriggerHeartBurst={triggerHeartBurst}
                liveVoice={liveVoice}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ACTIVE TRUTH & DARE WORKFLOW MODAL */}
      <AnimatePresence>
        {showDareModal && activeDare && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rps-dare-modal-title"
          >
            <motion.div
              key={`${activeDare.id}-${activeDare.status}`}
              initial={{ opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="w-full max-w-lg rounded-2xl bg-[#1F1219] border border-[#E6B873]/45 p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.65)] space-y-5 max-h-[92vh] overflow-y-auto custom-scrollbar"
            >
              {/* Clash Summary Header */}
              {bothRevealed && rps.yourChoice && rps.partnerChoice && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#140B10] border border-white/10 text-xs">
                  <span className="text-[#D6C7C0]">
                    You: <strong className="text-[#FCF9F5]">{CHOICE_META[rps.yourChoice].label}</strong>
                    {' · '}
                    {game.partner?.name}:{' '}
                    <strong className="text-[#FCF9F5]">{CHOICE_META[rps.partnerChoice].label}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#E6B873] whitespace-nowrap">
                    <Trophy className="w-3.5 h-3.5" />
                    {youWonThrow ? 'You Won!' : `${game.partner?.name} Won`}
                  </span>
                </div>
              )}

              {activeDare.status === 'CHOOSING_DARE' &&
                activeDare.issuedByPlayerId === game.you.id && (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-[#E6B873]">
                          Throw #{rps.throwNumber} Winner’s Pick · {EDITION_LABELS[game.rpsEdition]}
                        </div>
                        <h2
                          id="rps-dare-modal-title"
                          className="mt-0.5 font-display text-2xl font-bold text-[#FCF9F5]"
                        >
                          Send a Truth or Dare to {game.partner?.name}
                        </h2>
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ rotate: -15, scale: 0.95 }}
                        onClick={onShuffleDareOptions}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2B1822] hover:bg-[#38202D] text-[#E6B873] border border-[#E6B873]/25 cursor-pointer shrink-0"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Shuffle 3</span>
                      </motion.button>
                    </div>

                    <div className="space-y-2.5">
                      {activeDare.dareOptions.map((opt, idx) => (
                        <motion.button
                          key={opt.id}
                          type="button"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          whileHover={{ scale: 1.015 }}
                          whileTap={{ scale: 0.985 }}
                          onClick={() => onSelectDare({ dareId: opt.id })}
                          className="w-full text-left p-4 rounded-xl bg-[#140B10] hover:bg-[#2B1721] border border-white/12 hover:border-[#E6B873]/55 transition-colors cursor-pointer"
                        >
                          <div className="text-[11px] font-medium text-[#B79D93] mb-1 capitalize">
                            <span className="text-[#E6B873] font-semibold">
                              {opt.kind === 'truth' ? 'Truth Question' : 'Dare Challenge'}
                            </span>{' '}
                            · {opt.vibe === 'spicy' ? 'Dark Night' : 'Cute & Romantic'}
                            {opt.isCustom ? ' · Custom' : ''}
                          </div>
                          <div className="text-sm text-[#FCF9F5] leading-relaxed">
                            {opt.text}
                          </div>
                        </motion.button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!customDareDraft.trim()) return;
                        onSelectDare({ customText: customDareDraft.trim() });
                        setCustomDareDraft('');
                      }}
                      className="pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-2.5"
                    >
                      <input
                        type="text"
                        maxLength={180}
                        value={customDareDraft}
                        onChange={(e) => setCustomDareDraft(e.target.value)}
                        placeholder="Or write a custom truth or dare..."
                        className="flex-1 px-3.5 py-2.5 text-sm bg-[#140B10] border border-white/15 rounded-lg text-[#FCF9F5] placeholder:text-[#7E6760] focus:outline-none focus:border-[#E6B873]"
                      />
                      <button
                        type="submit"
                        disabled={!customDareDraft.trim()}
                        className="px-4 py-2.5 text-sm font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] disabled:opacity-45 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Send Custom
                      </button>
                    </form>
                  </>
                )}

              {activeDare.status === 'CHOOSING_DARE' &&
                activeDare.targetPlayerId === game.you.id && (
                  <div className="py-6 text-center space-y-3">
                    <motion.div
                      animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.1, 1] }}
                      transition={{ duration: 2.4, repeat: Infinity }}
                      className="inline-block"
                    >
                      <Sparkles className="w-8 h-8 text-[#E6B873] mx-auto" />
                    </motion.div>
                    <h2
                      id="rps-dare-modal-title"
                      className="font-display text-2xl font-bold text-[#FCF9F5]"
                    >
                      {game.partner?.name} is picking your Truth or Dare...
                    </h2>
                    <p className="text-sm text-[#C7B4AC]">
                      Complete it with full honesty—or skip with a cute explanation (+1 bonus pt to {game.partner?.name}).
                    </p>
                  </div>
                )}

              {activeDare.status === 'AWAITING_EXECUTION' &&
                activeDare.targetPlayerId === game.you.id && (
                  <>
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#E6B873]">
                      <div className="flex items-center gap-2">
                        <motion.span
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        >
                          <Heart className="w-4 h-4" fill="currentColor" />
                        </motion.span>
                        <span>
                          {activeDare.selectedDare?.kind === 'truth'
                            ? 'Truth'
                            : 'Dare'}{' '}
                          from {game.partner?.name}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-[#D6C7C0] tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#E6B873]" />
                        {formatElapsed(dareSeconds)}
                      </span>
                    </div>

                    <h2
                      id="rps-dare-modal-title"
                      className="font-display text-2xl font-bold text-[#FCF9F5] leading-snug"
                    >
                      {activeDare.selectedDare?.text}
                    </h2>

                    {activeDare.nudgeCount > 0 && (
                      <p className="text-xs text-[#F29BA8]">
                        {game.partner?.name} nudged you — give it one more genuine try!
                      </p>
                    )}

                    {/* Built-in Dare Countdown Timer + Voice Mic */}
                    <div className="space-y-2">
                      <CoupleTimerControl variant="inline" defaultSeconds={30} />
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#140B10] border border-white/10">
                        <span className="text-xs text-[#C7B4AC]">
                          Need a voice note for this dare?
                        </span>
                        <VoiceMicButton
                          label="Record Voice Note"
                          onSendVoice={(audioDataUrl, audioDurationSec) => {
                            triggerHeartBurst();
                            onSendChat('Dare Voice Note', 'voice', {
                              audioDataUrl,
                              audioDurationSec,
                            });
                          }}
                        />
                      </div>
                    </div>

                    {!skipReasonOpen ? (
                      <div className="pt-2 flex flex-col sm:flex-row gap-3">
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={onSubmitDareDone}
                          className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-xl transition-colors cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>
                            {activeDare.selectedDare?.kind === 'truth'
                              ? 'I Answered Truthfully'
                              : 'I Completed the Dare'}
                          </span>
                        </motion.button>
                        <button
                          type="button"
                          onClick={() => setSkipReasonOpen(true)}
                          className="py-3 px-4 text-sm font-medium text-[#F9B4BF] bg-[#C8233E]/20 hover:bg-[#C8233E]/35 border border-[#C8233E]/40 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Skip (+1 Bonus Pt)
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!skipReasonText.trim()) return;
                          onDeclineDare(skipReasonText.trim());
                        }}
                        className="pt-3 border-t border-white/10 space-y-3"
                      >
                        <div className="text-xs font-medium text-[#F9B4BF]">
                          One rule: No skipping without giving a cute little explanation!
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            'Blushing way too hard right now',
                            'Saving this one for our next date',
                            'Too shy — I owe you a kiss!',
                          ].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setSkipReasonText(preset)}
                              className="px-2.5 py-1 text-xs rounded-lg bg-[#2B1822] hover:bg-[#3A212E] text-[#E2D5CF] border border-white/10 cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={skipReasonText}
                          onChange={(e) => setSkipReasonText(e.target.value)}
                          placeholder="Give your partner a cute little explanation..."
                          className="w-full px-3.5 py-2.5 text-sm bg-[#140B10] border border-white/15 rounded-lg text-[#FCF9F5] placeholder:text-[#7E6760] focus:outline-none focus:border-[#E6B873]"
                        />
                        <div className="flex items-center gap-2.5">
                          <button
                            type="submit"
                            disabled={!skipReasonText.trim()}
                            className="flex-1 py-2.5 px-4 text-sm font-semibold text-[#FCF9F5] bg-[#C8233E] hover:bg-[#E02D4B] disabled:opacity-45 rounded-xl cursor-pointer"
                          >
                            Send Explanation & Skip
                          </button>
                          <button
                            type="button"
                            onClick={() => setSkipReasonOpen(false)}
                            className="py-2.5 px-4 text-sm font-medium text-[#D6C7C0] bg-[#2B1822] hover:bg-[#3A212E] rounded-xl cursor-pointer"
                          >
                            Back
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                )}

              {activeDare.status === 'AWAITING_EXECUTION' &&
                activeDare.issuedByPlayerId === game.you.id && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs font-medium text-[#E6B873]">
                      <span>Waiting on {game.partner?.name}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#D6C7C0] tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#E6B873]" />
                        {formatElapsed(dareSeconds)}
                      </span>
                    </div>
                    <h2
                      id="rps-dare-modal-title"
                      className="font-display text-xl font-bold text-[#FCF9F5] leading-snug"
                    >
                      “{activeDare.selectedDare?.text}”
                    </h2>
                    <p className="text-sm text-[#C7B4AC]">
                      {game.partner?.name} is completing your{' '}
                      {activeDare.selectedDare?.kind === 'truth' ? 'truth' : 'dare'}!
                    </p>
                  </div>
                )}

              {activeDare.status === 'AWAITING_VERIFICATION' &&
                activeDare.issuedByPlayerId === game.you.id && (
                  <>
                    <div className="text-xs font-medium text-[#E6B873]">
                      Confirm Partner’s{' '}
                      {activeDare.selectedDare?.kind === 'truth' ? 'Truth' : 'Dare'}
                    </div>
                    <h2
                      id="rps-dare-modal-title"
                      className="font-display text-xl font-bold text-[#FCF9F5]"
                    >
                      Did {game.partner?.name} complete this?
                    </h2>
                    <p className="p-4 rounded-xl bg-[#140B10] border border-white/10 text-sm text-[#E2D5CF]">
                      {activeDare.selectedDare?.text}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onVerifyDare(true)}
                        className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-xl cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Confirm & Next Throw</span>
                      </motion.button>
                      <button
                        type="button"
                        onClick={() => onVerifyDare(false)}
                        className="inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium text-[#D6C7C0] bg-[#2B1822] hover:bg-[#3A212E] border border-white/15 rounded-xl cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Nudge / Try Again</span>
                      </button>
                    </div>
                  </>
                )}

              {activeDare.status === 'AWAITING_VERIFICATION' &&
                activeDare.targetPlayerId === game.you.id && (
                  <div className="py-6 text-center space-y-3">
                    <motion.div
                      animate={{ scale: [1, 1.15, 1] }}
                      transition={{ duration: 1.4, repeat: Infinity }}
                      className="inline-block"
                    >
                      <Heart className="w-8 h-8 text-[#E6B873] mx-auto" fill="currentColor" />
                    </motion.div>
                    <h2
                      id="rps-dare-modal-title"
                      className="font-display text-2xl font-bold text-[#FCF9F5]"
                    >
                      Waiting for {game.partner?.name} to confirm...
                    </h2>
                    <p className="text-sm text-[#C7B4AC]">
                      Once confirmed, Throw #{rps.throwNumber + 1} begins right away.
                    </p>
                  </div>
                )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PASS & PLAY PRIVACY CURTAIN */}
      <AnimatePresence>
        {needsPrivacyCurtain && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#12080D]/98 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 25 }}
              className="w-full max-w-md rounded-2xl bg-[#1F1219] border border-[#E6B873]/35 p-8 text-center shadow-2xl space-y-6"
            >
              <motion.div
                animate={{ scale: [1, 1.12, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Heart className="w-9 h-9 text-[#E6B873] mx-auto" />
              </motion.div>
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#B79D93]">
                  Pass & Play Secret Throw
                </div>
                <h2 className="font-display text-3xl font-bold text-[#FCF9F5]">
                  Pass device to {game.you.name}
                </h2>
                <p className="text-sm text-[#C7B4AC]">{game.lastActionText}</p>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={onRevealPrivacyCurtain}
                className="w-full py-3.5 px-6 text-sm font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-xl transition-colors cursor-pointer"
              >
                I’m {game.you.name} — Pick My Throw
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
