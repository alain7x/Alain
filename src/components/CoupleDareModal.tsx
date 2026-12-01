import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Heart,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ActiveDareState, RpsEdition } from '../shared/types';
import {
  CoupleTimerControl,
  VoiceMicButton,
  type SendChatFn,
} from './CoupleHudControls';

const EDITION_LABELS: Record<RpsEdition, string> = {
  cute_romantic: 'Cute & Naughty 18+',
  dark_night: 'Dark Night 18+',
  both: 'Cute & Dark Mix 18+',
};

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface CoupleDareModalProps {
  activeDare: ActiveDareState | null;
  yourId: string;
  partnerName: string;
  rpsEdition: RpsEdition;
  contextTitle: string;
  confirmLabel?: string;
  afterConfirmNote?: string;
  onSelectDare: (params: { dareId?: string; customText?: string }) => void;
  onShuffleDareOptions: () => void;
  onSubmitDareDone: () => void;
  onDeclineDare: (reason?: string) => void;
  onVerifyDare: (approved: boolean) => void;
  onSendChat: SendChatFn;
  onTriggerHeartBurst: (emoji?: string) => void;
}

export const CoupleDareModal: React.FC<CoupleDareModalProps> = ({
  activeDare,
  yourId,
  partnerName,
  rpsEdition,
  contextTitle,
  confirmLabel = 'Confirm & Continue',
  afterConfirmNote = 'Once confirmed, the game continues right away.',
  onSelectDare,
  onShuffleDareOptions,
  onSubmitDareDone,
  onDeclineDare,
  onVerifyDare,
  onSendChat,
  onTriggerHeartBurst,
}) => {
  const [customDareDraft, setCustomDareDraft] = useState('');
  const [dareSeconds, setDareSeconds] = useState(0);
  const [skipReasonOpen, setSkipReasonOpen] = useState(false);
  const [skipReasonText, setSkipReasonText] = useState('');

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

  return (
    <AnimatePresence>
      {activeDare && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="couple-dare-modal-title"
        >
          <motion.div
            key={`${activeDare.id}-${activeDare.status}`}
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="w-full max-w-lg rounded-2xl bg-[#1F1219] border border-[#E6B873]/45 p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.65)] space-y-5 max-h-[92vh] overflow-y-auto custom-scrollbar"
          >
            {activeDare.status === 'CHOOSING_DARE' &&
              activeDare.issuedByPlayerId === yourId && (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-[#E6B873]">
                        {contextTitle} · {EDITION_LABELS[rpsEdition]}
                      </div>
                      <h2
                        id="couple-dare-modal-title"
                        className="mt-0.5 font-display text-2xl font-bold text-[#FCF9F5]"
                      >
                        Send a Truth or Dare to {partnerName}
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
                            {opt.kind === 'truth'
                              ? 'Truth Question'
                              : 'Dare Challenge'}
                          </span>{' '}
                          · {opt.vibe === 'spicy' ? 'Dark Night' : 'Cute & Naughty'}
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
                      placeholder="Or write your own custom truth or dare..."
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
              activeDare.targetPlayerId === yourId && (
                <div className="py-6 text-center space-y-3">
                  <motion.div
                    animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.1, 1] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="inline-block"
                  >
                    <Sparkles className="w-8 h-8 text-[#E6B873] mx-auto" />
                  </motion.div>
                  <div className="text-xs font-medium text-[#E6B873]">
                    {contextTitle}
                  </div>
                  <h2
                    id="couple-dare-modal-title"
                    className="font-display text-2xl font-bold text-[#FCF9F5]"
                  >
                    {partnerName} is picking your Truth or Dare...
                  </h2>
                  <p className="text-sm text-[#C7B4AC]">
                    Complete it sincerely—or skip with a cute excuse (+1 bonus pt to{' '}
                    {partnerName}).
                  </p>
                </div>
              )}

            {activeDare.status === 'AWAITING_EXECUTION' &&
              activeDare.targetPlayerId === yourId && (
                <>
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#E6B873]">
                    <div className="flex items-center gap-2">
                      <motion.span
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                      >
                        <Heart className="w-4 h-4" fill="currentColor" />
                      </motion.span>
                      <span>
                        {activeDare.selectedDare?.kind === 'truth'
                          ? 'Truth'
                          : 'Dare'}{' '}
                        from {partnerName} · {contextTitle}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[#D6C7C0] tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#E6B873]" />
                      {formatElapsed(dareSeconds)}
                    </span>
                  </div>

                  <h2
                    id="couple-dare-modal-title"
                    className="font-display text-2xl font-bold text-[#FCF9F5] leading-snug"
                  >
                    {activeDare.selectedDare?.text}
                  </h2>

                  {activeDare.nudgeCount > 0 && (
                    <p className="text-xs text-[#F29BA8]">
                      {partnerName} nudged you — give it one more genuine try!
                    </p>
                  )}

                  <div className="space-y-2">
                    <CoupleTimerControl variant="inline" defaultSeconds={30} />
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#140B10] border border-white/10">
                      <span className="text-xs text-[#C7B4AC]">
                        Need a voice note for this prompt?
                      </span>
                      <VoiceMicButton
                        label="Record Voice Note"
                        onSendVoice={(audioDataUrl, audioDurationSec) => {
                          onTriggerHeartBurst('🎙️');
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
                          'Saving this one for tonight together',
                          'Too shy — I owe you a long kiss!',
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
              activeDare.issuedByPlayerId === yourId && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-medium text-[#E6B873]">
                    <span>Waiting on {partnerName}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#D6C7C0] tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#E6B873]" />
                      {formatElapsed(dareSeconds)}
                    </span>
                  </div>
                  <h2
                    id="couple-dare-modal-title"
                    className="font-display text-xl font-bold text-[#FCF9F5] leading-snug"
                  >
                    “{activeDare.selectedDare?.text}”
                  </h2>
                  <p className="text-sm text-[#C7B4AC]">
                    {partnerName} is completing your{' '}
                    {activeDare.selectedDare?.kind === 'truth'
                      ? 'truth'
                      : 'dare'}
                    !
                  </p>
                </div>
              )}

            {activeDare.status === 'AWAITING_VERIFICATION' &&
              activeDare.issuedByPlayerId === yourId && (
                <>
                  <div className="text-xs font-medium text-[#E6B873]">
                    Confirm Partner’s{' '}
                    {activeDare.selectedDare?.kind === 'truth'
                      ? 'Truth'
                      : 'Dare'}
                  </div>
                  <h2
                    id="couple-dare-modal-title"
                    className="font-display text-xl font-bold text-[#FCF9F5]"
                  >
                    Did {partnerName} complete this?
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
                      <span>{confirmLabel}</span>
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
              activeDare.targetPlayerId === yourId && (
                <div className="py-6 text-center space-y-3">
                  <motion.div
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="inline-block"
                  >
                    <Heart
                      className="w-8 h-8 text-[#E6B873] mx-auto"
                      fill="currentColor"
                    />
                  </motion.div>
                  <h2
                    id="couple-dare-modal-title"
                    className="font-display text-2xl font-bold text-[#FCF9F5]"
                  >
                    Waiting for {partnerName} to confirm...
                  </h2>
                  <p className="text-sm text-[#C7B4AC]">{afterConfirmNote}</p>
                </div>
              )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
