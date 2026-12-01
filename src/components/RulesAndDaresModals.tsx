import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { CURATED_DARES, resolveDareDisplayText } from '../shared/dares';
import {
  RPS_CUTE_ROMANTIC_DARES,
  RPS_DARK_NIGHT_DARES,
} from '../shared/rpsDares';
import type { DarePrompt, DareVibe, VibeLevel } from '../shared/types';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#1F1219] border border-[#E6B873]/25 rounded-2xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <h2
            id="rules-modal-title"
            className="font-display text-2xl font-bold text-[#FCF9F5]"
          >
            How Couple UNO Truth & Dare Works
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="p-2 rounded-lg text-[#D6C7C0] hover:text-[#FCF9F5] hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 space-y-5 text-sm sm:text-base text-[#E2D5CF] leading-relaxed">
          <div>
            <h3 className="font-semibold text-[#E6B873] mb-1">
              01. Match Color, Number, or Symbol
            </h3>
            <p className="text-[#D6C7C0]">
              Each partner starts with 7 cards. On your turn, play a card matching
              the active color or symbol, or play a Wild card anytime. If you have
              no playable card, click the draw pile to draw 1 card.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E6B873] mb-1">
              02. Two-Player Action Cards
            </h3>
            <p className="text-[#D6C7C0]">
              Skip and Reverse act immediately so you get to play another card
              right away. Draw Two (+2) forces your partner to draw 2 cards and
              keeps the turn with you.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E6B873] mb-1">
              03. Cozy Truth & Dare Cards
            </h3>
            <p className="text-[#D6C7C0]">
              When you play <strong className="text-[#FCF9F5]">+2 / Dare</strong>,{' '}
              <strong className="text-[#FCF9F5]">Wild Dare</strong>, or{' '}
              <strong className="text-[#FCF9F5]">+4 Dare</strong>, you pick from 3
              drawn Truth Questions or Dare Challenges (or write your own). If your
              partner answers or completes it and you confirm, they draw 0 penalty
              cards and take their turn.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E6B873] mb-1">
              04. One Golden Rule: Cute Explanation to Skip
            </h3>
            <p className="text-[#D6C7C0]">
              No skipping without giving a cute little explanation! If you choose
              to pass on a Truth or Dare, share a sweet little reason with your
              partner before drawing the penalty cards.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E6B873] mb-1">
              05. Call UNO! & Catch Your Partner
            </h3>
            <p className="text-[#D6C7C0]">
              When you are down to 1 or 2 cards, hit{' '}
              <strong className="text-[#FCF9F5]">Call UNO!</strong> If your
              partner drops to 1 card without calling it, tap{' '}
              <strong className="text-[#FCF9F5]">Catch UNO!</strong> before they
              do to send them 2 penalty cards.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E6B873] mb-1">
              06. Stone Paper Scissor Dare
            </h3>
            <p className="text-[#D6C7C0]">
              Both partners secretly pick Stone, Paper, or Scissor. Once both
              lock in, throws reveal simultaneously! On a tie, throw again.
              Otherwise, the winner sends a Truth or Dare from{' '}
              <strong className="text-[#FCF9F5]">Cute &amp; Romantic</strong> or{' '}
              <strong className="text-[#FCF9F5]">Dark Night</strong>—and skipping
              requires a cute explanation (+1 bonus point to the winner).
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E6B873] mb-1">
              07. Love Chess 18+ (Capture = Dare)
            </h3>
            <p className="text-[#D6C7C0]">
              Classic 8×8 chess with a playful couple twist: whenever a piece is
              captured, the partner who lost the piece immediately receives an
              18+ Truth or Dare from the capturer before the match resumes.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E6B873] mb-1">
              08. Smash or Pass
            </h3>
            <p className="text-[#D6C7C0]">
              Each round reveals a romantic, flirty, or spicy couple scenario.
              Both partners lock in Smash or Pass secretly—matching Smashes earn
              chemistry points, while mismatches let you spark an 18+ Truth or Dare!
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E6B873] mb-1">
              09. How Much Do You Know Your Partner?
            </h3>
            <p className="text-[#D6C7C0]">
              Partners alternate locking in their real answer and guessing each
              other. Exact matches boost your Couple Sync %, while missed guesses
              unlock an optional 18+ Truth or Dare penalty!
            </p>
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-lg transition-colors cursor-pointer"
          >
            Back to Table
          </button>
        </div>
      </div>
    </div>
  );
};

interface DareLibraryModalProps {
  open: boolean;
  onClose: () => void;
  vibe: VibeLevel;
  longDistanceMode: boolean;
  customDares: DarePrompt[];
  onAddCustomDare: (text: string, vibe: DareVibe, kind: 'truth' | 'dare') => void;
  onRemoveCustomDare: (id: string) => void;
  canEditCustom: boolean;
}

