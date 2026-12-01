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
import { ACTIVE_COLORS, COLOR_LABELS, isCardPlayable } from '../shared/rules';
import type {
  ActiveColor,
  Card,
  ClientGameState,
} from '../shared/types';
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
import { UnoCard, UnoCardBack } from './UnoCard';

const ACTIVE_COLOR_BADGES: Record<
  ActiveColor,
  { dot: string; border: string; glow: string; label: string }
> = {
  crimson: {
    dot: 'bg-[#D92D4A]',
    border: 'border-[#D92D4A]/45',
    glow: 'shadow-[0_0_24px_rgba(217,45,74,0.22)]',
    label: 'Crimson',
  },
  amber: {
    dot: 'bg-[#E69322]',
    border: 'border-[#E69322]/45',
    glow: 'shadow-[0_0_24px_rgba(230,147,34,0.22)]',
    label: 'Amber Gold',
  },
  emerald: {
    dot: 'bg-[#21966B]',
    border: 'border-[#21966B]/45',
    glow: 'shadow-[0_0_24px_rgba(33,150,107,0.22)]',
    label: 'Emerald',
  },
  cobalt: {
    dot: 'bg-[#2B6CB8]',
    border: 'border-[#2B6CB8]/45',
    glow: 'shadow-[0_0_24px_rgba(43,108,184,0.22)]',
    label: 'Cobalt',
  },
};

const QUICK_REACTIONS = [
  'Bold move!',
  'Blushing',
  'You’re cute',
  'No mercy',
  'I dare you',
  'Sending a kiss',
];

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface GameTableProps {
  game: ClientGameState;
  liveVoice: LiveVoiceState;
  needsPrivacyCurtain: boolean;
  onRevealPrivacyCurtain: () => void;
  onPlayCard: (cardId: string, chosenColor?: ActiveColor) => void;
  onDrawCard: () => void;
  onCallUno: () => void;
  onCatchUno: () => void;
  onSelectDare: (params: { dareId?: string; customText?: string }) => void;
  onShuffleDareOptions: () => void;
  onSubmitDareDone: () => void;
  onDeclineDare: (reason?: string) => void;
  onVerifyDare: (approved: boolean) => void;
  onSendChat: SendChatFn;
  onNextRound: () => void;
  onLeaveTable: () => void;
  errorMsg: string | null;
}

