import React from 'react';
import { Globe, Music, Volume2, VolumeX } from 'lucide-react';
import {
  LANGUAGE_OPTIONS,
  type AppStrings,
  type SupportedLang,
} from '../shared/i18n';

interface TopBarProps {
  inGame: boolean;
  soundMuted: boolean;
  onToggleSound: () => void;
  musicOn: boolean;
  onToggleMusic: () => void;
  lang: SupportedLang;
  onChangeLang: (lang: SupportedLang) => void;
  strings: AppStrings;
  onOpenRules: () => void;
  onOpenDareLibrary: () => void;
  onLeaveTable?: () => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  inGame,
  soundMuted,
  onToggleSound,
  musicOn,
  onToggleMusic,
  lang,
  onChangeLang,
  strings,
  onOpenRules,
  onOpenDareLibrary,
  onLeaveTable,
  onPrimaryAction,
  primaryActionLabel,
}) => {
  return (
    <header className="w-full border-b border-[#F472B6]/20 bg-[#140B10]/88 backdrop-blur-md z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            if (inGame && onLeaveTable) onLeaveTable();
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-tight bg-gradient-to-r from-[#FCF9F5] via-[#F9A8D4] to-[#FBBF24] bg-clip-text text-transparent whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F472B6] rounded"
        >
          Soulbett
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-5 text-xs xl:text-sm font-medium text-[#D6C7C0]">
          <button
            type="button"
            onClick={onOpenRules}
            className="hover:text-[#FCF9F5] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {strings.howToPlay}
          </button>
          <button
            type="button"
            onClick={onOpenDareLibrary}
            className="hover:text-[#FCF9F5] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {strings.dareDeck}
          </button>
          <button
            type="button"
            onClick={onToggleMusic}
            className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              musicOn
                ? 'text-[#F9A8D4] hover:text-[#FCF9F5]'
                : 'text-[#B79D93] hover:text-[#FCF9F5]'
            }`}
          >
            <Music className="w-4 h-4 shrink-0" />
            <span>{musicOn ? strings.musicOn : strings.musicOff}</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 hover:text-[#FCF9F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-[#B79D93] shrink-0" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#FBBF24] shrink-0" />
            )}
            <span>{soundMuted ? strings.soundOff : strings.soundOn}</span>
          </button>

          <label className="inline-flex items-center gap-1.5 text-[#E2D5CF] whitespace-nowrap shrink-0">
            <Globe className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as SupportedLang)}
              className="bg-[#1F1219] border border-white/15 rounded-lg px-2 py-1 text-xs font-medium text-[#FCF9F5] focus:outline-none focus:border-[#F472B6] cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeName}
                </option>
              ))}
            </select>
          </label>

          {inGame && onLeaveTable && (
            <button
              type="button"
              onClick={onLeaveTable}
              className="text-[#FB7185] hover:text-[#FCF9F5] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.leaveTable}
            </button>
          )}
        </nav>

        {/* Zone 3: Mobile controls + Single Primary Action */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="flex lg:hidden items-center gap-1.5">
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as SupportedLang)}
              className="bg-[#1F1219] border border-white/15 rounded-lg px-1.5 py-1.5 text-[11px] font-medium text-[#FCF9F5] focus:outline-none focus:border-[#F472B6] cursor-pointer max-w-[82px]"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={musicOn ? strings.musicOff : strings.musicOn}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                musicOn
                  ? 'text-[#F9A8D4] bg-[#F472B6]/15'
                  : 'text-[#D6C7C0] hover:text-[#FCF9F5] hover:bg-white/5'
              }`}
            >
              <Music className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundMuted ? strings.soundOn : strings.soundOff}
              className="p-2 rounded-lg text-[#D6C7C0] hover:text-[#FCF9F5] hover:bg-white/5 cursor-pointer"
            >
              {soundMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#FBBF24]" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#1A0E14] bg-gradient-to-r from-[#F9A8D4] via-[#FBBF24] to-[#FDE68A] hover:brightness-105 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCF9F5] shadow-[0_4px_16px_rgba(244,114,182,0.28)]"
          >
            {primaryActionLabel}
          </button>
        </div>
      </div>
    </header>
  );
};