export const DareLibraryModal: React.FC<DareLibraryModalProps> = ({
  open,
  onClose,
  vibe,
  longDistanceMode,
  customDares,
  onAddCustomDare,
  onRemoveCustomDare,
  canEditCustom,
}) => {
  const [filter, setFilter] = useState<
    | 'all'
    | 'truth'
    | 'dare'
    | DareVibe
    | 'rps_cute'
    | 'rps_dark'
    | 'custom'
  >('all');
  const [newText, setNewText] = useState('');
  const [newVibe, setNewVibe] = useState<DareVibe>('cozy');
  const [newKind, setNewKind] = useState<'truth' | 'dare'>('truth');

  if (!open) return null;

  const rpsCute = RPS_CUTE_ROMANTIC_DARES.filter(
    (d) => !longDistanceMode || d.longDistanceFriendly
  );
  const rpsDark = RPS_DARK_NIGHT_DARES.filter(
    (d) => !longDistanceMode || d.longDistanceFriendly
  );

  const allItems = [
    ...customDares,
    ...CURATED_DARES.filter((d) => !longDistanceMode || d.longDistanceFriendly),
  ];

  const truthCount = allItems.filter((i) => i.kind === 'truth').length;
  const dareCount = allItems.filter((i) => i.kind !== 'truth').length;

  const filtered =
    filter === 'rps_cute'
      ? rpsCute
      : filter === 'rps_dark'
        ? rpsDark
        : allItems.filter((item) => {
            if (filter === 'custom') return item.isCustom;
            if (filter === 'truth') return item.kind === 'truth';
            if (filter === 'dare') return item.kind !== 'truth';
            if (filter === 'all') return true;
            return item.vibe === filter;
          });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    onAddCustomDare(newText.trim(), newVibe, newKind);
    setNewText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dare-library-title"
    >
      <div className="w-full max-w-3xl bg-[#1F1219] border border-[#E6B873]/25 rounded-2xl p-6 sm:p-8 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2
              id="dare-library-title"
              className="font-display text-2xl font-bold text-[#FCF9F5]"
            >
              Couple Truth & Dare Deck
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#B79D93]">
              Active vibe: {vibe} · 90 Truths & 90 Dares across Cozy, Flirty & Dark
              Romance ·{' '}
              {longDistanceMode
                ? 'Long-distance ready'
                : 'In-person & online ready'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dare library"
            className="p-2 rounded-lg text-[#D6C7C0] hover:text-[#FCF9F5] hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Custom truth/dare composer */}
        {canEditCustom && (
          <form
            onSubmit={handleSubmit}
            className="mt-4 p-4 rounded-xl bg-[#140B10] border border-white/10 flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              maxLength={160}
              placeholder="Write a sweet custom truth or dare for your partner..."
              className="flex-1 px-3.5 py-2.5 text-sm bg-[#24161D] border border-white/15 rounded-lg text-[#FCF9F5] placeholder:text-[#8E776F] focus:outline-none focus:border-[#E6B873]"
            />
            <select
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as 'truth' | 'dare')}
              aria-label="Prompt type"
              className="px-3 py-2.5 text-sm bg-[#24161D] border border-white/15 rounded-lg text-[#FCF9F5] focus:outline-none focus:border-[#E6B873]"
            >
              <option value="truth">Truth</option>
              <option value="dare">Dare</option>
            </select>
            <select
              value={newVibe}
              onChange={(e) => setNewVibe(e.target.value as DareVibe)}
              aria-label="Custom dare vibe"
              className="px-3 py-2.5 text-sm bg-[#24161D] border border-white/15 rounded-lg text-[#FCF9F5] focus:outline-none focus:border-[#E6B873]"
            >
              <option value="cozy">Cozy</option>
              <option value="flirty">Flirty</option>
              <option value="spicy">Spicy</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </form>
        )}

        {/* Filter segmented tabs */}
        <div className="mt-4 flex items-center gap-1 p-1 bg-[#140B10] rounded-lg self-start overflow-x-auto max-w-full">
          {(
            [
              { id: 'all', label: `UNO All (${allItems.length})` },
              { id: 'rps_cute', label: `RPS Cute (${rpsCute.length})` },
              { id: 'rps_dark', label: `RPS Dark Night (${rpsDark.length})` },
              { id: 'truth', label: `Truths (${truthCount})` },
              { id: 'dare', label: `Dares (${dareCount})` },
              { id: 'cozy', label: 'Cozy' },
              { id: 'flirty', label: 'Flirty' },
              { id: 'spicy', label: 'Spicy' },
              { id: 'custom', label: `Custom (${customDares.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#2C1A23] text-[#E6B873] shadow-sm'
                  : 'text-[#B79D93] hover:text-[#FCF9F5]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Truth & Dare list */}
        <div className="mt-4 flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#B79D93]">
              No prompts in this filter yet. Add a custom truth or dare above!
            </p>
          ) : (
            filtered.map((dare) => (
              <div
                key={dare.id}
                className="p-3.5 rounded-xl bg-[#170D12] border border-white/8 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-[#B79D93] mb-1 capitalize">
                    <span className="text-[#E6B873] font-semibold">
                      {dare.kind === 'truth' ? 'Truth' : 'Dare'}
                    </span>{' '}
                    · {dare.vibe}
                    {dare.isCustom ? ' · Custom' : ''}
                    {longDistanceMode && dare.longDistanceText
                      ? ' · Long-distance adapted'
                      : ''}
                  </div>
                  <p className="text-sm text-[#FCF9F5] leading-relaxed">
                    {resolveDareDisplayText(dare, longDistanceMode)}
                  </p>
                </div>
                {dare.isCustom && canEditCustom && (
                  <button
                    type="button"
                    onClick={() => onRemoveCustomDare(dare.id)}
                    aria-label="Remove custom dare"
                    className="p-1.5 rounded-lg text-[#B79D93] hover:text-[#F26B7A] hover:bg-white/5 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
