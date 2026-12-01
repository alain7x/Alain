import {
  applyChessMove,
  CHESS_PIECE_NAMES,
  createInitialChessBoardState,
  type ChessBoardState,
} from '../shared/chessEngine';
import { pickRpsDareOptions } from '../shared/rpsDares';
import type {
  ActiveDareState,
  ChatMessage,
  ClientGameState,
  DarePrompt,
  GameMode,
  RpsEdition,
} from '../shared/types';
import type { LocalPlayer } from './localEngine';

export interface LocalChessEngineState {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  rpsEdition: RpsEdition;
  longDistanceMode: boolean;
  players: [LocalPlayer, LocalPlayer];
  activeViewerIndex: 0 | 1;
  boardState: ChessBoardState;
  whitePlayerId: string;
  blackPlayerId: string;
  activeDare: ActiveDareState | null;
  customDares: DarePrompt[];
  messages: ChatMessage[];
  roundNumber: number;
  lastActionText: string;
  needsPrivacyCurtain: boolean;
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function initLocalChessGame(params: {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  player1Name: string;
  player2Name: string;
  rpsEdition: RpsEdition;
  longDistanceMode: boolean;
  customDares: DarePrompt[];
}): LocalChessEngineState {
  const p1: LocalPlayer = {
    id: 'local-p1',
    name: params.player1Name.trim() || 'Partner 1',
    hand: [],
    calledUno: false,
    score: 0,
    daresCompleted: 0,
  };
  const p2: LocalPlayer = {
    id: 'local-p2',
    name:
      params.mode === 'bot'
        ? 'Mochi (Date Bot)'
        : params.player2Name.trim() || 'Partner 2',
    hand: [],
    calledUno: false,
    score: 0,
    daresCompleted: 0,
  };

  return {
    mode: params.mode,
    rpsEdition: params.rpsEdition,
    longDistanceMode: params.longDistanceMode,
    players: [p1, p2],
    activeViewerIndex: 0,
    boardState: createInitialChessBoardState(),
    whitePlayerId: p1.id,
    blackPlayerId: p2.id,
    activeDare: null,
    customDares: params.customDares,
    messages: [],
    roundNumber: 1,
    lastActionText: `Love Chess — ${p1.name} (White) moves first! Every captured piece sparks an 18+ dare.`,
    needsPrivacyCurtain: false,
  };
}

export function localChessMove(
  state: LocalChessEngineState,
  playerId: string,
  from: string,
  to: string
): LocalChessEngineState {
  if (state.activeDare || state.boardState.winnerColor) return state;
  const expectedId =
    state.boardState.turn === 'w' ? state.whitePlayerId : state.blackPlayerId;
  if (expectedId !== playerId) return state;

  const res = applyChessMove(state.boardState, from, to);
  if ('error' in res) return state;

  const moverIdx = state.players[0].id === playerId ? 0 : 1;
  const oppIdx = moverIdx === 0 ? 1 : 0;
  const mover = { ...state.players[moverIdx] };
  const opp = { ...state.players[oppIdx] };

  let activeDare: ActiveDareState | null = null;
  let lastActionText = `${mover.name} moved ${from.toUpperCase()} → ${to.toUpperCase()}.`;
  let nextViewerIndex: 0 | 1 =
    state.mode === 'bot' ? 0 : (oppIdx as 0 | 1);
  let needsCurtain = false;

  if (res.nextState.winnerColor === 'w' || res.nextState.winnerColor === 'b') {
    mover.score += 1;
    lastActionText = `Checkmate! ${mover.name} won the Love Chess match!`;
  } else if (res.nextState.winnerColor === 'draw') {
    lastActionText = 'Stalemate! A sweet draw.';
  } else if (res.capturedPiece) {
    const pieceName = CHESS_PIECE_NAMES[res.capturedPiece];
    activeDare = {
      id: makeId('chess-dare'),
      issuedByPlayerId: mover.id,
      targetPlayerId: opp.id,
      cardValue: 'dare2',
      penaltyCount: 1,
      status: 'CHOOSING_DARE',
      selectedDare: null,
      dareOptions: pickRpsDareOptions(
        state.rpsEdition,
        state.longDistanceMode,
        state.customDares,
        3
      ),
      nudgeCount: 0,
      createdAt: Date.now(),
    };
    nextViewerIndex = state.mode === 'bot' ? 0 : (moverIdx as 0 | 1);
    lastActionText = `${mover.name} captured ${opp.name}’s ${pieceName}! Pick a Truth or Dare!`;
  } else if (res.nextState.inCheckColor) {
    lastActionText = `Check! ${opp.name}’s King is in check.`;
  }

  const players: [LocalPlayer, LocalPlayer] =
    moverIdx === 0 ? [mover, opp] : [opp, mover];

  return {
    ...state,
    players,
    boardState: res.nextState,
    activeDare,
    activeViewerIndex: nextViewerIndex,
    lastActionText,
    needsPrivacyCurtain: needsCurtain,
  };
}

export function localChessNewGame(
  state: LocalChessEngineState
): LocalChessEngineState {
  const nextWhite = state.blackPlayerId;
  const nextBlack = state.whitePlayerId;
  const whitePlayer = state.players.find((p) => p.id === nextWhite) ?? state.players[0];
  return {
    ...state,
    roundNumber: state.roundNumber + 1,
    boardState: createInitialChessBoardState(),
    whitePlayerId: nextWhite,
    blackPlayerId: nextBlack,
    activeDare: null,
    activeViewerIndex:
      state.mode === 'bot'
        ? 0
        : nextWhite === state.players[0].id
          ? 0
          : 1,
    lastActionText: `New Match — ${whitePlayer.name} plays White first!`,
    needsPrivacyCurtain: false,
  };
}

export function localChessShuffleDares(
  state: LocalChessEngineState
): LocalChessEngineState {
  if (!state.activeDare || state.activeDare.status !== 'CHOOSING_DARE') return state;
  const prevIds = state.activeDare.dareOptions.map((d) => d.id);
  return {
    ...state,
    activeDare: {
      ...state.activeDare,
      dareOptions: pickRpsDareOptions(
        state.rpsEdition,
        state.longDistanceMode,
        state.customDares,
        3,
        prevIds
      ),
    },
  };
}

export function localChessSelectDare(
  state: LocalChessEngineState,
  params: { dareId?: string; customText?: string }
): LocalChessEngineState {
  if (!state.activeDare || state.activeDare.status !== 'CHOOSING_DARE') return state;
  let selected: DarePrompt | undefined;
  if (params.customText && params.customText.trim()) {
    selected = {
      id: makeId('custom'),
      text: params.customText.trim().slice(0, 180),
      vibe: state.rpsEdition === 'dark_night' ? 'spicy' : 'flirty',
      longDistanceFriendly: true,
      isCustom: true,
    };
  } else if (params.dareId) {
    selected = state.activeDare.dareOptions.find((d) => d.id === params.dareId);
  }
  if (!selected) return state;

  const targetIdx: 0 | 1 =
    state.activeDare.targetPlayerId === state.players[1].id ? 1 : 0;

  return {
    ...state,
    activeDare: {
      ...state.activeDare,
      selectedDare: selected,
      status: 'AWAITING_EXECUTION',
    },
    activeViewerIndex: state.mode === 'bot' ? 0 : targetIdx,
    lastActionText: `Capture dare sent to ${state.players[targetIdx].name}!`,
  };
}

export function localChessSubmitDone(
  state: LocalChessEngineState
): LocalChessEngineState {
  if (!state.activeDare || state.activeDare.status !== 'AWAITING_EXECUTION') return state;

  if (state.mode === 'bot' && state.activeDare.targetPlayerId === state.players[0].id) {
    const p0 = {
      ...state.players[0],
      daresCompleted: state.players[0].daresCompleted + 1,
    };
    return {
      ...state,
      players: [p0, state.players[1]],
      activeDare: null,
      activeViewerIndex: 0,
      lastActionText: `${p0.name} completed the capture dare! Back to the board.`,
    };
  }

  const issuerIdx: 0 | 1 =
    state.activeDare.issuedByPlayerId === state.players[1].id ? 1 : 0;

  return {
    ...state,
    activeDare: {
      ...state.activeDare,
      status: 'AWAITING_VERIFICATION',
    },
    activeViewerIndex: state.mode === 'bot' ? 0 : issuerIdx,
    lastActionText: 'Awaiting partner confirmation...',
  };
}

export function localChessDeclineDare(
  state: LocalChessEngineState,
  reason?: string
): LocalChessEngineState {
  if (!state.activeDare || state.activeDare.status !== 'AWAITING_EXECUTION') return state;
  const targetIdx: 0 | 1 =
    state.activeDare.targetPlayerId === state.players[1].id ? 1 : 0;
  const issuerIdx: 0 | 1 = targetIdx === 0 ? 1 : 0;

  const issuer = {
    ...state.players[issuerIdx],
    score: state.players[issuerIdx].score + 1,
  };
  const target = state.players[targetIdx];
  const players: [LocalPlayer, LocalPlayer] =
    issuerIdx === 0 ? [issuer, target] : [target, issuer];
  const cleanReason = reason?.trim().slice(0, 120);

  const nextTurnViewer: 0 | 1 =
    state.mode === 'bot'
      ? 0
      : (state.boardState.turn === 'w'
          ? state.whitePlayerId
          : state.blackPlayerId) === state.players[1].id
        ? 1
        : 0;

  return {
    ...state,
    players,
    activeDare: null,
    activeViewerIndex: nextTurnViewer,
    lastActionText: cleanReason
      ? `${target.name} skipped (+1 bonus pt to ${issuer.name}): "${cleanReason}"`
      : `${target.name} skipped (+1 bonus pt to ${issuer.name}).`,
  };
}

export function localChessVerifyDare(
  state: LocalChessEngineState,
  approved: boolean
): LocalChessEngineState {
  if (!state.activeDare || state.activeDare.status !== 'AWAITING_VERIFICATION') return state;
  const targetIdx: 0 | 1 =
    state.activeDare.targetPlayerId === state.players[1].id ? 1 : 0;
  const issuerIdx: 0 | 1 = targetIdx === 0 ? 1 : 0;

  if (approved) {
    const target = {
      ...state.players[targetIdx],
      daresCompleted: state.players[targetIdx].daresCompleted + 1,
    };
    const issuer = state.players[issuerIdx];
    const players: [LocalPlayer, LocalPlayer] =
      targetIdx === 0 ? [target, issuer] : [issuer, target];

    const nextTurnViewer: 0 | 1 =
      state.mode === 'bot'
        ? 0
        : (state.boardState.turn === 'w'
            ? state.whitePlayerId
            : state.blackPlayerId) === state.players[1].id
          ? 1
          : 0;

    return {
      ...state,
      players,
      activeDare: null,
      activeViewerIndex: nextTurnViewer,
      lastActionText: `${target.name} completed the capture dare! Back to the board.`,
    };
  }

  return {
    ...state,
    activeDare: {
      ...state.activeDare,
      status: 'AWAITING_EXECUTION',
      nudgeCount: state.activeDare.nudgeCount + 1,
    },
    activeViewerIndex: state.mode === 'bot' ? 0 : targetIdx,
    lastActionText: `Nudged ${state.players[targetIdx].name} — try again!`,
  };
}

export function localChessAddChat(
  state: LocalChessEngineState,
  senderId: string,
  text: string,
  kind: 'chat' | 'reaction' | 'voice',
  audioDataUrl?: string,
  audioDurationSec?: number,
  emoji?: string
): LocalChessEngineState {
  const sender = state.players.find((p) => p.id === senderId) ?? state.players[0];
  const msg: ChatMessage = {
    id: makeId('chess-msg'),
    senderId: sender.id,
    senderName: sender.name,
    text:
      kind === 'voice'
        ? text.trim().slice(0, 120) || 'Voice Note'
        : text.trim().slice(0, 220),
    kind,
    emoji: emoji ? emoji.trim().slice(0, 12) : undefined,
    audioDataUrl: kind === 'voice' ? audioDataUrl : undefined,
    audioDurationSec: kind === 'voice' ? audioDurationSec : undefined,
    timestamp: Date.now(),
  };
  return { ...state, messages: [...state.messages, msg].slice(-60) };
}

export function toClientViewFromChessLocal(
  state: LocalChessEngineState
): ClientGameState {
  const viewer = state.players[state.activeViewerIndex];
  const partner = state.players[state.activeViewerIndex === 0 ? 1 : 0];
  return {
    roomCode: state.mode === 'bot' ? 'SOLO' : 'LOCAL',
    gameType: 'chess',
    rpsEdition: state.rpsEdition,
    mode: state.mode,
    phase: 'PLAYING',
    vibe: state.rpsEdition === 'dark_night' ? 'spicy' : 'flirty',
    longDistanceMode: state.longDistanceMode,
    hostId: state.players[0].id,
    you: {
      id: viewer.id,
      name: viewer.name,
      hand: [],
      calledUno: false,
      score: viewer.score,
      daresCompleted: viewer.daresCompleted,
    },
    partner: {
      id: partner.id,
      name: partner.name,
      cardCount: 0,
      connected: true,
      calledUno: false,
      score: partner.score,
      daresCompleted: partner.daresCompleted,
    },
    currentTurnPlayerId:
      state.boardState.turn === 'w' ? state.whitePlayerId : state.blackPlayerId,
    topDiscard: null,
    discardHistory: [],
    activeColor: 'crimson',
    drawPileCount: 0,
    activeDare: state.activeDare,
    winnerId: null,
    roundPointsAwarded: 0,
    lastActionText: state.lastActionText,
    customDares: state.customDares,
    unoCatchablePlayerId: null,
    messages: state.messages,
    roundNumber: state.roundNumber,
    rps: null,
    chess: {
      board: state.boardState.board,
      turn: state.boardState.turn,
      yourColor: state.whitePlayerId === viewer.id ? 'w' : 'b',
      whitePlayerId: state.whitePlayerId,
      blackPlayerId: state.blackPlayerId,
      castling: state.boardState.castling,
      enPassantTarget: state.boardState.enPassantTarget,
      inCheckColor: state.boardState.inCheckColor,
      winnerColor: state.boardState.winnerColor,
      capturedByWhite: state.boardState.capturedByWhite,
      capturedByBlack: state.boardState.capturedByBlack,
      lastMove: state.boardState.lastMove,
      moveCount: state.boardState.moveCount,
      activeDare: state.activeDare,
    },
    smashPass: null,
    knowPartner: null,
  };
}
