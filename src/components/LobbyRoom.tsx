import React, { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Headphones,
  Heart,
  MessageCircleHeart,
  Play,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { LiveVoiceState } from '../hooks/useVoiceChat';
import type { AppStrings } from '../shared/i18n';
import type {
  ClientGameState,
  GameType,
  RpsEdition,
  VibeLevel,
} from '../shared/types';
import { AmbientBackdrop } from './AmbientBackdrop';
import {
  CoupleWhispersBody,
  LiveVoiceHudControl,
  type SendChatFn,
} from './CoupleHudControls';

interface LobbyRoomProps {
  game: ClientGameState;
  liveVoice: LiveVoiceState;
  strings: AppStrings;
  onSendChat: SendChatFn;
  onUpdateSettings: (
    vibe: VibeLevel,
    longDistanceMode: boolean,
    gameType: GameType,
    rpsEdition: RpsEdition
  ) => void;
  onStartGame: () => void;
  onOpenDareLibrary: () => void;
}

const VIBES: { id: VibeLevel; label: string }[] = [
  { id: 'cozy', label: 'Cozy & Sweet' },
  { id: 'flirty', label: 'Playful & Flirty' },
  { id: 'spicy', label: 'Spicy Date Night' },
  { id: 'mixed', label: 'Surprise Mix' },
];

const RPS_EDITIONS: { id: RpsEdition; label: string }[] = [
  { id: 'cute_romantic', label: 'Cute & Romantic' },
  { id: 'dark_night', label: 'Dark Night' },
  { id: 'both', label: 'Both Mixed' },
];

const QUICK_LOBBY_REACTIONS = [
  'Missed you! ❤️',
  'Ready when you are ✨',
  'Be gentle with dares 🥺',
  'Hop on voice call! 🎧',
];

export const LobbyRoom: React.FC<LobbyRoomProps> = ({
  game,
  liveVoice,
  strings,
  onSendChat,
  onUpdateSettings,
  onStartGame,
  onOpenDareLibrary,
}) => {
  const [copied, setCopied] = useState(false);
  const [burstEmoji, setBurstEmoji] = useState<string | null>(null);
  const isHost = game.you.id === game.hostId;
  const inviteUrl = `${window.location.origin}/?room=${game.roomCode}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  const triggerBurst = (emoji = '❤️') => {
    setBurstEmoji(emoji);
    window.setTimeout(() => setBurstEmoji(null), 900);
  };

  return (
    <main className="relative flex-1 flex items-center justify-center px-4 sm:px-6 py-8 overflow-hidden bg-[radial-gradient(ellipse_at_top,_#3D162E_0%,_#140B10_76%)]">
      <AmbientBackdrop intensity="soft" />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left/Main Couple Lounge Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 rounded-2xl bg-[#1D1017]/94 border border-[#F472B6]/30 p-6 sm:p-8 shadow-2xl space-y-7 backdrop-blur-md flex flex-col justify-between"
        >
          {/* Lounge Header & Invite Link */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
            <div>
              <div className="text-xs font-semibold text-[#F9A8D4] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{strings.lobbyTitlePrefix}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#FBBF24]">{game.roomCode}</span>
              </div>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FCF9F5]">
                {strings.games[game.gameType].title}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#D6C7C0]">
                {strings.lobbySubtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <LiveVoiceHudControl
                liveVoice={liveVoice}
                partnerName={game.partner?.name ?? 'Partner'}
                liveCallLabel={strings.liveCallLabel}
                joinCallLabel={strings.joinCallLabel}
              />
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#2B1822] hover:bg-[#38202D] text-[#FDE68A] border border-[#FBBF24]/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
                    <span>{strings.inviteLinkCopied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{strings.copyInviteLink}</span>
                  </>
                )}
              </motion.button>
            </div>
          </div>

          {/* Couple Seats with Cute Animated Heart Bridge */}
          <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="p-4 rounded-xl bg-gradient-to-br from-[#2B1523] to-[#140B10] border border-[#F472B6]/45 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#F472B6]/30 to-[#FBBF24]/25 text-[#F9A8D4] flex items-center justify-center shrink-0 border border-[#F472B6]/40">
                  {isHost ? (
                    <Crown className="w-5 h-5 text-[#FBBF24]" />
                  ) : (
                    <UserCheck className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#FCF9F5] truncate">
                    {game.you.name} (You)
                  </div>
                  <div className="text-xs text-[#F9A8D4]">
                    {isHost ? 'Table Host · Ready' : 'Guest · Ready'}
                  </div>
                </div>
              </div>
              {liveVoice.joined && !liveVoice.muted && (
                <Headphones className="w-4 h-4 text-[#6EE7B7] shrink-0" />
              )}
            </motion.div>

            {/* Center Heart Bridge on Desktop */}
            <motion.div
              aria-hidden="true"
              animate={
                game.partner
                  ? { scale: [1, 1.14, 1] }
                  : { opacity: [0.55, 1, 0.55] }
              }
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-[#1D1017] border border-[#F472B6]/60 text-[#F472B6] items-center justify-center shadow-lg"
            >
              <Heart className="w-4 h-4" fill={game.partner ? 'currentColor' : 'none'} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.06 }}
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                game.partner
                  ? 'bg-gradient-to-br from-[#132B22] to-[#140B10] border-[#34D399]/55 shadow-[0_0_24px_rgba(52,211,153,0.16)]'
                  : 'bg-[#140B10]/55 border-dashed border-[#F472B6]/30'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <motion.div
                  animate={!game.partner ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                    game.partner
                      ? 'bg-[#34D399]/20 text-[#6EE7B7] border border-[#34D399]/40'
                      : 'bg-[#F472B6]/15 text-[#F9A8D4]'
                  }`}
                >
                  {game.partner ? (
                    <Users className="w-5 h-5" />
                  ) : (
                    <Heart className="w-5 h-5" />
                  )}
                </motion.div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#FCF9F5] truncate">
                    {game.partner ? game.partner.name : strings.waitingForPartner}
                  </div>
                  <div className="text-xs text-[#B79D93]">
                    {game.partner
                      ? game.partner.connected
                        ? strings.seatedReady
                        : strings.reconnecting
                      : strings.copyInviteLink}
                  </div>
                </div>
              </div>
              {liveVoice.partnerJoined && (
                <Headphones className="w-4 h-4 text-[#6EE7B7] shrink-0" />
              )}
            </motion.div>
          </div>

          {/* Game & Dare Deck Settings */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-[#FCF9F5]">
                {strings.tableSettings}
              </span>
              <button
                type="button"
                onClick={onOpenDareLibrary}
                className="text-xs font-medium text-[#FBBF24] hover:underline underline-offset-4 cursor-pointer"
              >
                {strings.customDares} ({game.customDares.length})
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                ['uno', 'rps', 'chess', 'smash_pass', 'know_partner'] as const
              ).map((gId) => (
                <button
                  key={gId}
                  type="button"
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings(
                      game.vibe,
                      game.longDistanceMode,
                      gId,
                      game.rpsEdition
                    )
                  }
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors truncate ${
                    isHost ? 'cursor-pointer' : 'cursor-default opacity-80'
                  } ${
                    game.gameType === gId
                      ? 'bg-[#F472B6]/20 border-[#F472B6] text-[#FCF9F5]'
                      : 'bg-[#140B10] border-white/10 text-[#B79D93] hover:text-[#FCF9F5]'
                  }`}
                >
                  {strings.games[gId].title}
                </button>
              ))}
            </div>

            {game.gameType === 'uno' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {VIBES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    disabled={!isHost}
                    onClick={() =>
                      onUpdateSettings(
                        v.id,
                        game.longDistanceMode,
                        game.gameType,
                        game.rpsEdition
                      )
                    }
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                      isHost ? 'cursor-pointer' : 'cursor-default opacity-80'
                    } ${
                      game.vibe === v.id
                        ? 'bg-[#FBBF24]/20 border-[#FBBF24] text-[#FCF9F5]'
                        : 'bg-[#140B10] border-white/10 text-[#B79D93]'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {RPS_EDITIONS.map((ed) => (
                  <button
                    key={ed.id}
                    type="button"
                    disabled={!isHost}
                    onClick={() =>
                      onUpdateSettings(
                        game.vibe,
                        game.longDistanceMode,
                        game.gameType,
                        ed.id
                      )
                    }
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                      isHost ? 'cursor-pointer' : 'cursor-default opacity-80'
                    } ${
                      game.rpsEdition === ed.id
                        ? 'bg-[#FBBF24]/20 border-[#FBBF24] text-[#FCF9F5]'
                        : 'bg-[#140B10] border-white/10 text-[#B79D93]'
                    }`}
                  >
                    {ed.label}
                  </button>
                ))}
              </div>
            )}

            <label
              className={`inline-flex items-center gap-3 select-none ${
                isHost ? 'cursor-pointer' : 'opacity-80'
              }`}
            >
              <input
                type="checkbox"
                disabled={!isHost}
                checked={game.longDistanceMode}
                onChange={(e) =>
                  onUpdateSettings(
                    game.vibe,
                    e.target.checked,
                    game.gameType,
                    game.rpsEdition
                  )
                }
                className="w-4 h-4 accent-[#F472B6] rounded"
              />
              <span className="text-xs sm:text-sm text-[#D6C7C0]">
                {strings.longDistanceMode} ({strings.longDistanceHint})
              </span>
            </label>
          </div>

          {/* Start Action Footer */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[#C7B4AC]">
              {isHost
                ? game.partner
                  ? `${game.partner.name} · ${strings.seatedReady}`
                  : strings.waitingForPartner
                : `Waiting for ${game.partner?.name ?? 'host'}...`}
            </p>

            {isHost && (
              <motion.button
                type="button"
                disabled={!game.partner}
                whileHover={game.partner ? { scale: 1.03 } : undefined}
                whileTap={game.partner ? { scale: 0.97 } : undefined}
                onClick={onStartGame}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-[#1A0E14] bg-gradient-to-r from-[#F9A8D4] via-[#FBBF24] to-[#FDE68A] hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_22px_rgba(244,114,182,0.3)]"
              >
                <Play className="w-4 h-4" fill="currentColor" />
                <span>{strings.startMatch}</span>
              </motion.button>
            )}
          </div>
        </motion.section>

        {/* Right Column: Pre-Game Live Voice & Couple Whispers */}
        <motion.aside
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 rounded-2xl bg-[#190F15]/95 border border-[#C084FC]/30 shadow-2xl flex flex-col h-[500px] lg:h-auto lg:min-h-[540px] overflow-hidden relative backdrop-blur-md"
        >
          <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between bg-[#22121D]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#FCF9F5]">
              <MessageCircleHeart className="w-4 h-4 text-[#F472B6]" />
              <span>Couple Whispers & {strings.liveCallLabel}</span>
            </div>
            {burstEmoji && (
              <motion.span
                initial={{ opacity: 0, y: 6, scale: 0.6 }}
                animate={{ opacity: 1, y: -4, scale: 1.25 }}
                className="text-lg leading-none"
              >
                {burstEmoji}
              </motion.span>
            )}
          </div>

          <CoupleWhispersBody
            messages={game.messages}
            yourId={game.you.id}
            partnerName={game.partner?.name ?? 'Partner'}
            quickReactions={QUICK_LOBBY_REACTIONS}
            onSendChat={onSendChat}
            onTriggerHeartBurst={triggerBurst}
            liveVoice={liveVoice}
          />
        </motion.aside>
      </div>
    </main>
  );
};
