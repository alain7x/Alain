export type ActiveColor = 'crimson' | 'amber' | 'emerald' | 'cobalt';
export type CardColor = ActiveColor | 'wild';

export type CardValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'dare2'
  | 'wild'
  | 'wild_dare'
  | 'wild_draw4_dare';

export interface Card {
  id: string;
  color: CardColor;
  value: CardValue;
}

export type GameType = 'uno' | 'rps' | 'chess' | 'smash_pass' | 'know_partner';
export type RpsEdition = 'cute_romantic' | 'dark_night' | 'both';
export type RpsChoice = 'stone' | 'paper' | 'scissor';
export type RpsPhase =
  | 'PICKING'
  | 'REVEAL_TIE'
  | 'CHOOSING_DARE'
  | 'AWAITING_EXECUTION'
  | 'AWAITING_VERIFICATION';

export type VibeLevel = 'cozy' | 'flirty' | 'spicy' | 'mixed';
export type DareVibe = Exclude<VibeLevel, 'mixed'>;
export type GameMode = 'online' | 'pass_and_play' | 'bot';
export type GamePhase = 'LOBBY' | 'PLAYING' | 'ROUND_OVER';

export interface DarePrompt {
  id: string;
  text: string;
  vibe: DareVibe;
  kind?: 'truth' | 'dare';
  longDistanceFriendly: boolean;
  longDistanceText?: string;
  isCustom?: boolean;
}

export type DareStatus =
  | 'CHOOSING_DARE'
  | 'AWAITING_EXECUTION'
  | 'AWAITING_VERIFICATION';

export interface ActiveDareState {
  id: string;
  issuedByPlayerId: string;
  targetPlayerId: string;
  cardValue: CardValue;
  penaltyCount: number;
  status: DareStatus;
  selectedDare: DarePrompt | null;
  dareOptions: DarePrompt[];
  nudgeCount: number;
  createdAt: number;
}

export interface RpsStateView {
  throwNumber: number;
  rpsPhase: RpsPhase;
  yourChoice: RpsChoice | null;
  partnerHasPicked: boolean;
  partnerChoice: RpsChoice | null;
  throwWinnerId: string | null;
  activeDare: ActiveDareState | null;
}

/* --- Love Chess Types --- */
export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  type: ChessPieceType;
  color: ChessColor;
}

export interface ChessMoveRecord {
  from: string;
  to: string;
  piece: ChessPieceType;
  color: ChessColor;
  captured?: ChessPieceType;
  promotion?: ChessPieceType;
  isCheck?: boolean;
}

export interface ChessCastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessStateView {
  board: (ChessPiece | null)[][];
  turn: ChessColor;
  yourColor: ChessColor;
  whitePlayerId: string;
  blackPlayerId: string;
  castling: ChessCastlingRights;
  enPassantTarget: string | null;
  inCheckColor: ChessColor | null;
  winnerColor: ChessColor | 'draw' | null;
  capturedByWhite: ChessPieceType[];
  capturedByBlack: ChessPieceType[];
  lastMove: ChessMoveRecord | null;
  moveCount: number;
  activeDare: ActiveDareState | null;
}

/* --- Smash or Pass Types --- */
export type SmashPassPick = 'smash' | 'pass';
export type SmashPassPhase = 'PICKING' | 'REVEAL' | 'DARE';

export interface SmashPassCard {
  id: string;
  category: string;
  title: string;
  description: string;
  vibe: 'cute' | 'flirty' | 'spicy';
}

export interface SmashPassStateView {
  cardNumber: number;
  card: SmashPassCard;
  phase: SmashPassPhase;
  yourPick: SmashPassPick | null;
  partnerHasPicked: boolean;
  partnerPick: SmashPassPick | null;
  outcome: 'both_smash' | 'both_pass' | 'mismatch' | null;
  matchesCount: number;
  activeDare: ActiveDareState | null;
}

/* --- How Much Do You Know Your Partner Types --- */
export type KnowPartnerPhase = 'SETTING_ANSWER' | 'GUESSING' | 'REVEAL' | 'DARE';

export interface KnowPartnerQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
}

export interface KnowPartnerStateView {
  questionNumber: number;
  question: KnowPartnerQuestion;
  phase: KnowPartnerPhase;
  spotlightPlayerId: string;
  guesserPlayerId: string;
  truthAnswer: string | null;
  guessAnswer: string | null;
  hasTruthSet: boolean;
  isMatch: boolean | null;
  matchedCount: number;
  answeredCount: number;
  activeDare: ActiveDareState | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  kind: 'chat' | 'reaction' | 'system' | 'voice';
  emoji?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  timestamp: number;
}

