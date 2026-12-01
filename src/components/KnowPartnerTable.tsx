import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Flame,
  Heart,
  HelpCircle,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LiveVoiceState } from '../hooks/useVoiceChat';
import type { ClientGameState, RpsEdition } from '../shared/types';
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
  'You know me so well!',
  'So close!',
  'Blushing',
  'How did you miss?!',
  'Sending a dare!',
  'Sending a kiss',
];

const EDITION_LABELS: Record<RpsEdition, string> = {
  cute_romantic: 'Cute & Naughty 18+',
  dark_night: 'Dark Night 18+',
  both: 'Cute & Dark Mix 18+',
};

interface KnowPartnerTableProps {
  game: ClientGameState;
  liveVoice: LiveVoiceState;
  needsPrivacyCurtain: boolean;
  onRevealPrivacyCurtain: () => void;
  onSetTruthAnswer: (answer: string) => void;
  onSubmitGuess: (guess: string) => void;
  onNextQuestion: () => void;
  onSendDare: () => void;
  onSelectDare: (params: { dareId?: string; customText?: string }) => void;
  onShuffleDareOptions: () => void;
  onSubmitDareDone: () => void;
  onDeclineDare: (reason?: string) => void;
  onVerifyDare: (approved: boolean) => void;
  onSendChat: SendChatFn;
  errorMsg: string | null;
}

