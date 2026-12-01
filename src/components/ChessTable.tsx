import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Crown,
  Heart,
  MessageCircle,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LiveVoiceState } from '../hooks/useVoiceChat';
import {
  CHESS_PIECE_NAMES,
  coordToSquare,
  getLegalDestinations,
  type ChessBoardState,
} from '../shared/chessEngine';
import type {
  ChessColor,
  ChessPiece,
  ChessPieceType,
  ClientGameState,
  RpsEdition,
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
  'Check on your heart!',
  'Bold capture!',
  'Blushing',
  'Mercy please?',
  'Pick a spicy dare',
  'Sending a kiss',
];

const PIECE_GLYPHS: Record<ChessColor, Record<ChessPieceType, string>> = {
  w: {
    k: '♔',
    q: '♕',
    r: '♖',
    b: '♗',
    n: '♘',
    p: '♙',
  },
  b: {
    k: '♚',
    q: '♛',
    r: '♜',
    b: '♝',
    n: '♞',
    p: '♟',
  },
};

const EDITION_LABELS: Record<RpsEdition, string> = {
  cute_romantic: 'Cute & Naughty 18+',
  dark_night: 'Dark Night 18+',
  both: 'Cute & Dark Mix 18+',
};

interface ChessTableProps {
  game: ClientGameState;
  liveVoice: LiveVoiceState;
  onMovePiece: (from: string, to: string) => void;
  onNewGame: () => void;
  onSelectDare: (params: { dareId?: string; customText?: string }) => void;
  onShuffleDareOptions: () => void;
  onSubmitDareDone: () => void;
  onDeclineDare: (reason?: string) => void;
  onVerifyDare: (approved: boolean) => void;
  onSendChat: SendChatFn;
  errorMsg: string | null;
}

