import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Flame,
  Heart,
  MessageCircle,
  Sparkles,
  ThumbsDown,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LiveVoiceState } from '../hooks/useVoiceChat';
import type {
  ClientGameState,
  RpsEdition,
  SmashPassPick,
} from '../shared/types';
import {
  AmbientBackdrop,
  FloatingHeartBurst,
  type HeartBurstEvent,
} from './AmbientBackdrop';
import { CoupleDareModal } from './CoupleDareModal';
import {
  CoupleTimerControl,
  CoupleWhispersBody,
  LiveVoiceHudControl,
  VoiceMicButton,
  type SendChatFn,
} from './CoupleHudControls';

const QUICK_REACTIONS = [
  'Instant Smash!',
  'Let’s do it tonight',
  'Blushing',
  'Plot twist!',
  'Explain yourself!',
  'Sending a kiss',
];

const EDITION_LABELS: Record<RpsEdition, string> = {
  cute_romantic: 'Cute & Naughty 18+',
  dark_night: 'Dark Night 18+',
  both: 'Cute & Dark Mix 18+',
};

const VIBE_LABELS: Record<'cute' | 'flirty' | 'spicy', string> = {
  cute: 'Cozy & Sweet',
  flirty: 'Playful & Flirty',
  spicy: 'After-Hours 18+',
};

interface SmashPassTableProps {
  game: ClientGameState;
  liveVoice: LiveVoiceState;
  needsPrivacyCurtain: boolean;
  onRevealPrivacyCurtain: () => void;
  onPick: (pick: SmashPassPick) => void;
  onNextCard: () => void;
  onLaunchDare: () => void;
  onSelectDare: (params: { dareId?: string; customText?: string }) => void;
  onShuffleDareOptions: () => void;
  onSubmitDareDone: () => void;
  onDeclineDare: (reason?: string) => void;
  onVerifyDare: (approved: boolean) => void;
  onSendChat: SendChatFn;
  errorMsg: string | null;
}

