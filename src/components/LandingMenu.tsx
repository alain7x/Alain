import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Flame,
  Globe,
  Headphones,
  Heart,
  HelpCircle,
  KeyRound,
  Laptop,
  Music,
  Sparkles,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CURATED_DARES, resolveDareDisplayText } from '../shared/dares';
import {
  LANGUAGE_OPTIONS,
  type AppStrings,
  type SupportedLang,
} from '../shared/i18n';
import {
  RPS_CUTE_ROMANTIC_DARES,
  RPS_DARK_NIGHT_DARES,
} from '../shared/rpsDares';
import type {
  Card,
  DarePrompt,
  GameMode,
  GameType,
  RpsChoice,
  RpsEdition,
  VibeLevel,
} from '../shared/types';
import { AmbientBackdrop } from './AmbientBackdrop';
import { RpsHandSvg } from './RpsHand';
import { UnoCard } from './UnoCard';

interface LandingMenuProps {
  initialRoomCode?: string;
  gameType: GameType;
  onChangeGameType: (g: GameType) => void;
  rpsEdition: RpsEdition;
  onChangeRpsEdition: (e: RpsEdition) => void;
  vibe: VibeLevel;
  onChangeVibe: (v: VibeLevel) => void;
  longDistanceMode: boolean;
  onChangeLongDistance: (val: boolean) => void;
  customDares: DarePrompt[];
  onOpenDareLibrary: () => void;
  onCreateOnlineRoom: (playerName: string) => void;
  onJoinOnlineRoom: (roomCode: string, playerName: string) => void;
  onStartLocalGame: (
    mode: Extract<GameMode, 'pass_and_play' | 'bot'>,
    p1Name: string,
    p2Name: string
  ) => void;
  errorMsg: string | null;
  connecting: boolean;
  lang: SupportedLang;
  onChangeLang: (lang: SupportedLang) => void;
  musicOn: boolean;
  onToggleMusic: () => void;
  strings: AppStrings;
}

const SHOWCASE_CARDS: Card[] = [
  { id: 'preview-1', color: 'crimson', value: 'dare2' },
  { id: 'preview-2', color: 'wild', value: 'wild_dare' },
  { id: 'preview-3', color: 'amber', value: '7' },
];

const VIBE_OPTIONS: { id: VibeLevel; label: string; hint: string }[] = [
  {
    id: 'cozy',
    label: 'Cozy & Sweet',
    hint: '30 Truths & 30 Dares — cute, romantic, playful warm-ups',
  },
  {
    id: 'flirty',
    label: 'Playful & Flirty',
    hint: '30 Flirty Truths & 30 Dares — teasing, blushing & extra-kiss challenge',
  },
  {
    id: 'spicy',
    label: 'Dark & Spicy',
    hint: '30 Dark Romance Truths & 30 Hot Dares — intense flirting & passion',
  },
  {
    id: 'mixed',
    label: 'Surprise Mix',
    hint: 'Balanced shuffle across all 180 Truths & Dares',
  },
];

const RPS_EDITION_OPTIONS: {
  id: RpsEdition;
  label: string;
  hint: string;
}[] = [
  {
    id: 'cute_romantic',
    label: 'Cute & Romantic',
    hint: 'Part 1: 30 Cute & Naughty Truths + 30 Romantic Dares for couples',
  },
  {
    id: 'dark_night',
    label: 'Dark Night',
    hint: 'Part 2: Intense, consensual late-night couple flirting & deep romantic dares',
  },
  {
    id: 'both',
    label: 'Both Mixed',
    hint: 'Shuffles across Part 1 Cute & Romantic and Part 2 Dark Night',
  },
];

interface GameBoxMeta {
  id: GameType;
  image: string;
  accentGradient: string;
  borderGlow: string;
  ctaColor: string;
}