export const KnowPartnerTable: React.FC<KnowPartnerTableProps> = ({
  game,
  liveVoice,
  needsPrivacyCurtain,
  onRevealPrivacyCurtain,
  onSetTruthAnswer,
  onSubmitGuess,
  onNextQuestion,
  onSendDare,
  onSelectDare,
  onShuffleDareOptions,
  onSubmitDareDone,
  onDeclineDare,
  onVerifyDare,
  onSendChat,
  errorMsg,
}) => {
  const kp = game.knowPartner;
  const [customDraft, setCustomDraft] = useState('');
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
  const prevMatchesRef = useRef<number>(kp?.matchedCount ?? 0);

  const activeDare = kp?.activeDare ?? game.activeDare;

  const triggerHeartBurst = (emoji?: string) => {
    setHeartBurst({ id: Date.now(), emoji });
  };

  useEffect(() => {
    setCustomDraft('');
  }, [kp?.questionNumber, kp?.phase]);

  useEffect(() => {
    if (!kp) return;
    if (kp.matchedCount > prevMatchesRef.current) {
      triggerHeartBurst('💘');
    }
    prevMatchesRef.current = kp.matchedCount;
  }, [kp?.matchedCount]);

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

  if (!kp) return null;

  const isSpotlight = kp.spotlightPlayerId === game.you.id;
  const isGuesser = kp.guesserPlayerId === game.you.id;
  const spotlightName = isSpotlight
    ? game.you.name
    : game.partner?.name ?? 'Partner';
  const guesserName = isGuesser
    ? game.you.name
    : game.partner?.name ?? 'Partner';
  const syncPercent =
    kp.answeredCount > 0
      ? Math.round((kp.matchedCount / kp.answeredCount) * 100)
      : 100;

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
        {/* TOP: Partner HUD & Compatibility Sync Meter */}
        <section aria-label="Partner zone" className="flex flex-col items-center gap-2.5">
          <div className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#140B10]/85 border border-white/10">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm sm:text-base text-[#FCF9F5] truncate">
                  {game.partner?.name ?? 'Partner'}
                </span>
                <span className="text-xs text-[#E6B873] whitespace-nowrap">
                  · {isSpotlight ? 'Guessing Next' : 'In the Spotlight'}
                </span>
              </div>
              <div className="text-xs text-[#B79D93] tabular-nums flex items-center gap-2">
                <span>
                  Couple Sync:{' '}
                  <strong className="text-[#6FE0B4]">{syncPercent}%</strong> ({kp.matchedCount}/
                  {kp.answeredCount})
                </span>
                <span>· {game.partner?.daresCompleted ?? 0} dares done</span>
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
                  triggerHeartBurst('💘');
                  onSendChat('Sending a kiss', 'reaction', { emoji: '💘' });
                }}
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

          {/* Sync Meter Bar */}
          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
            <motion.div
              animate={{ width: `${syncPercent}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
              className="h-full bg-gradient-to-r from-[#F26B7A] via-[#E6B873] to-[#6FE0B4]"
            />
          </div>
        </section>

        {/* CENTER: Know Your Partner Prompt */}
        <section
          aria-label="Know Your Partner Quiz"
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
              Question #{kp.questionNumber} · {kp.question.category} ·{' '}
              {EDITION_LABELS[game.rpsEdition]}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FCF9F5]">
              How Much Do You Know {spotlightName}?
            </h1>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${kp.question.id}-${kp.phase}`}
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="w-full max-w-2xl rounded-2xl bg-[#1A0F15]/95 border border-[#E6B873]/35 p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.55)] space-y-5"
            >
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F9B4BF]">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>
                    {kp.phase === 'SETTING_ANSWER'
                      ? isSpotlight
                        ? 'Lock in YOUR true answer'
                        : `Waiting for ${spotlightName} to pick their true answer`
                      : kp.phase === 'GUESSING'
                        ? isGuesser
                          ? `Guess what ${spotlightName} picked!`
                          : `Waiting for ${guesserName} to guess your answer`
                        : kp.isMatch
                          ? 'Exact Match! Pure Couple Sync!'
                          : 'Missed Guess — Dare Penalty Unlocked!'}
                  </span>
                </span>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FCF9F5] leading-snug">
                  “{kp.question.question}”
                </h2>
              </div>

              {/* Phase 1: Spotlight Partner picks truth OR Phase 2: Guesser picks guess */}
              {((kp.phase === 'SETTING_ANSWER' && isSpotlight) ||
                (kp.phase === 'GUESSING' && isGuesser)) && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {kp.question.options.map((opt) => (
                      <motion.button
                        key={opt}
                        type="button"
                        whileHover={{ scale: 1.015 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() =>
                          kp.phase === 'SETTING_ANSWER'
                            ? onSetTruthAnswer(opt)
                            : onSubmitGuess(opt)
                        }
                        className="p-3.5 rounded-xl bg-[#140B10] hover:bg-[#2B1721] border border-white/12 hover:border-[#E6B873]/60 text-left text-sm text-[#FCF9F5] transition-colors cursor-pointer"
                      >
                        {opt}
                      </motion.button>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!customDraft.trim()) return;
                      if (kp.phase === 'SETTING_ANSWER') {
                        onSetTruthAnswer(customDraft.trim());
                      } else {
                        onSubmitGuess(customDraft.trim());
                      }
                      setCustomDraft('');
                    }}
                    className="pt-2 border-t border-white/10 flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      maxLength={120}
                      value={customDraft}
                      onChange={(e) => setCustomDraft(e.target.value)}
                      placeholder={
                        kp.phase === 'SETTING_ANSWER'
                          ? 'Or write your own true answer...'
                          : 'Or type your exact guess...'
                      }
                      className="flex-1 px-3.5 py-2.5 text-sm bg-[#140B10] border border-white/15 rounded-lg text-[#FCF9F5] placeholder:text-[#7E6760] focus:outline-none focus:border-[#E6B873]"
                    />
                    <button
                      type="submit"
                      disabled={!customDraft.trim()}
                      className="px-4 py-2.5 text-sm font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] disabled:opacity-45 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {kp.phase === 'SETTING_ANSWER'
                        ? 'Lock Truth'
                        : 'Submit Guess'}
                    </button>
                  </form>
                </div>
              )}

              {/* Waiting screen for inactive partner during SETTING_ANSWER or GUESSING */}
              {((kp.phase === 'SETTING_ANSWER' && !isSpotlight) ||
                (kp.phase === 'GUESSING' && !isGuesser)) && (
                <div className="py-6 text-center space-y-2.5">
                  <motion.div
                    animate={{ scale: [1, 1.12, 1] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="inline-block"
                  >
                    <Sparkles className="w-7 h-7 text-[#E6B873] mx-auto" />
                  </motion.div>
                  {kp.phase === 'GUESSING' && kp.truthAnswer && (
                    <div className="text-xs text-[#B79D93]">
                      Your locked answer:{' '}
                      <strong className="text-[#FCF9F5]">{kp.truthAnswer}</strong>
                    </div>
                  )}
                  <p className="text-sm text-[#C7B4AC]">
                    {kp.phase === 'SETTING_ANSWER'
                      ? `${spotlightName} is locking in their honest answer...`
                      : `${guesserName} is thinking carefully before locking their guess...`}
                  </p>
                </div>
              )}

              {/* Phase 3: Reveal Comparison */}
              {(kp.phase === 'REVEAL' || kp.phase === 'DARE') && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-[#140B10] border border-[#E6B873]/40">
                      <div className="text-[11px] font-medium text-[#E6B873] mb-1">
                        {spotlightName}’s True Answer
                      </div>
                      <div className="text-sm font-semibold text-[#FCF9F5]">
                        {kp.truthAnswer}
                      </div>
                    </div>

                    <div
                      className={`p-4 rounded-xl border ${
                        kp.isMatch
                          ? 'bg-[#112E24]/70 border-[#6FE0B4]/55'
                          : 'bg-[#3D1422]/65 border-[#F26B7A]/50'
                      }`}
                    >
                      <div className="text-[11px] font-medium text-[#B79D93] mb-1">
                        {guesserName}’s Guess
                      </div>
                      <div className="text-sm font-semibold text-[#FCF9F5] flex items-center gap-1.5">
                        {kp.isMatch ? (
                          <Check className="w-4 h-4 text-[#6FE0B4] shrink-0" />
                        ) : (
                          <X className="w-4 h-4 text-[#F26B7A] shrink-0" />
                        )}
                        <span>{kp.guessAnswer}</span>
                      </div>
                    </div>
                  </div>

                  {kp.phase === 'REVEAL' && (
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      {!kp.isMatch && isSpotlight && (
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={onSendDare}
                          className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#FCF9F5] bg-[#C8233E] hover:bg-[#E02D4B] rounded-xl shadow-[0_8px_22px_rgba(200,35,62,0.3)] cursor-pointer"
                        >
                          <Flame className="w-4 h-4" />
                          <span>Send 18+ Truth or Dare</span>
                        </motion.button>
                      )}

                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={onNextQuestion}
                        className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#1A0E14] bg-gradient-to-r from-[#E6B873] to-[#F0C98A] rounded-xl shadow-[0_8px_22px_rgba(230,184,115,0.28)] cursor-pointer"
                      >
                        <span>Next Question (Swap Roles)</span>
                        <ArrowRight className="w-4 h-4" />
                      </motion.button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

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
              <span className="text-xs text-[#E6B873] font-normal">
                · {isSpotlight ? 'Spotlight Partner' : 'Guesser'}
              </span>
            </div>
            <div className="text-[#B79D93] tabular-nums whitespace-nowrap">
              Question {kp.questionNumber} · Score {game.you.score} ·{' '}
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

      {/* ACTIVE MISSED-GUESS DARE MODAL */}
      <CoupleDareModal
        activeDare={activeDare}
        yourId={game.you.id}
        partnerName={game.partner?.name ?? 'Partner'}
        rpsEdition={game.rpsEdition}
        contextTitle={`Missed Guess · Q#${kp.questionNumber}`}
        confirmLabel="Confirm & Next Question"
        afterConfirmNote="Once confirmed, roles swap for the next question."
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
                  Pass & Play Turn Handoff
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
                I’m {game.you.name} — Reveal Question
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
