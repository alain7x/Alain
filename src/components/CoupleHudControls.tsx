import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Headphones,
  Mic,
  MicOff,
  Pause,
  PhoneCall,
  PhoneOff,
  Play,
  RotateCcw,
  Send,
  Smile,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LiveVoiceState } from '../hooks/useVoiceChat';
import type { ChatMessage } from '../shared/types';
import { soundFX } from '../utils/sound';

const TIMER_PRESETS = [
  { label: '15s', seconds: 15 },
  { label: '30s', seconds: 30 },
  { label: '60s', seconds: 60 },
  { label: '2m', seconds: 120 },
];

const QUICK_EMOJI_REACTIONS: Array<{ emoji: string; label: string }> = [
  { emoji: '❤️', label: 'Love you' },
  { emoji: '😘', label: 'Sending a kiss' },
  { emoji: '🔥', label: 'So hot!' },
  { emoji: '😳', label: 'Blushing hard' },
  { emoji: '🤭', label: 'Teasing you' },
  { emoji: '🫶', label: 'All yours' },
];

const EMOJI_GROUPS: Record<'love' | 'flirty' | 'playful', string[]> = {
  love: [
    '❤️',
    '🥰',
    '😘',
    '😍',
    '🫶',
    '💓',
    '💘',
    '🌹',
    '🧸',
    '🥺',
    '✨',
    '🌙',
  ],
  flirty: [
    '💋',
    '🔥',
    '😏',
    '😈',
    '😳',
    '🫣',
    '😉',
    '👀',
    '🤭',
    '🦋',
    '🍷',
    '🖤',
  ],
  playful: [
    '😂',
    '🙈',
    '😜',
    '🎉',
    '🙌',
    '🥂',
    '🃏',
    '👑',
    '💫',
    '🍓',
    '😇',
    '💥',
  ],
};

function isPureEmojiMessage(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 14) return false;
  // Match 1 to 3 emojis/heart/symbol clusters with optional whitespace
  return /^[\p{Extended_Pictographic}\uFE0F\u200D\s]{1,12}$/u.test(trimmed) &&
    !/[a-zA-Z0-9]/.test(trimmed);
}

export function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface SendChatFn {
  (
    text: string,
    kind: 'chat' | 'reaction' | 'voice',
    extra?: { emoji?: string; audioDataUrl?: string; audioDurationSec?: number }
  ): void;
}

/* -------------------------------------------------------------------------- */
/* Couple Countdown Timer                                                     */
/* -------------------------------------------------------------------------- */

interface CoupleTimerControlProps {
  variant?: 'hud' | 'inline';
  defaultSeconds?: number;
}