export const GameTable: React.FC<GameTableProps> = ({
  game,
  liveVoice,
  needsPrivacyCurtain,
  onRevealPrivacyCurtain,
  onPlayCard,
  onDrawCard,
  onCallUno,
  onCatchUno,
  onSelectDare,
  onShuffleDareOptions,
  onSubmitDareDone,
  onDeclineDare,
  onVerifyDare,
  onSendChat,
  onNextRound,
  onLeaveTable,
  errorMsg,
}) => {
  const [pendingWildCard, setPendingWildCard] = useState<Card | null>(null);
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

  const lastSeenMsgId = useRef<string | null>(null);
  const prevTotalDaresRef = useRef<number>(
    game.you.daresCompleted + (game.partner?.daresCompleted ?? 0)
  );

  const isYourTurn =
    game.phase === 'PLAYING' &&
    game.currentTurnPlayerId === game.you.id &&
    !game.activeDare;

  const canCallUno =
    game.phase === 'PLAYING' &&
    game.you.hand.length <= 2 &&
    !game.you.calledUno;

  const canCatchPartnerUno =
    game.phase === 'PLAYING' &&
    game.partner !== null &&
    game.unoCatchablePlayerId === game.partner.id;

  const totalDaresTonight =
    game.you.daresCompleted + (game.partner?.daresCompleted ?? 0);

  const triggerHeartBurst = (emoji?: string) => {
    setHeartBurst({ id: Date.now(), emoji });
  };

  // Trigger celebratory hearts when a dare is completed or round ends
  useEffect(() => {
    if (totalDaresTonight > prevTotalDaresRef.current) {
      triggerHeartBurst();
    }
    prevTotalDaresRef.current = totalDaresTonight;
  }, [totalDaresTonight]);

  useEffect(() => {
    if (game.phase === 'ROUND_OVER') {
      triggerHeartBurst();
    }
  }, [game.phase]);

  // Gentle stopwatch during dare execution
  useEffect(() => {
    setSkipReasonOpen(false);
    setSkipReasonText('');
    if (game.activeDare?.status !== 'AWAITING_EXECUTION') {
      setDareSeconds(0);
      return;
    }
    setDareSeconds(0);
    const interval = window.setInterval(() => {
      setDareSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [game.activeDare?.id, game.activeDare?.status]);

  // Watch for incoming reactions/emojis/voice notes to show a floating whisper + emoji burst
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

  const handleCardClick = (card: Card) => {
    if (!isYourTurn) return;
    if (!isCardPlayable(card, game.topDiscard, game.activeColor)) return;
    if (card.color === 'wild') {
      setPendingWildCard(card);
    } else {
      onPlayCard(card.id);
    }
  };

  const handleSendHeartLove = () => {
    triggerHeartBurst();
    onSendChat('Sending a kiss', 'reaction');
  };

  const activeColorMeta = ACTIVE_COLOR_BADGES[game.activeColor];
  const partnerCardPreviewCount = Math.min(game.partner?.cardCount ?? 0, 10);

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

      {/* Main Playable Tabletop */}
      <div className="relative z-10 flex-1 flex flex-col justify-between px-4 sm:px-6 py-4 max-w-5xl mx-auto w-full min-w-0">
        {/* TOP: Partner HUD & Face-Down Hand */}
        <section
          aria-label="Partner zone"
          className="flex flex-col items-center gap-2.5"
        >
          <div
            className={`w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#140B10]/80 border transition-colors ${
              game.phase === 'PLAYING' &&
              game.currentTurnPlayerId === game.partner?.id &&
              !game.activeDare
                ? 'border-[#E6B873]/45 shadow-[0_0_20px_rgba(230,184,115,0.14)]'
                : 'border-white/10'
            }`}
          >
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
                  {game.partner?.calledUno && game.partner.cardCount === 1 && (
                    <motion.span
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      className="text-xs font-bold text-[#E6B873]"
                    >
                      · UNO!
                    </motion.span>
                  )}
                </div>
                <div className="text-xs text-[#B79D93] tabular-nums">
                  {game.partner?.cardCount ?? 0} cards · Score {game.partner?.score ?? 0} ·{' '}
                  {game.partner?.daresCompleted ?? 0} dares done
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {canCatchPartnerUno && (
                <motion.button
                  type="button"
                  initial={{ scale: 0.9 }}
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 0.9, repeat: Infinity }}
                  onClick={onCatchUno}
                  className="px-3.5 py-1.5 text-xs font-bold text-[#FCF9F5] bg-[#C8233E] hover:bg-[#E02D4B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
                >
                  Catch UNO! (+2)
                </motion.button>
              )}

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

          {/* Partner Animated Fanned Card Backs */}
          <div className="flex items-center justify-center py-1 min-h-14">
            <div className="flex items-center">
              <AnimatePresence initial={false}>
                {Array.from({ length: partnerCardPreviewCount }).map((_, idx) => (
                  <motion.div
                    key={`opp-card-${idx}`}
                    initial={{ y: -16, opacity: 0, scale: 0.85 }}
                    animate={{
                      y: 0,
                      opacity: 1,
                      scale: 1,
                      rotate: (idx - (partnerCardPreviewCount - 1) / 2) * 2.5,
                    }}
                    exit={{ y: 18, opacity: 0, scale: 0.8 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                    className={idx === 0 ? '' : '-ml-4 sm:-ml-3'}
                  >
                    <UnoCardBack size="xs" />
                  </motion.div>
                ))}
              </AnimatePresence>
              {(game.partner?.cardCount ?? 0) > 10 && (
                <span className="ml-2 text-xs font-mono text-[#E6B873] tabular-nums">
                  +{(game.partner?.cardCount ?? 0) - 10}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* CENTER: Battle Zone (Draw Pile, Discard Pile, Active Color, Turn Cue) */}
        <section
          aria-label="Center card table"
          className="my-2 sm:my-4 flex flex-col items-center justify-center gap-4"
        >
          {/* Animated Floating Reaction Toast */}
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

          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
            {/* Draw Pile */}
            <div className="flex flex-col items-center gap-2">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute top-1 left-1 w-full h-full rounded-2xl bg-[#FCF9F5]/20 pointer-events-none"
                />
                <UnoCardBack
                  size="lg"
                  onClick={onDrawCard}
                  disabled={!isYourTurn}
                  label={isYourTurn ? 'Draw 1 card' : 'Draw pile'}
                  className={
                    isYourTurn
                      ? 'ring-2 ring-[#E6B873]/65 hover:ring-[#E6B873]'
                      : 'opacity-80'
                  }
                />
              </div>
              <span className="text-xs font-medium text-[#D6C7C0] tabular-nums">
                {isYourTurn ? `Draw (${game.drawPileCount})` : `Deck · ${game.drawPileCount}`}
              </span>
            </div>

            {/* Discard Pile with Spring Card Slam */}
            <div className="flex flex-col items-center gap-2">
              <div className="relative flex items-center justify-center w-28 h-40 sm:w-32 sm:h-46">
                {game.discardHistory.slice(0, -1).map((prevCard, idx) => (
                  <div
                    key={prevCard.id}
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none opacity-65"
                    style={{
                      transform: `rotate(${idx === 0 ? -8 : 6}deg) translate(${idx === 0 ? -6 : 5}px, 2px)`,
                    }}
                  >
                    <UnoCard card={prevCard} size="lg" />
                  </div>
                ))}
                <AnimatePresence mode="popLayout">
                  {game.topDiscard && (
                    <motion.div
                      key={game.topDiscard.id}
                      initial={{ scale: 1.24, y: -32, opacity: 0, rotate: -10 }}
                      animate={{ scale: 1, y: 0, opacity: 1, rotate: 0 }}
                      exit={{ scale: 0.94, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                      className="relative z-10"
                    >
                      <UnoCard card={game.topDiscard} size="lg" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <span className="text-xs font-medium text-[#D6C7C0]">
                Discard Pile
              </span>
            </div>

            {/* Table Status, Chemistry Counter & UNO Shout */}
            <div className="flex flex-col items-center sm:items-start gap-2.5 min-w-[185px]">
              <motion.div
                key={game.activeColor}
                initial={{ scale: 0.94 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 350, damping: 22 }}
                className={`px-3.5 py-2 rounded-xl bg-[#140B10]/85 border ${activeColorMeta.border} ${activeColorMeta.glow} flex items-center gap-2.5`}
              >
                <span
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 rounded-full ${activeColorMeta.dot}`}
                />
                <span className="text-sm font-semibold text-[#FCF9F5] whitespace-nowrap">
                  Active: {activeColorMeta.label}
                </span>
              </motion.div>

              <motion.div
                key={`${game.currentTurnPlayerId}-${Boolean(game.activeDare)}`}
                initial={{ opacity: 0.6, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`px-3.5 py-2 rounded-xl border text-sm font-semibold whitespace-nowrap ${
                  isYourTurn
                    ? 'bg-[#E6B873] text-[#1A0E14] border-[#E6B873] shadow-[0_6px_18px_rgba(230,184,115,0.28)]'
                    : 'bg-[#1F1219] text-[#D6C7C0] border-white/10'
                }`}
              >
                {game.activeDare
                  ? 'Dare in Progress'
                  : isYourTurn
                    ? 'Your Turn — Play or Draw'
                    : `${game.partner?.name ?? 'Partner'}’s Turn`}
              </motion.div>

              <div className="inline-flex items-center gap-1.5 text-xs text-[#E2D5CF] tabular-nums px-1">
                <Heart className="w-3.5 h-3.5 text-[#E6B873]" fill="currentColor" />
                <span>{totalDaresTonight} dares shared tonight</span>
              </div>

              {canCallUno && (
                <motion.button
                  type="button"
                  initial={{ scale: 0.9 }}
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 1.1, repeat: Infinity }}
                  whileTap={{ scale: 0.94 }}
                  onClick={onCallUno}
                  className="px-5 py-2.5 text-sm font-bold tracking-wide text-[#1A0E14] bg-gradient-to-r from-[#F0C98A] to-[#E6B873] hover:brightness-105 rounded-xl shadow-[0_8px_20px_rgba(230,184,115,0.38)] whitespace-nowrap cursor-pointer"
                >
                  Call UNO!
                </motion.button>
              )}
            </div>
          </div>

          {/* 1-Line Table Action Narrative */}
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

        {/* BOTTOM: Your Hand & Personal HUD */}
        <section
          aria-label="Your hand"
          className="flex flex-col gap-2.5"
        >
          <div
            className={`flex items-center justify-between gap-4 px-4 py-2 rounded-xl bg-[#140B10]/80 border text-xs sm:text-sm transition-colors ${
              isYourTurn
                ? 'border-[#E6B873]/45 shadow-[0_0_20px_rgba(230,184,115,0.14)]'
                : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-[#FCF9F5] truncate">
              <span>{game.you.name} (You)</span>
              {game.you.calledUno && (
                <span className="text-xs font-bold text-[#E6B873]">· UNO!</span>
              )}
            </div>
            <div className="text-[#B79D93] tabular-nums whitespace-nowrap">
              Round {game.roundNumber} · {game.you.hand.length} cards · Score{' '}
              {game.you.score} · {game.you.daresCompleted} dares
            </div>
          </div>

          {/* Animated Card Fan / Tray */}
          <div className="w-full overflow-x-auto custom-scrollbar pt-5 pb-2">
            <div className="flex items-center justify-start sm:justify-center gap-2 sm:gap-2.5 px-2 min-w-max mx-auto">
              <AnimatePresence initial={false}>
                {game.you.hand.map((card) => {
                  const playable =
                    isYourTurn &&
                    isCardPlayable(card, game.topDiscard, game.activeColor);
                  return (
                    <motion.div
                      key={card.id}
                      layout
                      initial={{ y: 26, opacity: 0, scale: 0.88 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={{ y: -36, opacity: 0, scale: 0.85 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 25 }}
                    >
                      <UnoCard
                        card={card}
                        size="md"
                        playable={playable}
                        dimmed={isYourTurn && !playable}
                        onClick={() => handleCardClick(card)}
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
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

      {/* MODAL 1: WILD COLOR PICKER */}
      <AnimatePresence>
        {pendingWildCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="color-picker-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="w-full max-w-sm rounded-2xl bg-[#1F1219] border border-[#E6B873]/35 p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2
                  id="color-picker-title"
                  className="font-display text-xl font-bold text-[#FCF9F5]"
                >
                  Choose Next Color
                </h2>
                <button
                  type="button"
                  onClick={() => setPendingWildCard(null)}
                  className="p-1.5 rounded-lg text-[#B79D93] hover:text-[#FCF9F5] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {ACTIVE_COLORS.map((c) => {
                  const meta = ACTIVE_COLOR_BADGES[c];
                  return (
                    <motion.button
                      key={c}
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        onPlayCard(pendingWildCard.id, c);
                        setPendingWildCard(null);
                      }}
                      className={`p-4 rounded-xl bg-[#140B10] hover:bg-[#281620] border ${meta.border} flex items-center gap-3 transition-colors cursor-pointer`}
                    >
                      <span className={`w-5 h-5 rounded-full ${meta.dot} shrink-0`} />
                      <span className="text-sm font-semibold text-[#FCF9F5]">
                        {COLOR_LABELS[c]}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL 2: ACTIVE DARE WORKFLOW */}
      <AnimatePresence>
        {game.activeDare && game.phase === 'PLAYING' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dare-modal-title"
          >
            <motion.div
              key={`${game.activeDare.id}-${game.activeDare.status}`}
              initial={{ opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="w-full max-w-lg rounded-2xl bg-[#1F1219] border border-[#E6B873]/45 p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.65)] space-y-5"
            >
              {game.activeDare.status === 'CHOOSING_DARE' &&
                game.activeDare.issuedByPlayerId === game.you.id && (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-[#E6B873]">
                          Truth & Dare Card · Pass Penalty +{game.activeDare.penaltyCount}
                        </div>
                        <h2
                          id="dare-modal-title"
                          className="mt-0.5 font-display text-2xl font-bold text-[#FCF9F5]"
                        >
                          Pick a Truth or Dare for {game.partner?.name}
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
                      {game.activeDare.dareOptions.map((opt, idx) => (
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
                            · {opt.vibe}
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

              {game.activeDare.status === 'CHOOSING_DARE' &&
                game.activeDare.targetPlayerId === game.you.id && (
                  <div className="py-6 text-center space-y-3">
                    <motion.div
                      animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.1, 1] }}
                      transition={{ duration: 2.4, repeat: Infinity }}
                      className="inline-block"
                    >
                      <Sparkles className="w-8 h-8 text-[#E6B873] mx-auto" />
                    </motion.div>
                    <h2
                      id="dare-modal-title"
                      className="font-display text-2xl font-bold text-[#FCF9F5]"
                    >
                      {game.partner?.name} is picking your Truth or Dare...
                    </h2>
                    <p className="text-sm text-[#C7B4AC]">
                      Complete it to draw 0 penalty cards and keep your turn!
                    </p>
                  </div>
                )}

              {game.activeDare.status === 'AWAITING_EXECUTION' &&
                game.activeDare.targetPlayerId === game.you.id && (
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
                          {game.activeDare.selectedDare?.kind === 'truth'
                            ? 'Truth'
                            : 'Dare'}{' '}
                          from {game.partner?.name} · Pass: +
                          {game.activeDare.penaltyCount} Cards
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-[#D6C7C0] tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#E6B873]" />
                        {formatElapsed(dareSeconds)}
                      </span>
                    </div>

                    <h2
                      id="dare-modal-title"
                      className="font-display text-2xl font-bold text-[#FCF9F5] leading-snug"
                    >
                      {game.activeDare.selectedDare?.text}
                    </h2>

                    {game.activeDare.selectedDare?.vibe === 'flirty' && (
                      <p className="text-xs text-[#F9B4BF]">
                        Couple Challenge: No blushing allowed — if you blush, you owe{' '}
                        {game.partner?.name} one extra kiss!
                      </p>
                    )}

                    {game.activeDare.selectedDare?.vibe === 'spicy' && (
                      <p className="text-xs text-[#F9B4BF]">
                        Dark Romance Rule: Look into my eyes and tell me — “Are you
                        falling for me, or are you already hopelessly mine?” No lies.
                        No blushing excuses.
                      </p>
                    )}

                    {game.activeDare.nudgeCount > 0 && (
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
                            {game.activeDare.selectedDare?.kind === 'truth'
                              ? 'I Answered Truthfully'
                              : 'I Completed the Dare'}
                          </span>
                        </motion.button>
                        <button
                          type="button"
                          onClick={() => setSkipReasonOpen(true)}
                          className="py-3 px-4 text-sm font-medium text-[#F9B4BF] bg-[#C8233E]/20 hover:bg-[#C8233E]/35 border border-[#C8233E]/40 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Skip (+{game.activeDare.penaltyCount} Cards)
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
                            'Too shy — I owe you a hug!',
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
                            Send Explanation & Draw +{game.activeDare.penaltyCount}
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

              {game.activeDare.status === 'AWAITING_EXECUTION' &&
                game.activeDare.issuedByPlayerId === game.you.id && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs font-medium text-[#E6B873]">
                      <span>Waiting on {game.partner?.name}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#D6C7C0] tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#E6B873]" />
                        {formatElapsed(dareSeconds)}
                      </span>
                    </div>
                    <h2
                      id="dare-modal-title"
                      className="font-display text-xl font-bold text-[#FCF9F5] leading-snug"
                    >
                      “{game.activeDare.selectedDare?.text}”
                    </h2>
                    <p className="text-sm text-[#C7B4AC]">
                      {game.partner?.name} is deciding whether to complete the{' '}
                      {game.activeDare.selectedDare?.kind === 'truth'
                        ? 'truth'
                        : 'dare'}{' '}
                      or skip with a cute explanation (+{game.activeDare.penaltyCount}{' '}
                      cards).
                    </p>
                  </div>
                )}

              {game.activeDare.status === 'AWAITING_VERIFICATION' &&
                game.activeDare.issuedByPlayerId === game.you.id && (
                  <>
                    <div className="text-xs font-medium text-[#E6B873]">
                      Confirm Partner’s{' '}
                      {game.activeDare.selectedDare?.kind === 'truth'
                        ? 'Truth'
                        : 'Dare'}
                    </div>
                    <h2
                      id="dare-modal-title"
                      className="font-display text-xl font-bold text-[#FCF9F5]"
                    >
                      Did {game.partner?.name} complete this?
                    </h2>
                    <p className="p-4 rounded-xl bg-[#140B10] border border-white/10 text-sm text-[#E2D5CF]">
                      {game.activeDare.selectedDare?.text}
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
                        <span>Confirm Done</span>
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

              {game.activeDare.status === 'AWAITING_VERIFICATION' &&
                game.activeDare.targetPlayerId === game.you.id && (
                  <div className="py-6 text-center space-y-3">
                    <motion.div
                      animate={{ scale: [1, 1.15, 1] }}
                      transition={{ duration: 1.4, repeat: Infinity }}
                      className="inline-block"
                    >
                      <Heart className="w-8 h-8 text-[#E6B873] mx-auto" fill="currentColor" />
                    </motion.div>
                    <h2
                      id="dare-modal-title"
                      className="font-display text-2xl font-bold text-[#FCF9F5]"
                    >
                      Waiting for {game.partner?.name} to confirm...
                    </h2>
                    <p className="text-sm text-[#C7B4AC]">
                      Once confirmed, play continues immediately on your turn.
                    </p>
                  </div>
                )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL 3: PASS & PLAY PRIVACY CURTAIN */}
      <AnimatePresence>
        {needsPrivacyCurtain && game.phase === 'PLAYING' && (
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
                  Pass & Play Privacy Screen
                </div>
                <h2 className="font-display text-3xl font-bold text-[#FCF9F5]">
                  Pass device to {game.you.name}
                </h2>
                <p className="text-sm text-[#C7B4AC]">
                  {game.lastActionText}
                </p>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={onRevealPrivacyCurtain}
                className="w-full py-3.5 px-6 text-sm font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-xl transition-colors cursor-pointer"
              >
                I’m {game.you.name} — Reveal My Hand
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL 4: ROUND SUMMARY / VICTORY */}
      <AnimatePresence>
        {game.phase === 'ROUND_OVER' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="round-victory-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="w-full max-w-md rounded-2xl bg-[#1F1219] border border-[#E6B873]/45 p-6 sm:p-8 shadow-2xl text-center space-y-6"
            >
              <motion.div
                initial={{ rotate: -15, scale: 0.7 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.1 }}
                className="w-14 h-14 rounded-2xl bg-[#E6B873]/15 text-[#E6B873] flex items-center justify-center mx-auto"
              >
                <Trophy className="w-7 h-7" />
              </motion.div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[#E6B873]">
                  Round {game.roundNumber} Complete · +{game.roundPointsAwarded} pts
                </div>
                <h2
                  id="round-victory-title"
                  className="font-display text-3xl font-bold text-[#FCF9F5]"
                >
                  {game.winnerId === game.you.id
                    ? 'You Won the Round!'
                    : `${game.partner?.name ?? 'Partner'} Won the Round!`}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 text-left">
                <div className="p-3.5 rounded-xl bg-[#140B10] border border-white/10">
                  <div className="text-xs text-[#B79D93] truncate">
                    {game.you.name} (You)
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold text-[#FCF9F5] tabular-nums">
                    {game.you.score} pts
                  </div>
                  <div className="text-xs text-[#9D857C] tabular-nums">
                    {game.you.daresCompleted} dares done
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#140B10] border border-white/10">
                  <div className="text-xs text-[#B79D93] truncate">
                    {game.partner?.name ?? 'Partner'}
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold text-[#FCF9F5] tabular-nums">
                    {game.partner?.score ?? 0} pts
                  </div>
                  <div className="text-xs text-[#9D857C] tabular-nums">
                    {game.partner?.daresCompleted ?? 0} dares done
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onNextRound}
                  className="flex-1 py-3 px-5 text-sm font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-xl transition-colors cursor-pointer"
                >
                  Play Again (Round {game.roundNumber + 1})
                </motion.button>
                <button
                  type="button"
                  onClick={onLeaveTable}
                  className="py-3 px-5 text-sm font-medium text-[#D6C7C0] bg-[#2B1822] hover:bg-[#3A212E] border border-white/15 rounded-xl transition-colors cursor-pointer"
                >
                  Exit Table
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
