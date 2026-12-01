import { pickRpsDareOptions, resolveRpsWinner } from '../shared/rpsDares';
import type {
  ActiveDareState,
  ChatMessage,
  ClientGameState,
  DarePrompt,
  GameMode,
  RpsChoice,
  RpsEdition,
  RpsPhase,
} from '../shared/types';
import type { LocalPlayer } from './localEngine';

export interface LocalRpsEngineState {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  rpsEdition: RpsEdition;
  longDistanceMode: boolean;
  players: [LocalPlayer, LocalPlayer];
  activeViewerIndex: 0 | 1;
  throwNumber: number;
  rpsPhase: RpsPhase;
  picks: Record<string, RpsChoice>;
  throwWinnerId: string | null;
  activeDare: ActiveDareState | null;
  customDares: DarePrompt[];
  messages: ChatMessage[];
  lastActionText: string;
  needsPrivacyCurtain: boolean;
}

const CHOICES: RpsChoice[] = ['stone', 'paper', 'scissor'];

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function initLocalRpsGame(params: {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  player1Name: string;
  player2Name: string;
  rpsEdition: RpsEdition;
  longDistanceMode: boolean;
  customDares: DarePrompt[];
}): LocalRpsEngineState {
  const p1: LocalPlayer = {
    id: 'rps-p1',
    name: params.player1Name.trim() || 'Partner 1',
    hand: [],
    calledUno: false,
    score: 0,
    daresCompleted: 0,
  };
  const p2: LocalPlayer = {
    id: 'rps-p2',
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
    throwNumber: 1,
    rpsPhase: 'PICKING',
    picks: {},
    throwWinnerId: null,
    activeDare: null,
    customDares: params.customDares,
    messages: [],
    lastActionText: 'Throw 1 — choose Stone, Paper, or Scissor!',
    needsPrivacyCurtain: false,
  };
}