export const SmashPassTable: React.FC<SmashPassTableProps> = ({
  game,
  liveVoice,
  needsPrivacyCurtain,
  onRevealPrivacyCurtain,
  onPick,
  onNextCard,
  onLaunchDare,
  onSelectDare,
  onShuffleDareOptions,
  onSubmitDareDone,
  onDeclineDare,
  onVerifyDare,
  onSendChat,
  errorMsg,
}) => {
  const sp = game.smashPass;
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

  const lastSeenMsgId = useRef<string | null>(null);
  const prevMatchesRef = useRef<number>(sp?.matchesCount ?? 0);

  const activeDare = sp?.activeDare ?? game.activeDare;

  const triggerHeartBurst = (emoji?: string) => {
    setHeartBurst({ id: Date.now(), emoji });
  };

  useEffect(() => {
    if (!sp) return;
    if (sp.matchesCount > prevMatchesRef.current) {
      triggerHeartBurst('🔥');
    }
    prevMatchesRef.current = sp.matchesCount;
  }, [sp?.matchesCount]);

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

  if (!sp) return null;

  const isPicking = sp.phase === 'PICKING';
  const isReveal = sp.phase === 'REVEAL';

  return (
    <div className="relative flex-1 flex overflow-hidden bg-[radial-gradient(ellipse_at_center,_#371724_0%,_#180B11_70%,_#10070B_100%)]">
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
          <div className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#140B10]/85 border border-white/10">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm sm:text-base text-[#FCF9F5] truncate">
                  {game.partner?.name ?? 'Partner'}
                </span>
                {isPicking && (
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      sp.partnerHasPicked ? 'text-[#6FE0B4]' : 'text-[#E6B873]'
                    }`}
                  >
                    · {sp.partnerHasPicked ? 'Locked in!' : 'Deciding...'}
                  </span>
                )}
              </div>
              <div className="text-xs text-[#B79D93] tabular-nums">
                {sp.matchesCount} Chemistry Matches · {game.partner?.daresCompleted ?? 0} dares done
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
                  triggerHeartBurst('🎙️');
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
                onClick={() => {
                  triggerHeartBurst('🔥');
                  onSendChat('Sending a kiss', 'reaction', { emoji: '🔥' });
                }}
                aria-label="Send spark reaction"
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

        {/* CENTER: Smash or Pass Scenario Card */}
        <section
          aria-label="Smash or Pass Card"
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
              Card #{sp.cardNumber} · {EDITION_LABELS[game.rpsEdition]}
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#FCF9F5]">
              Smash or Pass?
            </h1>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={sp.card.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className="w-full max-w-xl rounded-2xl bg-[#1A0F15]/95 border border-[#E6B873]/35 p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.55)] text-center space-y-4"
            >
              <div className="text-xs font-medium text-[#E6B873]">
                {sp.card.category} · {VIBE_LABELS[sp.card.vibe]}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FCF9F5] leading-snug">
                {sp.card.title}
              </h2>
              <p className="text-sm sm:text-base text-[#D6C7C0] leading-relaxed">
                {sp.card.description}
              </p>

              {/* Reveal Comparison */}
              {!isPicking && sp.yourPick && sp.partnerPick && (
                <div className="pt-4 border-t border-white/10 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div
                      className={`p-3.5 rounded-xl border ${
                        sp.yourPick === 'smash'
                          ? 'bg-[#3D1422]/75 border-[#F26B7A]/55 text-[#F9B4BF]'
                          : 'bg-[#140B10] border-white/15 text-[#B79D93]'
                      }`}
                    >
                      <div className="text-[11px] text-[#B79D93] mb-0.5">
                        {game.you.name} (You)
                      </div>
                      <div className="font-display text-lg font-bold capitalize">
                        {sp.yourPick === 'smash' ? '🔥 Smash' : '✋ Pass'}
                      </div>
                    </div>

                    <div
                      className={`p-3.5 rounded-xl border ${
                        sp.partnerPick === 'smash'
                          ? 'bg-[#3D1422]/75 border-[#F26B7A]/55 text-[#F9B4BF]'
                          : 'bg-[#140B10] border-white/15 text-[#B79D93]'
                      }`}
                    >
                      <div className="text-[11px] text-[#B79D93] mb-0.5">
                        {game.partner?.name ?? 'Partner'}
                      </div>
                      <div className="font-display text-lg font-bold capitalize">
                        {sp.partnerPick === 'smash' ? '🔥 Smash' : '✋ Pass'}
                      </div>
                    </div>
                  </div>

                  <div className="text-sm font-semibold text-[#E6B873]">
                    {sp.outcome === 'both_smash'
                      ? 'Chemistry Match! +1 Point Each!'
                      : sp.outcome === 'both_pass'
                        ? 'Both Passed — Onto the Next Card!'
                        : 'Plot Twist Mismatch — Spark a Truth or Dare!'}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Picking Action Buttons */}
          {isPicking && (
            <div className="w-full max-w-xl grid grid-cols-2 gap-4">
              <motion.button
                type="button"
                disabled={Boolean(sp.yourPick)}
                whileHover={!sp.yourPick ? { y: -4, scale: 1.02 } : undefined}
                whileTap={!sp.yourPick ? { scale: 0.96 } : undefined}
                onClick={() => onPick('smash')}
                className={`p-5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                  sp.yourPick === 'smash'
                    ? 'bg-gradient-to-b from-[#4C1728] to-[#240B14] border-[#F26B7A] ring-2 ring-[#E6B873] text-[#FCF9F5]'
                    : sp.yourPick
                      ? 'opacity-45 bg-[#140B10] border-white/10 text-[#9D857C] cursor-default'
                      : 'bg-gradient-to-b from-[#3D1422] to-[#1D0B12] border-[#F26B7A]/45 hover:border-[#F26B7A] text-[#FCF9F5] cursor-pointer shadow-[0_10px_28px_rgba(217,45,74,0.22)]'
                }`}
              >
                <Flame className="w-8 h-8 text-[#F26B7A]" />
                <span className="font-display text-xl font-bold">Smash</span>
                <span className="text-xs text-[#F9B4BF]">
                  {sp.yourPick === 'smash' ? 'Locked in!' : 'Yes, let’s do this'}
                </span>
              </motion.button>

              <motion.button
                type="button"
                disabled={Boolean(sp.yourPick)}
                whileHover={!sp.yourPick ? { y: -4, scale: 1.02 } : undefined}
                whileTap={!sp.yourPick ? { scale: 0.96 } : undefined}
                onClick={() => onPick('pass')}
                className={`p-5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                  sp.yourPick === 'pass'
                    ? 'bg-[#24161D] border-[#E6B873] ring-2 ring-[#E6B873] text-[#FCF9F5]'
                    : sp.yourPick
                      ? 'opacity-45 bg-[#140B10] border-white/10 text-[#9D857C] cursor-default'
                      : 'bg-[#1D1017] border-white/15 hover:border-[#E6B873]/55 text-[#FCF9F5] cursor-pointer'
                }`}
              >
                <ThumbsDown className="w-8 h-8 text-[#D6C7C0]" />
                <span className="font-display text-xl font-bold">Pass</span>
                <span className="text-xs text-[#B79D93]">
                  {sp.yourPick === 'pass' ? 'Locked in!' : 'Skip this one'}
                </span>
              </motion.button>
            </div>
          )}

          {/* Reveal Actions */}
          {isReveal && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              {sp.outcome === 'mismatch' && (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onLaunchDare}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#FCF9F5] bg-[#C8233E] hover:bg-[#E02D4B] rounded-xl shadow-[0_8px_22px_rgba(200,35,62,0.3)] cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Spark 18+ Truth or Dare</span>
                </motion.button>
              )}

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={onNextCard}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#1A0E14] bg-gradient-to-r from-[#E6B873] to-[#F0C98A] rounded-xl shadow-[0_8px_22px_rgba(230,184,115,0.28)] cursor-pointer"
              >
                <span>Next Card</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          )}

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
          <div className="flex items-center justify-between gap-4 px-4 py-2.5 rounded-xl bg-[#140B10]/85 border border-white/10 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-semibold text-[#FCF9F5] truncate">
              <span>{game.you.name} (You)</span>
              {sp.yourPick && isPicking && (
                <span className="inline-flex items-center gap-1 text-xs text-[#6FE0B4] font-normal">
                  · <Check className="w-3.5 h-3.5" /> Locked
                </span>
              )}
            </div>
            <div className="text-[#B79D93] tabular-nums whitespace-nowrap">
              Card {sp.cardNumber} · Score {game.you.score} ·{' '}
              {game.you.daresCompleted} dares done
            </div>
          </div>
        </section>
      </div>

      {/* DESKTOP SIDE RAIL */}
      {desktopChatOpen && (
        <aside className="hidden lg:flex w-76 shrink-0 flex-col border-l border-[#E6B873]/15 bg-[#140B10]/85 backdrop-blur-md">
          <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#FCF9F5]">
                Couple Whispers
              </h2>
              <p className="text-xs text-[#9D857C]">
                {game.mode === 'online'
                  ? `Room ${game.roomCode} · Chat, emoji & voice`
                  : 'Notes, emoji & voice mic'}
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

      {/* ACTIVE TRUTH & DARE MODAL */}
      <CoupleDareModal
        activeDare={activeDare}
        yourId={game.you.id}
        partnerName={game.partner?.name ?? 'Partner'}
        rpsEdition={game.rpsEdition}
        contextTitle={`Mismatch · Card #${sp.cardNumber}`}
        confirmLabel="Confirm & Next Card"
        afterConfirmNote="Once confirmed, the next Smash or Pass card opens right away."
        onSelectDare={onSelectDare}
        onShuffleDareOptions={onShuffleDareOptions}
        onSubmitDareDone={onSubmitDareDone}
        onDeclineDare={onDeclineDare}
        onVerifyDare={onVerifyDare}
        onSendChat={onSendChat}
        onTriggerHeartBurst={triggerHeartBurst}
      />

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
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Heart className="w-9 h-9 text-[#E6B873] mx-auto" />
              </motion.div>
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#B79D93]">
                  Pass & Play Secret Pick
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
                I’m {game.you.name} — Reveal Card
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