const GAME_BOXES: GameBoxMeta[] = [
  {
    id: 'uno',
    image: '/src/assets/images/game_box_uno_1796144172974.jpg',
    accentGradient: 'from-[#F472B6]/30 via-[#FB7185]/15 to-[#1D1017]',
    borderGlow: 'border-[#F472B6]/40 hover:border-[#F472B6]',
    ctaColor: 'text-[#F9A8D4]',
  },
  {
    id: 'rps',
    image: '/src/assets/images/game_box_rps_1796144174264.jpg',
    accentGradient: 'from-[#FB7185]/30 via-[#FBBF24]/15 to-[#1D1017]',
    borderGlow: 'border-[#FB7185]/40 hover:border-[#FB7185]',
    ctaColor: 'text-[#FDA4AF]',
  },
  {
    id: 'chess',
    image: '/src/assets/images/game_box_chess_1796144173671.jpg',
    accentGradient: 'from-[#FBBF24]/30 via-[#F472B6]/15 to-[#1D1017]',
    borderGlow: 'border-[#FBBF24]/40 hover:border-[#FBBF24]',
    ctaColor: 'text-[#FDE68A]',
  },
  {
    id: 'smash_pass',
    image: '/src/assets/images/game_box_smash_pass_1796144174769.jpg',
    accentGradient: 'from-[#C084FC]/30 via-[#F472B6]/15 to-[#1D1017]',
    borderGlow: 'border-[#C084FC]/40 hover:border-[#C084FC]',
    ctaColor: 'text-[#E9D5FF]',
  },
  {
    id: 'know_partner',
    image: '/src/assets/images/game_box_know_partner_1796144175353.jpg',
    accentGradient: 'from-[#34D399]/25 via-[#F472B6]/15 to-[#1D1017]',
    borderGlow: 'border-[#34D399]/40 hover:border-[#34D399]',
    ctaColor: 'text-[#6EE7B7]',
  },
];