export function localRpsPick(
  state: LocalRpsEngineState,
  playerId: string,
  choice: RpsChoice
): LocalRpsEngineState {
  if (state.rpsPhase !== 'PICKING') return state;

  const picks: Record<string, RpsChoice> = { ...state.picks, [playerId]: choice };
  const p1 = state.players[0];
  const p2 = state.players[1];

  // In Bot mode, bot immediately throws randomly when player 1 picks
  if (state.mode === 'bot' && playerId === p1.id) {
    picks[p2.id] = CHOICES[Math.floor(Math.random() * CHOICES.length)];
  }

  const c1 = picks[p1.id];
  const c2 = picks[p2.id];

  // In Pass & Play, if only P1 has picked, switch to P2 behind privacy curtain
  if (!c1 || !c2) {
    return {
      ...state,
      picks,
      activeViewerIndex: 1,
      needsPrivacyCurtain: state.mode === 'pass_and_play',
      lastActionText: `${p1.name} locked in their throw! Now ${p2.name} picks.`,
    };
  }

  const outcome = resolveRpsWinner(c1, c2);
  if (outcome === 'draw') {
    return {
      ...state,
      picks,
      rpsPhase: 'REVEAL_TIE',
      throwWinnerId: null,
      activeDare: null,
      activeViewerIndex: 0,
      needsPrivacyCurtain: false,
      lastActionText: `Tie! Both threw ${c1}. Rematch when ready!`,
    };
  }

  const winnerIdx: 0 | 1 = outcome === 'player1' ? 0 : 1;
  const loserIdx: 0 | 1 = winnerIdx === 0 ? 1 : 0;
  const winner = { ...state.players[winnerIdx], score: state.players[winnerIdx].score + 1 };
  const loser = state.players[loserIdx];
  const players: [LocalPlayer, LocalPlayer] =
    winnerIdx === 0 ? [winner, loser] : [loser, winner];

  const activeDare: ActiveDareState = {
    id: makeId('rps-dare'),
    issuedByPlayerId: winner.id,
    targetPlayerId: loser.id,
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

  return {
    ...state,
    players,
    picks,
    rpsPhase: 'CHOOSING_DARE',
    throwWinnerId: winner.id,
    activeDare,
    activeViewerIndex: state.mode === 'bot' ? 0 : winnerIdx,
    needsPrivacyCurtain: false,
    lastActionText: `${winner.name} wins Throw ${state.throwNumber}! Picking a Truth or Dare for ${loser.name}...`,
  };
}

export function localRpsNextThrow(
  state: LocalRpsEngineState
): LocalRpsEngineState {
  return {
    ...state,
    throwNumber: state.throwNumber + 1,
    rpsPhase: 'PICKING',
    picks: {},
    throwWinnerId: null,
    activeDare: null,
    activeViewerIndex: 0,
    needsPrivacyCurtain: false,
    lastActionText: `Throw ${state.throwNumber + 1} — pick Stone, Paper, or Scissor!`,
  };
}

export function localRpsShuffleDares(
  state: LocalRpsEngineState
): LocalRpsEngineState {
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

export function localRpsSelectDare(
  state: LocalRpsEngineState,
  params: { dareId?: string; customText?: string }
): LocalRpsEngineState {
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
    rpsPhase: 'AWAITING_EXECUTION',
    activeDare: {
      ...state.activeDare,
      selectedDare: selected,
      status: 'AWAITING_EXECUTION',
    },
    activeViewerIndex: state.mode === 'bot' ? 0 : targetIdx,
    needsPrivacyCurtain: false,
    lastActionText: `Challenge sent to ${state.players[targetIdx].name}!`,
  };
}

export function localRpsSubmitDone(
  state: LocalRpsEngineState
): LocalRpsEngineState {
  if (!state.activeDare || state.activeDare.status !== 'AWAITING_EXECUTION') return state;

  // In bot mode, if player 1 did the dare, bot confirms immediately
  if (state.mode === 'bot' && state.activeDare.targetPlayerId === state.players[0].id) {
    const p0 = { ...state.players[0], daresCompleted: state.players[0].daresCompleted + 1 };
    return {
      ...state,
      players: [p0, state.players[1]],
      throwNumber: state.throwNumber + 1,
      rpsPhase: 'PICKING',
      picks: {},
      throwWinnerId: null,
      activeDare: null,
      activeViewerIndex: 0,
      lastActionText: `${p0.name} completed the challenge! Ready for Throw ${state.throwNumber + 1}.`,
    };
  }

  const issuerIdx: 0 | 1 =
    state.activeDare.issuedByPlayerId === state.players[1].id ? 1 : 0;

  return {
    ...state,
    rpsPhase: 'AWAITING_VERIFICATION',
    activeDare: {
      ...state.activeDare,
      status: 'AWAITING_VERIFICATION',
    },
    activeViewerIndex: state.mode === 'bot' ? 0 : issuerIdx,
    lastActionText: 'Awaiting partner confirmation...',
  };
}

export function localRpsDeclineDare(
  state: LocalRpsEngineState,
  reason?: string
): LocalRpsEngineState {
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

  return {
    ...state,
    players,
    throwNumber: state.throwNumber + 1,
    rpsPhase: 'PICKING',
    picks: {},
    throwWinnerId: null,
    activeDare: null,
    activeViewerIndex: 0,
    lastActionText: cleanReason
      ? `${target.name} skipped (+1 bonus pt to ${issuer.name}): "${cleanReason}"`
      : `${target.name} skipped (+1 bonus pt to ${issuer.name}).`,
  };
}

export function localRpsVerifyDare(
  state: LocalRpsEngineState,
  approved: boolean
): LocalRpsEngineState {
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

    return {
      ...state,
      players,
      throwNumber: state.throwNumber + 1,
      rpsPhase: 'PICKING',
      picks: {},
      throwWinnerId: null,
      activeDare: null,
      activeViewerIndex: 0,
      lastActionText: `${target.name} completed it! Ready for Throw ${state.throwNumber + 1}.`,
    };
  }

  return {
    ...state,
    rpsPhase: 'AWAITING_EXECUTION',
    activeDare: {
      ...state.activeDare,
      status: 'AWAITING_EXECUTION',
      nudgeCount: state.activeDare.nudgeCount + 1,
    },
    activeViewerIndex: state.mode === 'bot' ? 0 : targetIdx,
    lastActionText: `Nudged ${state.players[targetIdx].name} — give it one more try!`,
  };
}

export function localRpsAddChat(
  state: LocalRpsEngineState,
  senderId: string,
  text: string,
  kind: 'chat' | 'reaction' | 'voice',
  audioDataUrl?: string,
  audioDurationSec?: number,
  emoji?: string
): LocalRpsEngineState {
  const sender = state.players.find((p) => p.id === senderId) ?? state.players[0];
  const msg: ChatMessage = {
    id: makeId('rps-msg'),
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

export function toClientViewFromRpsLocal(
  state: LocalRpsEngineState
): ClientGameState {
  const viewer = state.players[state.activeViewerIndex];
  const partner = state.players[state.activeViewerIndex === 0 ? 1 : 0];
  const bothPicked = Boolean(
    state.picks[viewer.id] && state.picks[partner.id]
  );

  return {
    roomCode: state.mode === 'bot' ? 'SOLO' : 'LOCAL',
    gameType: 'rps',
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
    currentTurnPlayerId: viewer.id,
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
    roundNumber: state.throwNumber,
    rps: {
      throwNumber: state.throwNumber,
      rpsPhase: state.rpsPhase,
      yourChoice: state.picks[viewer.id] ?? null,
      partnerHasPicked: Boolean(state.picks[partner.id]),
      partnerChoice: bothPicked ? state.picks[partner.id] ?? null : null,
      throwWinnerId: state.throwWinnerId,
      activeDare: state.activeDare,
    },
    chess: null,
    smashPass: null,
    knowPartner: null,
  };
}