export const ChessTable: React.FC<ChessTableProps> = ({
  game,
  liveVoice,
  onMovePiece,
  onNewGame,
  onSelectDare,
  onShuffleDareOptions,
  onSubmitDareDone,
  onDeclineDare,
  onVerifyDare,
  onSendChat,
  errorMsg,
}) => {
  const chess = game.chess;
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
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
  const prevTotalDaresRef = useRef<number>(
    game.you.daresCompleted + (game.partner?.daresCompleted ?? 0)
  );

  const activeDare = chess?.activeDare ?? game.activeDare;
  const totalDaresTonight =
    game.you.daresCompleted + (game.partner?.daresCompleted ?? 0);

  const triggerHeartBurst = (emoji?: string) => {
    setHeartBurst({ id: Date.now(), emoji });
  };

  useEffect(() => {
    if (totalDaresTonight > prevTotalDaresRef.current) {
      triggerHeartBurst('👑');
    }
    prevTotalDaresRef.current = totalDaresTonight;
  }, [totalDaresTonight]);

  useEffect(() => {
    setSelectedSquare(null);
  }, [chess?.moveCount, chess?.winnerColor, activeDare?.id]);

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

  const boardState: ChessBoardState | null = useMemo(() => {
    if (!chess) return null;
    return {
      board: chess.board,
      turn: chess.turn,
      castling: chess.castling,
      enPassantTarget: chess.enPassantTarget,
      inCheckColor: chess.inCheckColor,
      winnerColor: chess.winnerColor,
      capturedByWhite: chess.capturedByWhite,
      capturedByBlack: chess.capturedByBlack,
      lastMove: chess.lastMove,
      moveCount: chess.moveCount,
    };
  }, [chess]);

  const legalDestinations = useMemo(() => {
    if (!boardState || !selectedSquare || !chess) return [];
    if (chess.turn !== chess.yourColor || activeDare || chess.winnerColor) {
      return [];
    }
    return getLegalDestinations(boardState, selectedSquare);
  }, [boardState, selectedSquare, chess, activeDare]);

  if (!chess || !boardState) return null;

  const isYourTurn =
    chess.turn === chess.yourColor && !activeDare && !chess.winnerColor;
  const flipped = chess.yourColor === 'b';
  const rowIndices = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const colIndices = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const yourCaptured =
    chess.yourColor === 'w' ? chess.capturedByWhite : chess.capturedByBlack;
  const partnerCaptured =
    chess.yourColor === 'w' ? chess.capturedByBlack : chess.capturedByWhite;
  const partnerColor: ChessColor = chess.yourColor === 'w' ? 'b' : 'w';

  const handleSquareClick = (row: number, col: number, piece: ChessPiece | null) => {
    if (!isYourTurn) return;
    const sq = coordToSquare(row, col);

    if (selectedSquare && legalDestinations.includes(sq)) {
      onMovePiece(selectedSquare, sq);
      setSelectedSquare(null);
      return;
    }

    if (piece && piece.color === chess.yourColor) {
      setSelectedSquare(selectedSquare === sq ? null : sq);
      return;
    }

    setSelectedSquare(null);
  };

  const contextCaptureName = chess.lastMove?.captured
    ? `${CHESS_PIECE_NAMES[chess.lastMove.captured]} Captured`
    : 'Captured Piece Penalty';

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

      <div className="relative z-10 flex-1 flex flex-col justify-between px-3 sm:px-6 py-3 sm:py-4 max-w-5xl mx-auto w-full min-w-0">
        {/* TOP: Partner HUD */}
        <section aria-label="Partner zone" className="flex flex-col items-center gap-2">
          <div className="w-full flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2 rounded-xl bg-[#140B10]/85 border border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm sm:text-base text-[#FCF9F5] truncate">
                    {game.partner?.name ?? 'Partner'}
                  </span>
                  <span className="text-xs text-[#E6B873] whitespace-nowrap">
                    · {partnerColor === 'w' ? 'White' : 'Black'}
                  </span>
                  {chess.turn === partnerColor && !chess.winnerColor && (
                    <span className="text-xs font-semibold text-[#6FE0B4] whitespace-nowrap">
                      · Thinking
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#B79D93] tabular-nums flex items-center gap-1.5 flex-wrap">
                  <span>
                    Wins {game.partner?.score ?? 0} · {game.partner?.daresCompleted ?? 0} dares done
                  </span>
                  {partnerCaptured.length > 0 && (
                    <span className="text-[#F9B4BF]">
                      · Took:{' '}
                      {partnerCaptured
                        .map((t) => PIECE_GLYPHS[chess.yourColor][t])
                        .join('')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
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
                  triggerHeartBurst('❤️');
                  onSendChat('Sending a kiss', 'reaction', { emoji: '❤️' });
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
        </section>

        {/* CENTER: Love Chess Board */}
        <section
          aria-label="Love Chess board"
          className="my-2 sm:my-3 flex flex-col items-center justify-center gap-2.5"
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

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
            <span className="text-xs font-medium text-[#E6B873] tabular-nums">
              Love Chess · {EDITION_LABELS[game.rpsEdition]}
            </span>
            <span className="text-xs text-[#B79D93]">
              · Lose a piece = 18+ Truth or Dare
            </span>
          </div>

          {/* Interactive 8x8 Board */}
          <div className="relative p-2 sm:p-3 rounded-2xl bg-[#160B10]/95 border border-[#E6B873]/35 shadow-[0_22px_55px_rgba(0,0,0,0.6)]">
            <div className="grid grid-cols-8 w-[min(86vw,390px)] sm:w-[min(62vh,440px)] aspect-square rounded-lg overflow-hidden border border-[#E6B873]/25">
              {rowIndices.map((r, visualRowIdx) =>
                colIndices.map((c, visualColIdx) => {
                  const piece = chess.board[r][c];
                  const sq = coordToSquare(r, c);
                  const isLightSquare = (r + c) % 2 === 0;
                  const isSelected = selectedSquare === sq;
                  const isLegal = legalDestinations.includes(sq);
                  const isLastMoveSq =
                    chess.lastMove?.from === sq || chess.lastMove?.to === sq;
                  const isCheckedKing =
                    piece?.type === 'k' && piece.color === chess.inCheckColor;
                  const canSelect = Boolean(
                    isYourTurn && piece && piece.color === chess.yourColor
                  );

                  return (
                    <button
                      key={sq}
                      type="button"
                      onClick={() => handleSquareClick(r, c, piece)}
                      aria-label={`Square ${sq}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${CHESS_PIECE_NAMES[piece.type]}` : ''}`}
                      className={`relative flex items-center justify-center select-none transition-colors ${
                        isCheckedKing
                          ? 'bg-[#C8233E]/85'
                          : isSelected
                            ? 'bg-[#E6B873]/55'
                            : isLastMoveSq
                              ? isLightSquare
                                ? 'bg-[#7A5344]'
                                : 'bg-[#56333B]'
                              : isLightSquare
                                ? 'bg-[#5C3A45]'
                                : 'bg-[#28131D]'
                      } ${
                        canSelect || isLegal
                          ? 'cursor-pointer hover:brightness-110'
                          : 'cursor-default'
                      }`}
                    >
                      {/* Coordinate labels on board edge */}
                      {visualColIdx === 0 && (
                        <span className="pointer-events-none absolute top-0.5 left-1 text-[9px] font-mono text-[#E2D5CF]/55 leading-none">
                          {8 - r}
                        </span>
                      )}
                      {visualRowIdx === 7 && (
                        <span className="pointer-events-none absolute bottom-0.5 right-1 text-[9px] font-mono text-[#E2D5CF]/55 leading-none">
                          {String.fromCharCode(97 + c)}
                        </span>
                      )}

                      {/* Legal destination marker */}
                      {isLegal && !piece && (
                        <span className="w-3 h-3 rounded-full bg-[#E6B873]/80 shadow-[0_0_8px_rgba(230,184,115,0.65)]" />
                      )}
                      {isLegal && piece && (
                        <span className="pointer-events-none absolute inset-1 rounded-full border-2 border-[#E6B873]" />
                      )}

                      {/* Piece Glyph */}
                      {piece && (
                        <motion.span
                          key={`${sq}-${piece.color}-${piece.type}`}
                          initial={{ scale: 0.85 }}
                          animate={{ scale: isSelected ? 1.12 : 1 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                          className={`text-2xl sm:text-4xl leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)] ${
                            piece.color === 'w'
                              ? 'text-[#FFF7EC]'
                              : 'text-[#12070C] [text-shadow:0_0_2px_rgba(242,155,168,0.85)]'
                          }`}
                        >
                          {PIECE_GLYPHS[piece.color][piece.type]}
                        </motion.span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Match Over Banner */}
          {chess.winnerColor && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 rounded-xl bg-[#24121B] border border-[#E6B873]/50"
            >
              <Crown className="w-4 h-4 text-[#E6B873]" />
              <span className="text-sm font-semibold text-[#FCF9F5]">
                {chess.winnerColor === 'draw'
                  ? 'Stalemate — Cozy Draw!'
                  : chess.winnerColor === chess.yourColor
                    ? 'Checkmate! You won this Love Chess match!'
                    : `Checkmate! ${game.partner?.name ?? 'Partner'} won this match!`}
              </span>
              <button
                type="button"
                onClick={onNewGame}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#1A0E14] bg-[#E6B873] hover:bg-[#F0C98A] rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Rematch (Swap Colors)</span>
              </button>
            </motion.div>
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
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#140B10]/85 border border-white/10 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-semibold text-[#FCF9F5] truncate">
              <span>{game.you.name} (You)</span>
              <span className="text-xs text-[#E6B873] font-normal">
                · {chess.yourColor === 'w' ? 'White' : 'Black'}
              </span>
              {isYourTurn && (
                <span className="inline-flex items-center gap-1 text-xs text-[#6FE0B4]">
                  · <Sparkles className="w-3 h-3" /> Your Move
                </span>
              )}
            </div>
            <div className="text-[#B79D93] tabular-nums text-xs flex items-center gap-2 flex-wrap">
              {yourCaptured.length > 0 && (
                <span className="text-[#E6B873]">
                  Captured: {yourCaptured.map((t) => PIECE_GLYPHS[partnerColor][t]).join('')} ·
                </span>
              )}
              <span>
                Move {chess.moveCount} · Wins {game.you.score} ·{' '}
                {game.you.daresCompleted} dares done
              </span>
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

      {/* ACTIVE CAPTURE TRUTH OR DARE MODAL */}
      <CoupleDareModal
        activeDare={activeDare}
        yourId={game.you.id}
        partnerName={game.partner?.name ?? 'Partner'}
        rpsEdition={game.rpsEdition}
        contextTitle={contextCaptureName}
        confirmLabel="Confirm & Back to Board"
        afterConfirmNote="Once confirmed, the Love Chess match resumes right away."
        onSelectDare={onSelectDare}
        onShuffleDareOptions={onShuffleDareOptions}
        onSubmitDareDone={onSubmitDareDone}
        onDeclineDare={onDeclineDare}
        onVerifyDare={onVerifyDare}
        onSendChat={onSendChat}
        onTriggerHeartBurst={triggerHeartBurst}
      />
    </div>
  );
};