export type VoiceSignalPayload =
  | { kind: 'join' }
  | { kind: 'leave' }
  | { kind: 'mute'; muted: boolean }
  | { kind: 'offer'; sdp: { type: 'offer' | 'answer' | 'pranswer' | 'rollback'; sdp?: string } }
  | { kind: 'answer'; sdp: { type: 'offer' | 'answer' | 'pranswer' | 'rollback'; sdp?: string } }
  | {
      kind: 'ice';
      candidate: {
        candidate?: string;
        sdpMid?: string | null;
        sdpMLineIndex?: number | null;
        usernameFragment?: string | null;
      };
    };

export interface PlayerPublicView {
  id: string;
  name: string;
  cardCount: number;
  connected: boolean;
  calledUno: boolean;
  score: number;
  daresCompleted: number;
}

export interface PlayerPrivateView {
  id: string;
  name: string;
  hand: Card[];
  calledUno: boolean;
  score: number;
  daresCompleted: number;
}

export interface ClientGameState {
  roomCode: string;
  gameType: GameType;
  rpsEdition: RpsEdition;
  mode: GameMode;
  phase: GamePhase;
  vibe: VibeLevel;
  longDistanceMode: boolean;
  hostId: string;
  you: PlayerPrivateView;
  partner: PlayerPublicView | null;
  currentTurnPlayerId: string;
  topDiscard: Card | null;
  discardHistory: Card[];
  activeColor: ActiveColor;
  drawPileCount: number;
  activeDare: ActiveDareState | null;
  winnerId: string | null;
  roundPointsAwarded: number;
  lastActionText: string;
  customDares: DarePrompt[];
  unoCatchablePlayerId: string | null;
  messages: ChatMessage[];
  roundNumber: number;
  rps: RpsStateView | null;
  chess: ChessStateView | null;
  smashPass: SmashPassStateView | null;
  knowPartner: KnowPartnerStateView | null;
}

export type ClientToServerEvent =
  | {
      type: 'CREATE_ROOM';
      playerName: string;
      playerToken: string;
      gameType?: GameType;
      rpsEdition?: RpsEdition;
      vibe: VibeLevel;
      longDistanceMode: boolean;
      customDares: DarePrompt[];
    }
  | {
      type: 'JOIN_ROOM';
      roomCode: string;
      playerName: string;
      playerToken: string;
    }
  | {
      type: 'UPDATE_SETTINGS';
      gameType?: GameType;
      rpsEdition?: RpsEdition;
      vibe: VibeLevel;
      longDistanceMode: boolean;
      customDares: DarePrompt[];
    }
  | { type: 'START_GAME' }
  | { type: 'PLAY_CARD'; cardId: string; chosenColor?: ActiveColor }
  | { type: 'DRAW_CARD' }
  | { type: 'CALL_UNO' }
  | { type: 'CATCH_UNO' }
  | { type: 'SELECT_DARE'; dareId?: string; customText?: string }
  | { type: 'SHUFFLE_DARE_OPTIONS' }
  | { type: 'SUBMIT_DARE_DONE' }
  | { type: 'DECLINE_DARE'; reason?: string }
  | { type: 'VERIFY_DARE'; approved: boolean }
  | { type: 'RPS_PICK'; choice: RpsChoice }
  | { type: 'RPS_NEXT_THROW' }
  | { type: 'CHESS_MOVE'; from: string; to: string }
  | { type: 'CHESS_NEW_GAME' }
  | { type: 'SMASH_PASS_PICK'; pick: SmashPassPick }
  | { type: 'SMASH_PASS_NEXT' }
  | { type: 'SMASH_PASS_DARE' }
  | { type: 'KNOW_SET_ANSWER'; answer: string }
  | { type: 'KNOW_GUESS'; guess: string }
  | { type: 'KNOW_NEXT' }
  | { type: 'KNOW_SEND_DARE' }
  | {
      type: 'SEND_CHAT';
      text: string;
      kind: 'chat' | 'reaction' | 'voice';
      emoji?: string;
      audioDataUrl?: string;
      audioDurationSec?: number;
    }
  | { type: 'VOICE_SIGNAL'; payload: VoiceSignalPayload }
  | { type: 'NEXT_ROUND' };

export type ServerToClientEvent =
  | { type: 'STATE_SYNC'; state: ClientGameState }
  | {
      type: 'VOICE_SIGNAL';
      fromPlayerId: string;
      fromName: string;
      payload: VoiceSignalPayload;
    }
  | { type: 'ERROR'; message: string };