export const CoupleTimerControl: React.FC<CoupleTimerControlProps> = ({
  variant = 'hud',
  defaultSeconds = 30,
}) => {
  const [open, setOpen] = useState(false);
  const [duration, setDuration] = useState(defaultSeconds);
  const [remaining, setRemaining] = useState(defaultSeconds);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          setFinished(true);
          soundFX.timerDone();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!open || variant !== 'hud') return;
    const onDocClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open, variant]);

  const selectPreset = (secs: number) => {
    setDuration(secs);
    setRemaining(secs);
    setFinished(false);
    setRunning(true);
  };

  const toggleRun = () => {
    if (remaining === 0) {
      setRemaining(duration);
      setFinished(false);
      setRunning(true);
      return;
    }
    setFinished(false);
    setRunning((r) => !r);
  };

  const resetTimer = () => {
    setRunning(false);
    setFinished(false);
    setRemaining(duration);
  };

  if (variant === 'inline') {
    return (
      <div className="p-3 rounded-xl bg-[#140B10] border border-white/10 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Clock
            className={`w-4 h-4 ${
              finished
                ? 'text-[#6FE0B4]'
                : running
                  ? 'text-[#E6B873]'
                  : 'text-[#B79D93]'
            }`}
          />
          <span className="font-mono text-sm font-bold text-[#FCF9F5] tabular-nums">
            {formatMmSs(remaining)}
          </span>
          {finished && (
            <span className="text-xs font-semibold text-[#6FE0B4]">
              Time’s up!
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {TIMER_PRESETS.map((p) => (
            <button
              key={p.seconds}
              type="button"
              onClick={() => selectPreset(p.seconds)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                duration === p.seconds && running
                  ? 'bg-[#E6B873] text-[#1A0E14] border-[#E6B873]'
                  : 'bg-[#1F1219] text-[#D6C7C0] border-white/10 hover:border-[#E6B873]/40'
              }`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={toggleRun}
            aria-label={running ? 'Pause timer' : 'Start timer'}
            className="p-1.5 rounded-md bg-[#E6B873] hover:bg-[#F0C98A] text-[#1A0E14] cursor-pointer"
          >
            {running ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            onClick={resetTimer}
            aria-label="Reset timer"
            className="p-1.5 rounded-md bg-[#24161D] hover:bg-[#321E28] text-[#D6C7C0] border border-white/10 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen((v) => !v)}
        aria-label="Toggle couple timer"
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          running || finished
            ? 'bg-[#E6B873] text-[#1A0E14] border-[#E6B873] font-semibold'
            : 'bg-[#24161D] hover:bg-[#321E28] text-[#E6B873] border-[#E6B873]/30'
        }`}
      >
        <Clock className="w-3.5 h-3.5" />
        <span className="font-mono tabular-nums">
          {running || remaining !== duration || finished
            ? formatMmSs(remaining)
            : 'Timer'}
        </span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2 w-64 p-4 rounded-xl bg-[#1D1017] border border-[#E6B873]/35 shadow-2xl z-50 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#FCF9F5]">
                Dare Countdown Timer
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-[#9D857C] hover:text-[#FCF9F5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="py-2 text-center rounded-lg bg-[#140B10] border border-white/10">
              <div
                className={`font-mono text-2xl font-bold tabular-nums ${
                  finished ? 'text-[#6FE0B4]' : 'text-[#FCF9F5]'
                }`}
              >
                {formatMmSs(remaining)}
              </div>
              {finished && (
                <div className="text-[11px] font-medium text-[#6FE0B4] mt-0.5">
                  Time’s up!
                </div>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {TIMER_PRESETS.map((p) => (
                <button
                  key={p.seconds}
                  type="button"
                  onClick={() => selectPreset(p.seconds)}
                  className={`py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    duration === p.seconds
                      ? 'bg-[#E6B873]/20 border-[#E6B873] text-[#E6B873]'
                      : 'bg-[#140B10] border-white/10 text-[#D6C7C0] hover:border-white/25'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleRun}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-lg cursor-pointer"
              >
                {running ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" fill="currentColor" />
                    <span>Start</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-[#D6C7C0] bg-[#2B1822] hover:bg-[#38202D] rounded-lg border border-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Live Voice Call HUD Control (WebRTC Online Rooms)                          */
/* -------------------------------------------------------------------------- */

interface LiveVoiceHudControlProps {
  liveVoice: LiveVoiceState;
  partnerName: string;
  liveCallLabel?: string;
  joinCallLabel?: string;
}

export const LiveVoiceHudControl: React.FC<LiveVoiceHudControlProps> = ({
  liveVoice,
  partnerName,
  liveCallLabel = 'Live Call',
  joinCallLabel = 'Join Call',
}) => {
  const [localInfoOpen, setLocalInfoOpen] = useState(false);

  if (!liveVoice.isOnlineRoom) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setLocalInfoOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F9A8D4] bg-[#24161D] hover:bg-[#321E28] border border-[#F472B6]/35 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Headphones className="w-3.5 h-3.5 text-[#F472B6]" />
          <span className="hidden sm:inline">{liveCallLabel}</span>
        </button>
        <AnimatePresence>
          {localInfoOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="absolute right-0 mt-2 w-64 p-3.5 rounded-xl bg-[#1D1017] border border-[#F472B6]/40 shadow-2xl z-50 space-y-2 text-xs text-[#D6C7C0]"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#FCF9F5]">
                  Live Voice Call
                </span>
                <button
                  type="button"
                  onClick={() => setLocalInfoOpen(false)}
                  className="p-0.5 text-[#9D857C] hover:text-[#FCF9F5] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="leading-relaxed text-[#B79D93]">
                Real-time two-way voice calling works in{' '}
                <strong className="text-[#FCF9F5]">Online Rooms</strong> across every game & lobby. In Pass & Play or Solo, use the{' '}
                <strong className="text-[#F9A8D4]">Mic</strong> button in chat to send voice notes!
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  const activelyTalking = liveVoice.partnerSpeaking || liveVoice.youSpeaking;

  return (
    <div className="relative flex items-center gap-1.5">
      {!liveVoice.joined ? (
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => liveVoice.joinVoice()}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            liveVoice.partnerJoined
              ? 'bg-gradient-to-r from-[#10B981]/30 to-[#34D399]/25 hover:from-[#10B981]/40 text-[#6EE7B7] border-[#34D399]/65 shadow-[0_0_14px_rgba(52,211,153,0.22)]'
              : 'bg-[#24161D] hover:bg-[#321E28] text-[#6EE7B7] border-[#34D399]/40'
          }`}
        >
          <PhoneCall className="w-3.5 h-3.5" />
          <span>
            {liveVoice.partnerJoined ? `${joinCallLabel} · ${partnerName}` : liveCallLabel}
          </span>
        </motion.button>
      ) : (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#102920] border border-[#34D399]/60 text-xs shadow-[0_0_16px_rgba(52,211,153,0.18)]">
          {/* Animated 3-bar voice wave */}
          <div className="flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
            {[0.45, 0.9, 0.6].map((h, i) => (
              <motion.span
                key={i}
                animate={
                  activelyTalking
                    ? { scaleY: [0.35, 1, 0.35] }
                    : { scaleY: h * 0.55 }
                }
                transition={
                  activelyTalking
                    ? { duration: 0.55, delay: i * 0.1, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 0.2 }
                }
                className="w-0.5 h-full rounded-full bg-[#6EE7B7] origin-bottom"
              />
            ))}
          </div>
          <span className="text-[11px] font-semibold text-[#6EE7B7] px-0.5 whitespace-nowrap">
            {liveVoice.connectionState === 'connected'
              ? liveVoice.partnerSpeaking
                ? `${partnerName}`
                : liveCallLabel
              : liveVoice.partnerJoined
                ? 'Connecting'
                : 'Waiting'}
          </span>
          <button
            type="button"
            onClick={liveVoice.toggleMute}
            aria-label={liveVoice.muted ? 'Unmute microphone' : 'Mute microphone'}
            title={liveVoice.muted ? 'Unmute mic' : 'Mute mic'}
            className={`p-1 rounded cursor-pointer ${
              liveVoice.muted
                ? 'bg-[#F43F5E]/35 text-[#FDA4AF]'
                : 'bg-[#34D399]/25 text-[#6EE7B7] hover:bg-[#34D399]/40'
            }`}
          >
            {liveVoice.muted ? (
              <MicOff className="w-3.5 h-3.5" />
            ) : (
              <Mic className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={liveVoice.toggleDeafen}
            aria-label={liveVoice.deafened ? 'Unmute partner audio' : 'Mute partner audio'}
            title={liveVoice.deafened ? 'Hear partner' : 'Mute partner audio'}
            className={`p-1 rounded cursor-pointer ${
              liveVoice.deafened
                ? 'bg-[#F43F5E]/35 text-[#FDA4AF]'
                : 'text-[#D6C7C0] hover:bg-white/10'
            }`}
          >
            {liveVoice.deafened ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={liveVoice.leaveVoice}
            aria-label="Leave voice chat"
            title="Leave voice call"
            className="p-1 rounded bg-[#F43F5E]/25 hover:bg-[#F43F5E]/45 text-[#FDA4AF] cursor-pointer"
          >
            <PhoneOff className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {liveVoice.voiceError && (
        <div className="absolute right-0 top-full mt-1.5 w-60 p-2.5 rounded-lg bg-[#2B1520] border border-[#F43F5E]/60 text-[11px] text-[#FDA4AF] shadow-xl z-50 flex items-start justify-between gap-2">
          <span>{liveVoice.voiceError}</span>
          <button
            type="button"
            onClick={liveVoice.dismissError}
            className="text-[#FDA4AF] hover:text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Voice Note Mic Recorder                                                    */
/* -------------------------------------------------------------------------- */

interface VoiceMicButtonProps {
  onSendVoice: (audioDataUrl: string, durationSec: number) => void;
  compact?: boolean;
  label?: string;
}

export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({
  onSendVoice,
  compact = false,
  label = 'Mic',
}) => {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const cancelledRef = useRef(false);

  const cleanupStream = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
  };

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      cleanupStream();
    };
  }, []);

  const stopAndSend = () => {
    cancelledRef.current = false;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const cancelRecording = () => {
    cancelledRef.current = true;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      cleanupStream();
      setRecording(false);
      setElapsed(0);
    }
  };

  const startRecording = async () => {
    setMicError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicError('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
      ];
      const mimeType = preferredTypes.find((t) =>
        MediaRecorder.isTypeSupported(t)
      );

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      chunksRef.current = [];
      cancelledRef.current = false;
      elapsedRef.current = 0;
      setElapsed(0);
      setRecording(true);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const finalDuration = Math.max(1, elapsedRef.current);
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        cleanupStream();
        setRecording(false);
        setElapsed(0);

        if (cancelledRef.current || blob.size === 0) return;

        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            onSendVoice(reader.result, finalDuration);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(250);

      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
        if (elapsedRef.current >= 25) {
          stopAndSend();
        }
      }, 1000);
    } catch {
      cleanupStream();
      setRecording(false);
      setMicError('Microphone permission denied or unavailable.');
    }
  };

  return (
    <div className="relative inline-flex items-center">
      {!recording ? (
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          onClick={startRecording}
          aria-label="Record voice note"
          title="Record voice note (up to 25s)"
          className={
            compact
              ? 'p-2 rounded-lg bg-[#2B1822] hover:bg-[#3A212E] text-[#F9B4BF] border border-[#F26B7A]/30 transition-colors cursor-pointer shrink-0'
              : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F9B4BF] bg-[#2B1520] hover:bg-[#3A1B2B] border border-[#F26B7A]/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer'
          }
        >
          <Mic className="w-3.5 h-3.5 text-[#F26B7A]" />
          {!compact && <span>{label}</span>}
        </motion.button>
      ) : (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#C8233E]/25 border border-[#F26B7A]/60 text-xs text-[#FCF9F5]">
          <motion.span
            animate={{ scale: [1, 1.35, 1] }}
            transition={{ duration: 0.9, repeat: Infinity }}
            className="w-2 h-2 rounded-full bg-[#F26B7A]"
          />
          <span className="font-mono tabular-nums text-[11px]">
            0:{String(elapsed).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={stopAndSend}
            aria-label="Send voice note"
            className="p-1 rounded bg-[#E6B873] text-[#1A0E14] hover:bg-[#F0C98A] cursor-pointer"
          >
            <Square className="w-3 h-3" fill="currentColor" />
          </button>
          <button
            type="button"
            onClick={cancelRecording}
            aria-label="Cancel voice recording"
            className="p-1 rounded text-[#F9B4BF] hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {micError && (
        <div className="absolute right-0 top-full mt-1.5 w-56 p-2 rounded-lg bg-[#2B1520] border border-[#C8233E]/60 text-[11px] text-[#F9B4BF] shadow-xl z-50">
          <div className="flex items-start justify-between gap-2">
            <span>{micError}</span>
            <button
              type="button"
              onClick={() => setMicError(null)}
              className="text-[#F9B4BF] hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Voice Note Player                                                          */
/* -------------------------------------------------------------------------- */

const VoiceMessagePlayer: React.FC<{
  audioDataUrl: string;
  durationSec?: number;
}> = ({ audioDataUrl, durationSec }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().catch(() => setPlaying(false));
      setPlaying(true);
    }
  };

  return (
    <div className="flex items-center gap-2.5 pt-0.5">
      <audio
        ref={audioRef}
        src={audioDataUrl}
        onEnded={() => setPlaying(false)}
        preload="metadata"
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className="w-7 h-7 rounded-full bg-[#E6B873] text-[#1A0E14] flex items-center justify-center shrink-0 cursor-pointer"
      >
        {playing ? (
          <Pause className="w-3.5 h-3.5" />
        ) : (
          <Play className="w-3.5 h-3.5 ml-0.5" fill="currentColor" />
        )}
      </button>
      <div className="flex-1 flex items-center gap-1 h-4">
        {[0.45, 0.8, 0.55, 1, 0.65, 0.9, 0.5, 0.75].map((h, i) => (
          <motion.span
            key={i}
            animate={playing ? { scaleY: [h, 1, 0.35, h] } : { scaleY: h }}
            transition={
              playing
                ? { duration: 0.7, delay: i * 0.06, repeat: Infinity }
                : undefined
            }
            className="w-1 h-full rounded-full bg-[#E6B873]/75 origin-center"
          />
        ))}
      </div>
      <span className="font-mono text-[11px] text-[#D6C7C0] tabular-nums">
        0:{String(durationSec ?? 3).padStart(2, '0')}
      </span>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Couple Whispers Chat Rail / Drawer Body (Emoji Picker + Live Voice Bar)    */
/* -------------------------------------------------------------------------- */

interface CoupleWhispersBodyProps {
  messages: ChatMessage[];
  yourId: string;
  partnerName?: string;
  quickReactions: string[];
  onSendChat: SendChatFn;
  onTriggerHeartBurst: (emoji?: string) => void;
  liveVoice?: LiveVoiceState;
}

export const CoupleWhispersBody: React.FC<CoupleWhispersBodyProps> = ({
  messages,
  yourId,
  partnerName = 'Partner',
  quickReactions,
  onSendChat,
  onTriggerHeartBurst,
  liveVoice,
}) => {
  const [chatDraft, setChatDraft] = useState('');
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [emojiTab, setEmojiTab] = useState<'love' | 'flirty' | 'playful'>('love');
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    if (isPureEmojiMessage(trimmed)) {
      onTriggerHeartBurst(trimmed.slice(0, 4));
      onSendChat(trimmed, 'chat', { emoji: trimmed.slice(0, 4) });
    } else {
      onSendChat(trimmed, 'chat');
    }
    setChatDraft('');
    setEmojiPickerOpen(false);
  };

  const handlePickComposerEmoji = (em: string) => {
    setChatDraft((prev) => `${prev}${em}`.slice(0, 200));
    inputRef.current?.focus();
  };

  return (
    <>
      {/* Live Voice Room Bar inside Chat */}
      {liveVoice && liveVoice.isOnlineRoom && (
        <div className="px-3 py-2.5 border-b border-white/10 bg-[#1A1016] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FCF9F5]">
              <Headphones className="w-3.5 h-3.5 text-[#6FE0B4] shrink-0" />
              <span className="truncate">Live Voice Chat</span>
            </div>
            <div className="text-[11px] text-[#9D857C] truncate">
              {liveVoice.joined
                ? liveVoice.connectionState === 'connected'
                  ? liveVoice.partnerMuted
                    ? `${partnerName} muted`
                    : liveVoice.partnerSpeaking
                      ? `${partnerName} is speaking...`
                      : `Connected with ${partnerName}`
                  : liveVoice.partnerJoined
                    ? `Connecting to ${partnerName}...`
                    : `Waiting for ${partnerName} to join`
                : liveVoice.partnerJoined
                  ? `${partnerName} is in voice chat`
                  : 'Tap Join to talk live while playing'}
            </div>
          </div>

          {!liveVoice.joined ? (
            <button
              type="button"
              onClick={() => liveVoice.joinVoice()}
              className="px-3 py-1.5 text-xs font-semibold text-[#1A0E14] bg-[#6FE0B4] hover:bg-[#89E8C4] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Join Voice
            </button>
          ) : (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={liveVoice.toggleMute}
                aria-label={liveVoice.muted ? 'Unmute mic' : 'Mute mic'}
                className={`p-1.5 rounded-lg border cursor-pointer ${
                  liveVoice.muted
                    ? 'bg-[#C8233E]/25 border-[#F26B7A]/40 text-[#F9B4BF]'
                    : 'bg-[#21966B]/25 border-[#21966B]/50 text-[#6FE0B4]'
                }`}
              >
                {liveVoice.muted ? (
                  <MicOff className="w-3.5 h-3.5" />
                ) : (
                  <Mic className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={liveVoice.leaveVoice}
                aria-label="Leave voice chat"
                className="p-1.5 rounded-lg bg-[#C8233E]/25 hover:bg-[#C8233E]/45 border border-[#C8233E]/50 text-[#F9B4BF] cursor-pointer"
              >
                <PhoneOff className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick Emoji Tap Reactions */}
      <div className="px-3 pt-2.5 pb-2 border-b border-white/10 space-y-2">
        <div className="grid grid-cols-6 gap-1">
          {QUICK_EMOJI_REACTIONS.map((item) => (
            <motion.button
              key={item.emoji}
              type="button"
              whileHover={{ scale: 1.12 }}
              whileTap={{ scale: 0.88 }}
              title={item.label}
              aria-label={`Send ${item.label} emoji reaction`}
              onClick={() => {
                onTriggerHeartBurst(item.emoji);
                onSendChat(`${item.emoji} ${item.label}`, 'reaction', {
                  emoji: item.emoji,
                });
              }}
              className="py-1.5 text-base leading-none rounded-lg bg-[#24161D] hover:bg-[#321E28] border border-white/8 transition-colors cursor-pointer flex items-center justify-center"
            >
              {item.emoji}
            </motion.button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {quickReactions.map((react) => (
            <motion.button
              key={react}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                onTriggerHeartBurst();
                onSendChat(react, 'reaction');
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#24161D] hover:bg-[#321E28] text-[#E2D5CF] border border-white/8 transition-colors truncate cursor-pointer"
            >
              {react}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 custom-scrollbar">
        {messages.length === 0 && (
          <p className="text-xs text-[#9D857C] text-center py-6">
            Send a note, tap an emoji, or use the mic to talk & whisper.
          </p>
        )}
        {messages.map((m) => {
          const jumboEmoji = m.kind !== 'system' && m.kind !== 'voice' && isPureEmojiMessage(m.text);
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className={
                m.kind === 'system'
                  ? 'text-[11px] text-[#9D857C] italic text-center py-0.5'
                  : m.senderId === yourId
                    ? 'ml-6 p-2.5 rounded-xl bg-[#2E1A24] text-xs text-[#FCF9F5]'
                    : 'mr-6 p-2.5 rounded-xl bg-[#1F1219] border border-white/10 text-xs text-[#E2D5CF]'
              }
            >
              {m.kind !== 'system' && (
                <div className="text-[10px] font-semibold text-[#E6B873] mb-0.5">
                  {m.senderId === yourId ? 'You' : m.senderName}
                </div>
              )}
              {m.kind === 'voice' && m.audioDataUrl ? (
                <VoiceMessagePlayer
                  audioDataUrl={m.audioDataUrl}
                  durationSec={m.audioDurationSec}
                />
              ) : (
                <div className={jumboEmoji ? 'text-2xl leading-snug tracking-wide' : 'break-words'}>
                  {m.text}
                </div>
              )}
            </motion.div>
          );
        })}
        <div ref={chatEndRef} />
      </div>

      {/* Expandable Emoji Picker Popover */}
      <div className="relative">
        <AnimatePresence>
          {emojiPickerOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="mx-3 mb-2 p-2.5 rounded-xl bg-[#1F1219] border border-[#E6B873]/35 shadow-2xl space-y-2"
            >
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#140B10]">
                  {(['love', 'flirty', 'playful'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setEmojiTab(tab)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md capitalize cursor-pointer whitespace-nowrap ${
                        emojiTab === tab
                          ? 'bg-[#E6B873] text-[#1A0E14]'
                          : 'text-[#B79D93] hover:text-[#FCF9F5]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setEmojiPickerOpen(false)}
                  aria-label="Close emoji picker"
                  className="p-1 text-[#9D857C] hover:text-[#FCF9F5] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-6 gap-1">
                {EMOJI_GROUPS[emojiTab].map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handlePickComposerEmoji(em)}
                    className="py-1.5 text-lg leading-none rounded-lg hover:bg-[#2E1A24] transition-colors cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat + Emoji + Voice Note Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-3 border-t border-white/10 flex items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => setEmojiPickerOpen((v) => !v)}
            aria-label="Toggle emoji picker"
            title="Add emojis"
            className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              emojiPickerOpen
                ? 'bg-[#E6B873] text-[#1A0E14] border-[#E6B873]'
                : 'bg-[#24161D] hover:bg-[#321E28] text-[#E6B873] border-white/12'
            }`}
          >
            <Smile className="w-4 h-4" />
          </button>

          <input
            ref={inputRef}
            type="text"
            maxLength={200}
            value={chatDraft}
            onChange={(e) => setChatDraft(e.target.value)}
            placeholder="Message or emoji..."
            className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#1F1219] border border-white/15 rounded-lg text-[#FCF9F5] placeholder:text-[#7E6760] focus:outline-none focus:border-[#E6B873]"
          />

          <VoiceMicButton
            compact
            onSendVoice={(audioDataUrl, audioDurationSec) =>
              onSendChat('Voice Note', 'voice', {
                audioDataUrl,
                audioDurationSec,
              })
            }
          />

          <button
            type="submit"
            aria-label="Send message"
            className="p-2 rounded-lg bg-[#E6B873] hover:bg-[#F0C98A] text-[#1A0E14] cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </>
  );
};
