import { pickRandomSmashPassCard } from '../shared/couplePrompts';
import { pickRpsDareOptions } from '../shared/rpsDares';
import type {
  ActiveDareState,
  ChatMessage,
  ClientGameState,
  DarePrompt,
  GameMode,
  RpsEdition,
  SmashPassCard,
  SmashPassPhase,
  SmashPassPick,
} from '../shared/types';
import type { LocalPlayer } from './localEngine';

export interface LocalSmashPassEngineState {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  rpsEdition: RpsEdition;
  longDistanceMode: boolean;
  players: [LocalPlayer, LocalPlayer];
  activeViewerIndex: 0 | 1;
  cardNumber: number;
  card: SmashPassCard;
  seenIds: string[];
  phase: SmashPassPhase;
  picks: Record<string, SmashPassPick>;
  outcome: 'both_smash' | 'both_pass' | 'mismatch' | null;
  matchesCount: number;
  activeDare: ActiveDareState | null;
  customDares: DarePrompt[];
  messages: ChatMessage[];
  lastActionText: string;
  needsPrivacyCurtain: boolean;
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function initLocalSmashPassGame(params: {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  player1Name: string;
  player2Name: string;
  rpsEdition: RpsEdition;
  longDistanceMode: boolean;
  customDares: DarePrompt[];
}): LocalSmashPassEngineState {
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
  const card = pickRandomSmashPassCard([]);
  return {
    mode: params.mode,
    rpsEdition: params.rpsEdition,
    longDistanceMode: params.longDistanceMode,
    players: [p1, p2],
    activeViewerIndex: 0,
    cardNumber: 1,
    card,
    seenIds: [card.id],
    phase: 'PICKING',
    picks: {},
    outcome: null,
    matchesCount: 0,
    activeDare: null,
    customDares: params.customDares,
    messages: [],
    lastActionText: 'Smash or Pass — secretly pick Smash or Pass!',
    needsPrivacyCurtain: false,
  };
}

export function localSmashPassPick(
  state: LocalSmashPassEngineState,
  playerId: string,
  pick: SmashPassPick
): LocalSmashPassEngineState {
  if (state.phase !== 'PICKING') return state;
  const picks = { ...state.picks, [playerId]: pick };

  if (state.mode === 'bot' && playerId === state.players[0].id) {
    const botPick: SmashPassPick =
      state.card.vibe === 'cute'
        ? Math.random() < 0.78
          ? 'smash'
          : 'pass'
        : Math.random() < 0.62
          ? 'smash'
          : 'pass';
    picks[state.players[1].id] = botPick;
  }

  const p1 = { ...state.players[0] };
  const p2 = { ...state.players[1] };
  const c1 = picks[p1.id];
  const c2 = picks[p2.id];

  if (!c1 || !c2) {
    return {
      ...state,
      picks,
      activeViewerIndex: 1,
      needsPrivacyCurtain: state.mode === 'pass_and_play',
      lastActionText: `${p1.name} locked in! Pass the screen to ${p2.name}.`,
    };
  }

  let outcome: 'both_smash' | 'both_pass' | 'mismatch';
  let matchesCount = state.matchesCount;
  let lastActionText = '';

  if (c1 === 'smash' && c2 === 'smash') {
    outcome = 'both_smash';
    matchesCount += 1;
    p1.score += 1;
    p2.score += 1;
    lastActionText = `Chemistry match! Both smashed "${state.card.title}" (+1 pt each)!`;
  } else if (c1 === 'pass' && c2 === 'pass') {
    outcome = 'both_pass';
    lastActionText = `Both passed on "${state.card.title}"!`;
  } else {
    outcome = 'mismatch';
    const smasher = c1 === 'smash' ? p1 : p2;
    const passer = c1 === 'smash' ? p2 : p1;
    lastActionText = `Mismatch! ${smasher.name} Smashed & ${passer.name} Passed — spark a Truth or Dare?`;
  }

  return {
    ...state,
    players: [p1, p2],
    picks,
    phase: 'REVEAL',
    outcome,
    matchesCount,
    activeViewerIndex: 0,
    needsPrivacyCurtain: false,
    lastActionText,
  };
}

export function localSmashPassNext(
  state: LocalSmashPassEngineState
): LocalSmashPassEngineState {
  if (state.activeDare) return state;
  const nextCard = pickRandomSmashPassCard(state.seenIds.slice(-16));
  return {
    ...state,
    cardNumber: state.cardNumber + 1,
    card: nextCard,
    seenIds: [...state.seenIds.slice(-16), nextCard.id],
    phase: 'PICKING',
    picks: {},
    outcome: null,
    activeDare: null,
    activeViewerIndex: 0,
    needsPrivacyCurtain: false,
    lastActionText: `Card #${state.cardNumber + 1}: "${nextCard.title}"`,
  };
}

export function localSmashPassLaunchDare(
  state: LocalSmashPassEngineState,
  challengerId: string
): LocalSmashPassEngineState {
  if (state.phase !== 'REVEAL' || state.outcome !== 'mismatch') return state;
  const challengerIdx: 0 | 1 =
    challengerId === state.players[1].id ? 1 : 0;
  const oppIdx: 0 | 1 = challengerIdx === 0 ? 1 : 0;
  const challenger = state.players[challengerIdx];
  const opp = state.players[oppIdx];

  return {
    ...state,
    phase: 'DARE',
    activeViewerIndex: state.mode === 'bot' ? 0 : challengerIdx,
    activeDare: {
      id: makeId('sp-dare'),
      issuedByPlayerId: challenger.id,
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
    },
    lastActionText: `${challenger.name} is picking a mismatch dare for ${opp.name}!`,
  };
}

export function localSmashPassShuffleDares(
  state: LocalSmashPassEngineState
): LocalSmashPassEngineState {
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

export function localSmashPassSelectDare(
  state: LocalSmashPassEngineState,
  params: { dareId?: string; customText?: string }
): LocalSmashPassEngineState {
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
    lastActionText: `Challenge sent to ${state.players[targetIdx].name}!`,
  };
}

export function localSmashPassSubmitDone(
  state: LocalSmashPassEngineState
): LocalSmashPassEngineState {
  if (!state.activeDare || state.activeDare.status !== 'AWAITING_EXECUTION') return state;

  if (state.mode === 'bot' && state.activeDare.targetPlayerId === state.players[0].id) {
    const p0 = {
      ...state.players[0],
      daresCompleted: state.players[0].daresCompleted + 1,
    };
    return localSmashPassNext({
      ...state,
      players: [p0, state.players[1]],
      activeDare: null,
    });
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

export function localSmashPassDeclineDare(
  state: LocalSmashPassEngineState,
  reason?: string
): LocalSmashPassEngineState {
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

  const next = localSmashPassNext({
    ...state,
    players,
    activeDare: null,
  });
  return {
    ...next,
    lastActionText: cleanReason
      ? `${target.name} skipped (+1 bonus pt to ${issuer.name}): "${cleanReason}"`
      : `${target.name} skipped (+1 bonus pt to ${issuer.name}).`,
  };
}

export function localSmashPassVerifyDare(
  state: LocalSmashPassEngineState,
  approved: boolean
): LocalSmashPassEngineState {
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
    return localSmashPassNext({
      ...state,
      players,
      activeDare: null,
    });
  }

  return {
    ...state,
    activeDare: {
      ...state.activeDare,
      status: 'AWAITING_EXECUTION',
      nudgeCount: state.activeDare.nudgeCount + 1,
    },
    activeViewerIndex: state.mode === 'bot' ? 0 : targetIdx,
    lastActionText: `Nudged ${state.players[targetIdx].name} — give it another try!`,
  };
}

export function localSmashPassAddChat(
  state: LocalSmashPassEngineState,
  senderId: string,
  text: string,
  kind: 'chat' | 'reaction' | 'voice',
  audioDataUrl?: string,
  audioDurationSec?: number,
  emoji?: string
): LocalSmashPassEngineState {
  const sender = state.players.find((p) => p.id === senderId) ?? state.players[0];
  const msg: ChatMessage = {
    id: makeId('sp-msg'),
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

export function toClientViewFromSmashPassLocal(
  state: LocalSmashPassEngineState
): ClientGameState {
  const viewer = state.players[state.activeViewerIndex];
  const partner = state.players[state.activeViewerIndex === 0 ? 1 : 0];
  const bothPicked = Boolean(state.picks[viewer.id] && state.picks[partner.id]);

  return {
    roomCode: state.mode === 'bot' ? 'SOLO' : 'LOCAL',
    gameType: 'smash_pass',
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
    roundNumber: state.cardNumber,
    rps: null,
    chess: null,
    smashPass: {
      cardNumber: state.cardNumber,
      card: state.card,
      phase: state.phase,
      yourPick: state.picks[viewer.id] ?? null,
      partnerHasPicked: Boolean(state.picks[partner.id]),
      partnerPick: bothPicked ? state.picks[partner.id] ?? null : null,
      outcome: state.outcome,
      matchesCount: state.matchesCount,
      activeDare: state.activeDare,
    },
    knowPartner: null,
  };
}