export const LandingMenu: React.FC<LandingMenuProps> = ({
  initialRoomCode = '',
  gameType,
  onChangeGameType,
  rpsEdition,
  onChangeRpsEdition,
  vibe,
  onChangeVibe,
  longDistanceMode,
  onChangeLongDistance,
  customDares,
  onOpenDareLibrary,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onStartLocalGame,
  errorMsg,
  connecting,
  lang,
  onChangeLang,
  musicOn,
  onToggleMusic,
  strings,
}) => {
  const [view, setView] = useState<'home' | 'game'>(
    initialRoomCode ? 'game' : 'home'
  );
  const [mode, setMode] = useState<GameMode>('online');
  const [onlineAction, setOnlineAction] = useState<'create' | 'join'>(
    initialRoomCode ? 'join' : 'create'
  );
  const [playerName, setPlayerName] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [roomCode, setRoomCode] = useState(initialRoomCode.toUpperCase());
  const [cardBackImgFailed, setCardBackImgFailed] = useState(false);
  const [cardsHovered, setCardsHovered] = useState(false);

  const selectedBox = useMemo(
    () => GAME_BOXES.find((b) => b.id === gameType) ?? GAME_BOXES[0],
    [gameType]
  );

  const sampleDareText = useMemo(() => {
    if (gameType !== 'uno') {
      const pool =
        rpsEdition === 'dark_night'
          ? RPS_DARK_NIGHT_DARES
          : RPS_CUTE_ROMANTIC_DARES;
      const match =
        pool.find((d) => !longDistanceMode || d.longDistanceFriendly) ?? pool[0];
      return resolveDareDisplayText(match, longDistanceMode);
    }
    const targetVibe = vibe === 'mixed' ? 'flirty' : vibe;
    const match =
      CURATED_DARES.find(
        (d) => d.vibe === targetVibe && (!longDistanceMode || d.longDistanceFriendly)
      ) ?? CURATED_DARES[0];
    return resolveDareDisplayText(match, longDistanceMode);
  }, [gameType, rpsEdition, vibe, longDistanceMode]);

  const handleOpenGameBox = (id: GameType) => {
    onChangeGameType(id);
    setOnlineAction('create');
    setView('game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpJoinCode = () => {
    setMode('online');
    setOnlineAction('join');
    setView('game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'online') {
      if (onlineAction === 'create') {
        onCreateOnlineRoom(playerName.trim() || 'Partner 1');
      } else {
        onJoinOnlineRoom(
          roomCode.trim().toUpperCase(),
          playerName.trim() || 'Partner 2'
        );
      }
      return;
    }
    onStartLocalGame(
      mode,
      playerName.trim() || 'Partner 1',
      partnerName.trim() || 'Partner 2'
    );
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      {/* Cute Colorful Couple Atmospheric Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_top,_#4A1835_0%,_#1D0E18_48%,_#140B10_82%)]"
      >
        <img
          src="/src/assets/images/couple_table_felt_1796139617166.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-25"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#F472B6]/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#C084FC]/14 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-96 h-72 rounded-full bg-[#FBBF24]/10 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#140B10]/70 via-[#140B10]/55 to-[#140B10]" />
      </div>

      <AmbientBackdrop intensity="soft" />

      <main className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          {view === 'home' ? (
            <motion.div
              key="home-view"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-10"
            >
              {/* Animated Couple Hero Banner */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center rounded-3xl bg-gradient-to-br from-[#2B1322]/90 via-[#1E101A]/92 to-[#170C14]/95 border border-[#F472B6]/30 p-6 sm:p-9 shadow-[0_24px_64px_rgba(244,114,182,0.14)] backdrop-blur-md overflow-hidden relative">
                <div className="lg:col-span-7 space-y-5 relative z-10">
                  <div className="text-xs sm:text-sm font-semibold text-[#F9A8D4] tracking-wide">
                    {strings.homeKicker}
                  </div>
                  <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#FCF9F5] leading-[1.1] [text-wrap:balance]">
                    {strings.homeTitle}
                  </h1>
                  <p className="text-sm sm:text-base text-[#E5D4DE] max-w-xl leading-relaxed">
                    {strings.homeSubtitle}
                  </p>

                  {/* Interactive Controls Bar (Quick Join, Soft Music, Language) */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleOpenGameBox(gameType)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#F472B6] via-[#FB7185] to-[#FBBF24] text-[#1A0E14] text-sm font-bold shadow-[0_10px_28px_rgba(244,114,182,0.34)] cursor-pointer whitespace-nowrap"
                    >
                      <Heart className="w-4 h-4" fill="currentColor" />
                      <span>{strings.enterGameBtn}</span>
                      <ArrowRight className="w-4 h-4" />
                    </motion.button>

                    <button
                      type="button"
                      onClick={handleJumpJoinCode}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#2A1522] hover:bg-[#381C2E] border border-[#FBBF24]/40 text-[#FDE68A] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>{strings.joinWithCodeBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleMusic}
                      className={`inline-flex items-center gap-2 px-3.5 py-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        musicOn
                          ? 'bg-[#F472B6]/20 border-[#F472B6]/60 text-[#F9A8D4]'
                          : 'bg-[#1D1017] border-white/15 text-[#D6C7C0] hover:text-[#FCF9F5]'
                      }`}
                    >
                      <Music className="w-4 h-4" />
                      <span>{musicOn ? strings.musicOn : strings.musicOff}</span>
                    </button>

                    <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#1D1017] border border-[#C084FC]/35 text-xs sm:text-sm text-[#E9D5FF]">
                      <Globe className="w-4 h-4 text-[#C084FC] shrink-0" />
                      <select
                        aria-label="Home language selector"
                        value={lang}
                        onChange={(e) => onChangeLang(e.target.value as SupportedLang)}
                        className="bg-transparent text-[#FCF9F5] font-medium focus:outline-none cursor-pointer"
                      >
                        {LANGUAGE_OPTIONS.map((opt) => (
                          <option
                            key={opt.code}
                            value={opt.code}
                            className="bg-[#1D1017] text-[#FCF9F5]"
                          >
                            {opt.nativeName}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                {/* Animated Couple Portrait Showcase */}
                <div className="lg:col-span-5 relative flex items-center justify-center">
                  <motion.div
                    animate={{ y: [-5, 5, -5] }}
                    transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden border-2 border-[#F472B6]/45 shadow-[0_20px_50px_rgba(244,114,182,0.28)] bg-gradient-to-br from-[#3D162C] to-[#1A0D14]"
                  >
                    <motion.img
                      src="/src/assets/images/home_couple_hero_1796144172170.jpg"
                      alt="Romantic couple playing cozy card and board games at night under fairy lights"
                      referrerPolicy="no-referrer"
                      animate={{ scale: [1.02, 1.08, 1.02] }}
                      transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#140B10]/85 via-transparent to-[#F472B6]/10" />

                    {/* Animated Floating Couple Feature Captions */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-[#FCF9F5]">
                      <span className="inline-flex items-center gap-1.5 font-semibold drop-shadow">
                        <Headphones className="w-3.5 h-3.5 text-[#6EE7B7]" />
                        <span>{strings.liveCallLabel}</span>
                      </span>
                      <span className="text-[#FDE68A] font-semibold drop-shadow">
                        9 Languages · Soft BGM
                      </span>
                    </div>
                  </motion.div>

                  {/* Decorative Floating Hearts */}
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: [0, -10, 0], rotate: [-8, 8, -8] }}
                    transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="hidden sm:flex absolute -top-3 -right-2 w-10 h-10 rounded-full bg-gradient-to-br from-[#F472B6] to-[#FB7185] text-white items-center justify-center shadow-lg"
                  >
                    <Heart className="w-5 h-5" fill="currentColor" />
                  </motion.div>
                </div>
              </section>

              {/* 5 Interactive Game Boxes Grid */}
              <section className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FCF9F5]">
                      {strings.chooseGameHeading}
                    </h2>
                    <p className="text-sm text-[#D6C7C0] mt-1">
                      {strings.chooseGameSub}
                    </p>
                  </div>
                  <div className="text-xs font-medium text-[#F9A8D4] flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>{strings.liveCallLabel} + Chat + Emojis</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {GAME_BOXES.map((box, idx) => {
                    const copy = strings.games[box.id];
                    return (
                      <motion.button
                        key={box.id}
                        type="button"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: idx * 0.05 }}
                        whileHover={{ y: -5, scale: 1.01 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => handleOpenGameBox(box.id)}
                        className={`group text-left rounded-2xl bg-gradient-to-b ${box.accentGradient} border ${box.borderGlow} overflow-hidden shadow-xl transition-all cursor-pointer flex flex-col justify-between backdrop-blur-sm`}
                      >
                        {/* Animated Artwork Header */}
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#24101A]">
                          <img
                            src={box.image}
                            alt={copy.title}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#1D1017] via-[#1D1017]/20 to-transparent" />
                          <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-[11px] font-semibold text-[#FDE68A]">
                            <span>{copy.badge}</span>
                            <Headphones className="w-3.5 h-3.5 text-[#6EE7B7]" />
                          </div>
                        </div>

                        {/* Box Copy & Action */}
                        <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="font-display text-xl font-bold text-[#FCF9F5] group-hover:text-[#F9A8D4] transition-colors">
                              {copy.title}
                            </h3>
                            <p className="mt-1.5 text-xs sm:text-sm text-[#D6C7C0] leading-relaxed">
                              {copy.subtitle}
                            </p>
                          </div>

                          <div
                            className={`pt-2 flex items-center justify-between text-xs sm:text-sm font-bold ${box.ctaColor}`}
                          >
                            <span>{strings.enterGameBtn}</span>
                            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          ) : (
            /* Dedicated Game Page View */
            <motion.div
              key={`game-page-${gameType}`}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6 flex-1 flex flex-col justify-center"
            >
              {/* Breadcrumb Back Navigation + Quick Game Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                <button
                  type="button"
                  onClick={() => setView('home')}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#24131E] hover:bg-[#331B2A] border border-[#F472B6]/30 text-xs sm:text-sm font-semibold text-[#F9A8D4] cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{strings.backToGames}</span>
                </button>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {GAME_BOXES.map((box) => (
                    <button
                      key={box.id}
                      type="button"
                      onClick={() => onChangeGameType(box.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        gameType === box.id
                          ? 'bg-gradient-to-r from-[#F472B6] to-[#FBBF24] text-[#1A0E14]'
                          : 'bg-[#1D1017] text-[#C7B4AC] hover:text-[#FCF9F5] border border-white/10'
                      }`}
                    >
                      {strings.games[box.id].title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                {/* Left Column: Setup & Launch */}
                <div className="lg:col-span-7 flex flex-col justify-center">
                  <div className="text-xs sm:text-sm font-semibold text-[#F9A8D4] mb-1.5">
                    {strings.games[gameType].badge} · {strings.liveCallLabel}
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#FCF9F5] leading-[1.15]">
                    {strings.games[gameType].title}
                  </h1>
                  <p className="mt-2.5 text-sm sm:text-base text-[#D6C7C0] max-w-xl leading-relaxed">
                    {strings.games[gameType].subtitle}
                  </p>

                  {/* Mode Segmented Control */}
                  <div className="mt-6 inline-flex p-1 bg-[#1D1017]/90 border border-[#F472B6]/20 rounded-xl self-start">
                    <button
                      type="button"
                      onClick={() => setMode('online')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        mode === 'online'
                          ? 'bg-gradient-to-r from-[#F472B6] to-[#FBBF24] text-[#1A0E14] font-bold'
                          : 'text-[#D6C7C0] hover:text-[#FCF9F5]'
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                      <span>{strings.onlineRoom}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('pass_and_play')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        mode === 'pass_and_play'
                          ? 'bg-gradient-to-r from-[#F472B6] to-[#FBBF24] text-[#1A0E14] font-bold'
                          : 'text-[#D6C7C0] hover:text-[#FCF9F5]'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>{strings.passAndPlay}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('bot')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        mode === 'bot'
                          ? 'bg-gradient-to-r from-[#F472B6] to-[#FBBF24] text-[#1A0E14] font-bold'
                          : 'text-[#D6C7C0] hover:text-[#FCF9F5]'
                      }`}
                    >
                      <Laptop className="w-4 h-4" />
                      <span>{strings.soloVsBot}</span>
                    </button>
                  </div>

                  <form
                    onSubmit={handleSubmit}
                    className="mt-5 p-5 sm:p-6 rounded-2xl bg-[#1D1017]/92 border border-[#F472B6]/30 shadow-xl space-y-5 backdrop-blur-sm"
                  >
                    {mode === 'online' && (
                      <div className="flex items-center gap-5 border-b border-white/10 pb-3">
                        <button
                          type="button"
                          onClick={() => setOnlineAction('create')}
                          className={`text-sm font-semibold pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            onlineAction === 'create'
                              ? 'border-[#F472B6] text-[#FCF9F5]'
                              : 'border-transparent text-[#9D857C] hover:text-[#D6C7C0]'
                          }`}
                        >
                          {strings.hostNewTable}
                        </button>
                        <button
                          type="button"
                          onClick={() => setOnlineAction('join')}
                          className={`text-sm font-semibold pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            onlineAction === 'join'
                              ? 'border-[#F472B6] text-[#FCF9F5]'
                              : 'border-transparent text-[#9D857C] hover:text-[#D6C7C0]'
                          }`}
                        >
                          {strings.joinWithRoomCode}
                        </button>
                      </div>
                    )}

                    {/* Name & Code Inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="your-name"
                          className="block text-xs font-medium text-[#D6C7C0] mb-1.5"
                        >
                          {mode === 'pass_and_play'
                            ? strings.partner1Name
                            : strings.yourName}
                        </label>
                        <input
                          id="your-name"
                          type="text"
                          maxLength={24}
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          placeholder={
                            mode === 'online' && onlineAction === 'join'
                              ? 'e.g. Jordan'
                              : 'e.g. Alex'
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-[#140B10] border border-white/15 rounded-lg text-[#FCF9F5] placeholder:text-[#7E6760] focus:outline-none focus:border-[#F472B6]"
                        />
                      </div>

                      {mode === 'online' && onlineAction === 'join' && (
                        <div>
                          <label
                            htmlFor="room-code-input"
                            className="block text-xs font-medium text-[#D6C7C0] mb-1.5"
                          >
                            {strings.roomCodeLabel}
                          </label>
                          <input
                            id="room-code-input"
                            type="text"
                            maxLength={6}
                            required
                            value={roomCode}
                            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                            placeholder="e.g. LOVE42"
                            className="w-full px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest bg-[#140B10] border border-white/15 rounded-lg text-[#FBBF24] placeholder:text-[#7E6760] focus:outline-none focus:border-[#F472B6]"
                          />
                        </div>
                      )}

                      {mode === 'pass_and_play' && (
                        <div>
                          <label
                            htmlFor="partner-name"
                            className="block text-xs font-medium text-[#D6C7C0] mb-1.5"
                          >
                            {strings.partner2Name}
                          </label>
                          <input
                            id="partner-name"
                            type="text"
                            maxLength={24}
                            value={partnerName}
                            onChange={(e) => setPartnerName(e.target.value)}
                            placeholder="e.g. Sam"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#140B10] border border-white/15 rounded-lg text-[#FCF9F5] placeholder:text-[#7E6760] focus:outline-none focus:border-[#F472B6]"
                          />
                        </div>
                      )}
                    </div>

                    {/* Vibe / RPS Edition & Long-Distance Settings */}
                    {!(mode === 'online' && onlineAction === 'join') && (
                      <>
                        {gameType === 'uno' ? (
                          <div>
                            <span className="block text-xs font-medium text-[#D6C7C0] mb-2">
                              {strings.dateNightVibe}
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {VIBE_OPTIONS.map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => onChangeVibe(opt.id)}
                                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-all cursor-pointer ${
                                    vibe === opt.id
                                      ? 'bg-[#F472B6]/20 border-[#F472B6] text-[#FCF9F5] shadow-[0_0_16px_rgba(244,114,182,0.2)]'
                                      : 'bg-[#140B10]/70 border-white/10 text-[#B79D93] hover:border-white/25 hover:text-[#FCF9F5]'
                                  }`}
                                >
                                  <div className="truncate font-semibold">{opt.label}</div>
                                </button>
                              ))}
                            </div>
                            <p className="mt-1.5 text-xs text-[#A38B82]">
                              {VIBE_OPTIONS.find((v) => v.id === vibe)?.hint}
                            </p>
                          </div>
                        ) : (
                          <div>
                            <span className="block text-xs font-medium text-[#D6C7C0] mb-2">
                              {strings.dareDeck18}
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {RPS_EDITION_OPTIONS.map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => onChangeRpsEdition(opt.id)}
                                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-all cursor-pointer ${
                                    rpsEdition === opt.id
                                      ? 'bg-[#F472B6]/20 border-[#F472B6] text-[#FCF9F5] shadow-[0_0_16px_rgba(244,114,182,0.2)]'
                                      : 'bg-[#140B10]/70 border-white/10 text-[#B79D93] hover:border-white/25 hover:text-[#FCF9F5]'
                                  }`}
                                >
                                  <div className="truncate font-semibold">{opt.label}</div>
                                </button>
                              ))}
                            </div>
                            <p className="mt-1.5 text-xs text-[#A38B82]">
                              {RPS_EDITION_OPTIONS.find((e) => e.id === rpsEdition)?.hint}
                            </p>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                          <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={longDistanceMode}
                              onChange={(e) => onChangeLongDistance(e.target.checked)}
                              className="w-4 h-4 accent-[#F472B6] rounded cursor-pointer"
                            />
                            <span className="text-sm text-[#E2D5CF]">
                              {strings.longDistanceMode}
                              <span className="block text-xs text-[#9D857C]">
                                {strings.longDistanceHint}
                              </span>
                            </span>
                          </label>

                          <button
                            type="button"
                            onClick={onOpenDareLibrary}
                            className="text-xs font-medium text-[#FBBF24] hover:underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                          >
                            {strings.customDares} ({customDares.length})
                          </button>
                        </div>
                      </>
                    )}

                    {errorMsg && (
                      <div
                        role="alert"
                        className="px-3.5 py-2.5 text-xs sm:text-sm rounded-lg bg-[#C8233E]/20 border border-[#C8233E]/50 text-[#F9B4BF]"
                      >
                        {errorMsg}
                      </div>
                    )}

                    <motion.button
                      type="submit"
                      disabled={connecting}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.985 }}
                      className="w-full py-3.5 px-6 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-bold text-[#1A0E14] bg-gradient-to-r from-[#F9A8D4] via-[#FBBF24] to-[#FDE68A] hover:brightness-105 disabled:opacity-60 rounded-xl transition-all cursor-pointer shadow-[0_8px_24px_rgba(244,114,182,0.28)]"
                    >
                      <span>
                        {connecting
                          ? strings.connecting
                          : mode === 'online'
                            ? onlineAction === 'create'
                              ? strings.createOnlineTable
                              : strings.joinPartnerTable
                            : mode === 'pass_and_play'
                              ? strings.startPassAndPlay
                              : strings.playVsBot}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </motion.button>
                  </form>
                </div>

                {/* Right Column: Game Artwork Banner + Animated Preview + Live Sample Dare */}
                <div className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-7 rounded-2xl bg-[#1A0F16]/88 border border-[#F472B6]/25 backdrop-blur-sm space-y-5">
                  <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-white/10 bg-[#24101A]">
                    <img
                      src={selectedBox.image}
                      alt={strings.games[gameType].title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#140B10]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-xs font-semibold text-[#FCF9F5]">
                      <span>{strings.games[gameType].title}</span>
                      <span className="text-[#6EE7B7] inline-flex items-center gap-1">
                        <Headphones className="w-3.5 h-3.5" />
                        <span>{strings.liveCallLabel}</span>
                      </span>
                    </div>
                  </div>

                  {/* Interactive Animated Preview per Game */}
                  {gameType === 'rps' ? (
                    <div className="flex items-center justify-center gap-3 py-2">
                      {(
                        [
                          {
                            choice: 'stone' as RpsChoice,
                            label: 'Stone',
                            tone: 'from-[#3D1422] to-[#1D0B12] border-[#FB7185]/50 text-[#FDA4AF]',
                            y: -4,
                          },
                          {
                            choice: 'paper' as RpsChoice,
                            label: 'Paper',
                            tone: 'from-[#332111] to-[#1A100A] border-[#FBBF24]/50 text-[#FDE68A]',
                            y: 4,
                          },
                          {
                            choice: 'scissor' as RpsChoice,
                            label: 'Scissor',
                            tone: 'from-[#112E24] to-[#0A1813] border-[#34D399]/50 text-[#6EE7B7]',
                            y: -4,
                          },
                        ] as const
                      ).map((item, idx) => (
                        <motion.div
                          key={item.label}
                          animate={{ y: [item.y, -item.y, item.y] }}
                          transition={{
                            duration: 3.4,
                            delay: idx * 0.35,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          className={`w-24 h-28 rounded-2xl bg-gradient-to-b ${item.tone} border flex flex-col items-center justify-center gap-1.5 shadow-xl`}
                        >
                          <RpsHandSvg choice={item.choice} className="w-10 h-10" />
                          <span className="font-display text-xs font-bold text-[#FCF9F5]">
                            {item.label}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  ) : gameType === 'chess' ? (
                    <div className="flex items-center justify-center gap-3 py-2">
                      {[
                        {
                          glyph: '♕',
                          label: 'White Queen',
                          tone: 'from-[#3D1422] to-[#1D0B12] border-[#FBBF24]/45 text-[#FFF7EC]',
                        },
                        {
                          glyph: '♚',
                          label: 'Capture = Dare',
                          tone: 'from-[#28131D] to-[#140B10] border-[#F472B6]/50 text-[#F9A8D4]',
                        },
                        {
                          glyph: '♘',
                          label: 'Love Chess',
                          tone: 'from-[#332111] to-[#1A100A] border-[#FBBF24]/45 text-[#FDE68A]',
                        },
                      ].map((item, idx) => (
                        <motion.div
                          key={item.label}
                          animate={{
                            y: [idx === 1 ? 4 : -4, idx === 1 ? -4 : 4, idx === 1 ? 4 : -4],
                          }}
                          transition={{
                            duration: 3.4,
                            delay: idx * 0.3,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          className={`w-24 h-28 rounded-2xl bg-gradient-to-b ${item.tone} border flex flex-col items-center justify-center gap-1.5 shadow-xl px-2 text-center`}
                        >
                          <span className="text-3xl leading-none">{item.glyph}</span>
                          <span className="font-display text-[11px] font-bold text-[#FCF9F5]">
                            {item.label}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  ) : gameType === 'smash_pass' ? (
                    <div className="flex items-center justify-center gap-4 py-2">
                      <motion.div
                        animate={{ rotate: [-5, -2, -5] }}
                        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="w-28 h-32 rounded-2xl bg-gradient-to-b from-[#4C1728] to-[#1D0B12] border border-[#F472B6]/55 flex flex-col items-center justify-center gap-1.5 shadow-xl p-3 text-center"
                      >
                        <Flame className="w-8 h-8 text-[#F472B6]" />
                        <span className="font-display text-sm font-bold text-[#FCF9F5]">
                          Smash
                        </span>
                        <span className="text-[11px] text-[#F9A8D4]">+1 Chemistry</span>
                      </motion.div>
                      <motion.div
                        animate={{ rotate: [5, 2, 5] }}
                        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="w-28 h-32 rounded-2xl bg-[#1D1017] border border-[#C084FC]/45 flex flex-col items-center justify-center gap-1.5 shadow-xl p-3 text-center"
                      >
                        <Crown className="w-8 h-8 text-[#E9D5FF]" />
                        <span className="font-display text-sm font-bold text-[#FCF9F5]">
                          Pass
                        </span>
                        <span className="text-[11px] text-[#C7B4AC]">Mismatch = Dare</span>
                      </motion.div>
                    </div>
                  ) : gameType === 'know_partner' ? (
                    <div className="flex items-center justify-center py-2">
                      <motion.div
                        animate={{ y: [-4, 4, -4] }}
                        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="w-full max-w-xs p-4 rounded-2xl bg-gradient-to-b from-[#2B1520] to-[#140B10] border border-[#34D399]/45 text-center space-y-2.5 shadow-xl"
                      >
                        <HelpCircle className="w-8 h-8 text-[#6EE7B7] mx-auto" />
                        <div className="font-display text-base font-bold text-[#FCF9F5]">
                          Couple Sync Meter
                        </div>
                        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                          <div className="w-4/5 h-full bg-gradient-to-r from-[#F472B6] via-[#FBBF24] to-[#34D399]" />
                        </div>
                        <div className="text-[11px] text-[#C7B4AC]">
                          Match for +1 Sync · Miss for an 18+ Dare
                        </div>
                      </motion.div>
                    </div>
                  ) : (
                    <div
                      onMouseEnter={() => setCardsHovered(true)}
                      onMouseLeave={() => setCardsHovered(false)}
                      className="flex items-center justify-center py-2 cursor-pointer"
                    >
                      <div className="relative flex items-center justify-center h-40 w-full max-w-xs">
                        <motion.div
                          animate={{
                            rotate: cardsHovered ? -18 : -11,
                            x: cardsHovered ? -14 : 0,
                            y: cardsHovered ? -4 : 0,
                          }}
                          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                          className="absolute left-2 w-20 h-32 rounded-xl overflow-hidden bg-[#24101A] border border-[#F472B6]/45 shadow-2xl"
                        >
                          {!cardBackImgFailed ? (
                            <img
                              src="/src/assets/images/dare_card_back_1796139618036.jpg"
                              alt="Soulbett embossed card back"
                              referrerPolicy="no-referrer"
                              onError={() => setCardBackImgFailed(true)}
                              className="w-full h-full object-cover scale-125"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#F472B6]">
                              <Heart className="w-6 h-6" />
                            </div>
                          )}
                        </motion.div>

                        <motion.div
                          animate={{
                            y: cardsHovered ? -16 : [-5, -11, -5],
                            scale: cardsHovered ? 1.05 : 1,
                          }}
                          transition={
                            cardsHovered
                              ? { type: 'spring', stiffness: 300, damping: 22 }
                              : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }
                          }
                          className="relative z-10"
                        >
                          <UnoCard card={SHOWCASE_CARDS[1]} size="sm" />
                        </motion.div>

                        <motion.div
                          animate={{
                            rotate: cardsHovered ? 18 : 11,
                            x: cardsHovered ? 14 : 0,
                            y: cardsHovered ? 2 : 4,
                          }}
                          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                          className="absolute right-2 z-20"
                        >
                          <UnoCard card={SHOWCASE_CARDS[0]} size="sm" />
                        </motion.div>
                      </div>
                    </div>
                  )}

                  {/* Live Sample Dare Preview */}
                  <div className="p-4 rounded-xl bg-[#140B10]/90 border border-[#F472B6]/25 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FBBF24]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {gameType !== 'uno'
                          ? rpsEdition === 'dark_night'
                            ? 'Sample Dark Night 18+ prompt'
                            : 'Sample Cute & Naughty 18+ prompt'
                          : `Sample ${vibe === 'mixed' ? 'flirty' : vibe} dare`}
                      </span>
                    </div>
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={`${gameType}-${rpsEdition}-${vibe}-${longDistanceMode}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="text-xs sm:text-sm text-[#E2D5CF] leading-relaxed"
                      >
                        “{sampleDareText}”
                      </motion.p>
                    </AnimatePresence>
                  </div>

                  {/* Clean unboxed summary footer */}
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#B79D93] gap-3">
                    <span>{strings.liveCallLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Private Room Links</span>
                    <span aria-hidden="true">·</span>
                    <span>Instant Reconnect</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};
