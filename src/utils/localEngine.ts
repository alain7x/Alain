import { pickDareOptions } from '../shared/dares';
import {
  ACTIVE_COLORS,
  COLOR_LABELS,
  calculateHandPoints,
  createDeck,
  isCardPlayable,
  isDareCard,
  shuffleCards,
} from '../shared/rules';
import type {
  ActiveColor,
  ActiveDareState,
  Card,
  ChatMessage,
  ClientGameState,
  DarePrompt,
  GameMode,
  GamePhase,
  VibeLevel,
} from '../shared/types';

export interface LocalPlayer {
  id: string;
  name: string;
  hand: Card[];
  calledUno: boolean;
  score: number;
  daresCompleted: number;
}

export interface LocalGameEngineState {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  phase: GamePhase;
  vibe: VibeLevel;
  longDistanceMode: boolean;
  players: [LocalPlayer, LocalPlayer];
  activeViewerIndex: 0 | 1;
  drawPile: Card[];
  discardPile: Card[];
  activeColor: ActiveColor;
  currentTurnPlayerId: string;
  activeDare: ActiveDareState | null;
  winnerId: string | null;
  roundPointsAwarded: number;
  lastActionText: string;
  customDares: DarePrompt[];
  unoCatchablePlayerId: string | null;
  messages: ChatMessage[];
  roundNumber: number;
  needsPrivacyCurtain: boolean;
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function drawFromLocal(
  state: LocalGameEngineState,
  count: number
): { cards: Card[]; drawPile: Card[]; discardPile: Card[] } {
  let drawPile = [...state.drawPile];
  let discardPile = [...state.discardPile];
  const cards: Card[] = [];

  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      if (discardPile.length <= 1) {
        drawPile = createDeck();
      } else {
        const top = discardPile[discardPile.length - 1];
        const recycled = discardPile.slice(0, -1);
        discardPile = [top];
        drawPile = shuffleCards(recycled);
      }
    }
    const c = drawPile.pop();
    if (c) cards.push(c);
  }
  return { cards, drawPile, discardPile };
}

export function initLocalGame(params: {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  player1Name: string;
  player2Name: string;
  vibe: VibeLevel;
  longDistanceMode: boolean;
  customDares: DarePrompt[];
}): LocalGameEngineState {
  const deck = createDeck();
  const p1Hand = deck.splice(0, 7);
  const p2Hand = deck.splice(0, 7);

  let firstIdx = deck.findIndex(
    (c) => c.color !== 'wild' && !['skip', 'reverse', 'draw2', 'dare2'].includes(c.value)
  );
  if (firstIdx === -1) firstIdx = 0;
  const [firstCard] = deck.splice(firstIdx, 1);

  const p1: LocalPlayer = {
    id: 'local-p1',
    name: params.player1Name.trim() || 'Partner 1',
    hand: p1Hand,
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
    hand: p2Hand,
    calledUno: false,
    score: 0,
    daresCompleted: 0,
  };

  return {
    mode: params.mode,
    phase: 'PLAYING',
    vibe: params.vibe,
    longDistanceMode: params.longDistanceMode,
    players: [p1, p2],
    activeViewerIndex: 0,
    drawPile: deck,
    discardPile: [firstCard],
    activeColor: firstCard.color === 'wild' ? ACTIVE_COLORS[0] : firstCard.color,
    currentTurnPlayerId: p1.id,
    activeDare: null,
    winnerId: null,
    roundPointsAwarded: 0,
    lastActionText: `Round 1 dealt — ${p1.name} starts!`,
    customDares: params.customDares,
    unoCatchablePlayerId: null,
    messages: [],
    roundNumber: 1,
    needsPrivacyCurtain: false,
  };
}

export function dealNextLocalRound(state: LocalGameEngineState): LocalGameEngineState {
  const deck = createDeck();
  const p1Hand = deck.splice(0, 7);
  const p2Hand = deck.splice(0, 7);

  let firstIdx = deck.findIndex(
    (c) => c.color !== 'wild' && !['skip', 'reverse', 'draw2', 'dare2'].includes(c.value)
  );
  if (firstIdx === -1) firstIdx = 0;
  const [firstCard] = deck.splice(firstIdx, 1);

  const starterId = state.winnerId ?? state.players[0].id;
  const starterIdx: 0 | 1 = starterId === state.players[1].id ? 1 : 0;

  return {
    ...state,
    phase: 'PLAYING',
    players: [
      { ...state.players[0], hand: p1Hand, calledUno: false },
      { ...state.players[1], hand: p2Hand, calledUno: false },
    ],
    activeViewerIndex: state.mode === 'bot' ? 0 : starterIdx,
    drawPile: deck,
    discardPile: [firstCard],
    activeColor: firstCard.color === 'wild' ? ACTIVE_COLORS[0] : firstCard.color,
    currentTurnPlayerId: starterId,
    activeDare: null,
    winnerId: null,
    roundPointsAwarded: 0,
    unoCatchablePlayerId: null,
    roundNumber: state.roundNumber + 1,
    lastActionText: `Round ${state.roundNumber + 1} dealt — ${state.players[starterIdx].name} goes first.`,
    needsPrivacyCurtain: state.mode === 'pass_and_play' && starterIdx === 1,
  };
}

export function localPlayCard(
  state: LocalGameEngineState,
  playerId: string,
  cardId: string,
  chosenColor?: ActiveColor
): LocalGameEngineState {
  if (state.phase !== 'PLAYING' || state.activeDare) return state;
  if (state.currentTurnPlayerId !== playerId) return state;

  const pIdx = state.players[0].id === playerId ? 0 : 1;
  const oIdx = pIdx === 0 ? 1 : 0;
  const player = { ...state.players[pIdx], hand: [...state.players[pIdx].hand] };
  const opponent = { ...state.players[oIdx], hand: [...state.players[oIdx].hand] };

  const cardIdx = player.hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) return state;
  const card = player.hand[cardIdx];
  const top = state.discardPile[state.discardPile.length - 1] ?? null;

  if (!isCardPlayable(card, top, state.activeColor)) return state;

  player.hand.splice(cardIdx, 1);
  let discardPile = [...state.discardPile, card];
  let drawPile = [...state.drawPile];
  const nextColor: ActiveColor =
    card.color === 'wild' ? (chosenColor ?? 'crimson') : card.color;

  let unoCatchablePlayerId = state.unoCatchablePlayerId;
  if (player.hand.length === 1) {
    unoCatchablePlayerId = player.calledUno ? null : player.id;
  } else {
    player.calledUno = false;
    if (unoCatchablePlayerId === player.id) unoCatchablePlayerId = null;
  }

  // Victory check
  if (player.hand.length === 0) {
    const pts = calculateHandPoints(opponent.hand);
    player.score += pts;
    const players: [LocalPlayer, LocalPlayer] =
      pIdx === 0 ? [player, opponent] : [opponent, player];
    return {
      ...state,
      phase: 'ROUND_OVER',
      players,
      discardPile,
      activeColor: nextColor,
      winnerId: player.id,
      roundPointsAwarded: pts,
      activeDare: null,
      unoCatchablePlayerId: null,
      lastActionText: `${player.name} won Round ${state.roundNumber} (+${pts} pts)!`,
      needsPrivacyCurtain: false,
    };
  }

  let currentTurnPlayerId = opponent.id;
  let activeDare: ActiveDareState | null = null;
  let lastActionText = `${player.name} played ${card.value === 'wild' ? 'Wild' : card.value}.`;
  let activeViewerIndex: 0 | 1 = state.mode === 'bot' ? 0 : (oIdx as 0 | 1);
  let needsPrivacyCurtain = state.mode === 'pass_and_play';

  if (card.value === 'skip' || card.value === 'reverse') {
    currentTurnPlayerId = player.id;
    activeViewerIndex = state.mode === 'bot' ? 0 : (pIdx as 0 | 1);
    needsPrivacyCurtain = false;
    lastActionText = `${player.name} played ${card.value === 'skip' ? 'Skip' : 'Reverse'} — plays again!`;
  } else if (card.value === 'draw2') {
    const drawn = drawFromLocal({ ...state, drawPile, discardPile }, 2);
    opponent.hand.push(...drawn.cards);
    opponent.calledUno = false;
    if (unoCatchablePlayerId === opponent.id) unoCatchablePlayerId = null;
    drawPile = drawn.drawPile;
    discardPile = drawn.discardPile;
    currentTurnPlayerId = player.id;
    activeViewerIndex = state.mode === 'bot' ? 0 : (pIdx as 0 | 1);
    needsPrivacyCurtain = false;
    lastActionText = `${player.name} played +2! ${opponent.name} drew 2 cards.`;
  } else if (isDareCard(card.value)) {
    const penaltyCount = card.value === 'wild_draw4_dare' ? 4 : 2;
    const options = pickDareOptions(
      state.vibe,
      state.longDistanceMode,
      state.customDares,
      3
    );
    activeDare = {
      id: makeId('dare'),
      issuedByPlayerId: player.id,
      targetPlayerId: opponent.id,
      cardValue: card.value,
      penaltyCount,
      status: 'CHOOSING_DARE',
      selectedDare: null,
      dareOptions: options,
      nudgeCount: 0,
      createdAt: Date.now(),
    };
    currentTurnPlayerId = player.id;
    activeViewerIndex = state.mode === 'bot' ? 0 : (pIdx as 0 | 1);
    needsPrivacyCurtain = false;
    lastActionText = `${player.name} played a Dare card (${COLOR_LABELS[nextColor]})!`;
  }

  const players: [LocalPlayer, LocalPlayer] =
    pIdx === 0 ? [player, opponent] : [opponent, player];

  return {
    ...state,
    players,
    drawPile,
    discardPile,
    activeColor: nextColor,
    currentTurnPlayerId,
    activeDare,
    unoCatchablePlayerId,
    lastActionText,
    activeViewerIndex,
    needsPrivacyCurtain,
  };
}

export function localDrawCard(
  state: LocalGameEngineState,
  playerId: string
): LocalGameEngineState {
  if (state.phase !== 'PLAYING' || state.activeDare) return state;
  if (state.currentTurnPlayerId !== playerId) return state;

  const pIdx = state.players[0].id === playerId ? 0 : 1;
  const oIdx = pIdx === 0 ? 1 : 0;
  const player = { ...state.players[pIdx], hand: [...state.players[pIdx].hand] };
  const opponent = state.players[oIdx];

  const drawn = drawFromLocal(state, 1);
  player.hand.push(...drawn.cards);
  player.calledUno = false;

  const players: [LocalPlayer, LocalPlayer] =
    pIdx === 0 ? [player, opponent] : [opponent, player];

  return {
    ...state,
    players,
    drawPile: drawn.drawPile,
    discardPile: drawn.discardPile,
    currentTurnPlayerId: opponent.id,
    unoCatchablePlayerId:
      state.unoCatchablePlayerId === player.id ? null : state.unoCatchablePlayerId,
    lastActionText: `${player.name} drew 1 card. ${opponent.name}’s turn.`,
    activeViewerIndex: state.mode === 'bot' ? 0 : (oIdx as 0 | 1),
    needsPrivacyCurtain: state.mode === 'pass_and_play',
  };
}

export function localSelectDare(
  state: LocalGameEngineState,
  params: { dareId?: string; customText?: string }
): LocalGameEngineState {
  if (!state.activeDare || state.activeDare.status !== 'CHOOSING_DARE') return state;
  let selected: DarePrompt | undefined;
  if (params.customText && params.customText.trim()) {
    selected = {
      id: makeId('custom'),
      text: params.customText.trim().slice(0, 180),
      vibe: state.vibe === 'mixed' ? 'flirty' : state.vibe,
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
    needsPrivacyCurtain: state.mode === 'pass_and_play',
    lastActionText: `Dare issued to ${state.players[targetIdx].name}!`,
  };
}

export function localShuffleDares(state: LocalGameEngineState): LocalGameEngineState {
  if (!state.activeDare || state.activeDare.status !== 'CHOOSING_DARE') return state;
  const prevIds = state.activeDare.dareOptions.map((d) => d.id);
  return {
    ...state,
    activeDare: {
      ...state.activeDare,
      dareOptions: pickDareOptions(
        state.vibe,
        state.longDistanceMode,
        state.customDares,
        3,
        prevIds
      ),
    },
  };
}

export function localSubmitDareDone(state: LocalGameEngineState): LocalGameEngineState {
  if (!state.activeDare || state.activeDare.status !== 'AWAITING_EXECUTION') return state;
  const issuerIdx: 0 | 1 =
    state.activeDare.issuedByPlayerId === state.players[1].id ? 1 : 0;

  // In bot mode, if player completed the dare, bot auto-approves immediately!
  if (state.mode === 'bot' && state.activeDare.targetPlayerId === state.players[0].id) {
    const p0 = { ...state.players[0], daresCompleted: state.players[0].daresCompleted + 1 };
    return {
      ...state,
      players: [p0, state.players[1]],
      activeDare: null,
      currentTurnPlayerId: p0.id,
      activeViewerIndex: 0,
      needsPrivacyCurtain: false,
      lastActionText: `${p0.name} completed the dare! ${p0.name}’s turn.`,
    };
  }

  return {
    ...state,
    activeDare: {
      ...state.activeDare,
      status: 'AWAITING_VERIFICATION',
    },
    activeViewerIndex: state.mode === 'bot' ? 0 : issuerIdx,
    needsPrivacyCurtain: state.mode === 'pass_and_play',
    lastActionText: `Awaiting dare confirmation...`,
  };
}

export function localDeclineDare(
  state: LocalGameEngineState,
  reason?: string
): LocalGameEngineState {
  if (!state.activeDare || state.activeDare.status !== 'AWAITING_EXECUTION') return state;
  const targetIdx = state.activeDare.targetPlayerId === state.players[1].id ? 1 : 0;
  const issuerIdx = targetIdx === 0 ? 1 : 0;
  const target = {
    ...state.players[targetIdx],
    hand: [...state.players[targetIdx].hand],
  };
  const issuer = state.players[issuerIdx];

  const drawn = drawFromLocal(state, state.activeDare.penaltyCount);
  target.hand.push(...drawn.cards);
  target.calledUno = false;

  const players: [LocalPlayer, LocalPlayer] =
    targetIdx === 0 ? [target, issuer] : [issuer, target];

  const cleanReason = reason?.trim().slice(0, 120);

  return {
    ...state,
    players,
    drawPile: drawn.drawPile,
    discardPile: drawn.discardPile,
    activeDare: null,
    currentTurnPlayerId: issuer.id,
    unoCatchablePlayerId:
      state.unoCatchablePlayerId === target.id ? null : state.unoCatchablePlayerId,
    activeViewerIndex: state.mode === 'bot' ? 0 : (issuerIdx as 0 | 1),
    needsPrivacyCurtain: state.mode === 'pass_and_play',
    lastActionText: cleanReason
      ? `${target.name} skipped (+${state.activeDare.penaltyCount} cards): "${cleanReason}" — ${issuer.name} plays again!`
      : `${target.name} declined the dare (+${state.activeDare.penaltyCount} cards). ${issuer.name} plays again!`,
  };
}

export function localVerifyDare(
  state: LocalGameEngineState,
  approved: boolean
): LocalGameEngineState {
  if (!state.activeDare || state.activeDare.status !== 'AWAITING_VERIFICATION') return state;
  const targetIdx = state.activeDare.targetPlayerId === state.players[1].id ? 1 : 0;
  const issuerIdx = targetIdx === 0 ? 1 : 0;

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
      activeDare: null,
      currentTurnPlayerId: target.id,
      activeViewerIndex: state.mode === 'bot' ? 0 : (targetIdx as 0 | 1),
      needsPrivacyCurtain: state.mode === 'pass_and_play',
      lastActionText: `${target.name} completed the dare! ${target.name}’s turn.`,
    };
  }

  return {
    ...state,
    activeDare: {
      ...state.activeDare,
      status: 'AWAITING_EXECUTION',
      nudgeCount: state.activeDare.nudgeCount + 1,
    },
    activeViewerIndex: state.mode === 'bot' ? 0 : (targetIdx as 0 | 1),
    needsPrivacyCurtain: state.mode === 'pass_and_play',
    lastActionText: `Nudged ${state.players[targetIdx].name} to finish the dare!`,
  };
}

export function localCallUno(
  state: LocalGameEngineState,
  playerId: string
): LocalGameEngineState {
  const idx = state.players[0].id === playerId ? 0 : 1;
  const player = state.players[idx];
  if (player.hand.length > 2) return state;

  const updated = { ...player, calledUno: true };
  const players: [LocalPlayer, LocalPlayer] =
    idx === 0 ? [updated, state.players[1]] : [state.players[0], updated];

  return {
    ...state,
    players,
    unoCatchablePlayerId:
      state.unoCatchablePlayerId === player.id ? null : state.unoCatchablePlayerId,
    lastActionText: `${player.name} called UNO!`,
  };
}

export function localCatchUno(
  state: LocalGameEngineState,
  catcherId: string
): LocalGameEngineState {
  const oppIdx = state.players[0].id === catcherId ? 1 : 0;
  const catcherIdx = oppIdx === 0 ? 1 : 0;
  const opp = { ...state.players[oppIdx], hand: [...state.players[oppIdx].hand] };
  if (state.unoCatchablePlayerId !== opp.id || opp.hand.length !== 1) return state;

  const drawn = drawFromLocal(state, 2);
  opp.hand.push(...drawn.cards);
  opp.calledUno = false;

  const players: [LocalPlayer, LocalPlayer] =
    oppIdx === 0 ? [opp, state.players[catcherIdx]] : [state.players[catcherIdx], opp];

  return {
    ...state,
    players,
    drawPile: drawn.drawPile,
    discardPile: drawn.discardPile,
    unoCatchablePlayerId: null,
    lastActionText: `${state.players[catcherIdx].name} caught ${opp.name} without UNO! +2 cards.`,
  };
}

export function localAddChat(
  state: LocalGameEngineState,
  senderId: string,
  text: string,
  kind: 'chat' | 'reaction' | 'voice',
  audioDataUrl?: string,
  audioDurationSec?: number,
  emoji?: string
): LocalGameEngineState {
  const sender = state.players.find((p) => p.id === senderId) ?? state.players[0];
  const msg: ChatMessage = {
    id: makeId('msg'),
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
  const messages = [...state.messages, msg].slice(-60);
  return { ...state, messages };
}

export function pickBotColor(hand: Card[]): ActiveColor {
  const counts: Record<ActiveColor, number> = {
    crimson: 0,
    amber: 0,
    emerald: 0,
    cobalt: 0,
  };
  for (const c of hand) {
    if (c.color !== 'wild') counts[c.color]++;
  }
  return (Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] as ActiveColor) || 'crimson';
}

export function toClientViewFromLocal(state: LocalGameEngineState): ClientGameState {
  const viewer = state.players[state.activeViewerIndex];
  const partner = state.players[state.activeViewerIndex === 0 ? 1 : 0];
  const topDiscard =
    state.discardPile.length > 0
      ? state.discardPile[state.discardPile.length - 1]
      : null;

  return {
    roomCode: state.mode === 'bot' ? 'SOLO' : 'LOCAL',
    gameType: 'uno',
    rpsEdition: 'cute_romantic',
    mode: state.mode,
    phase: state.phase,
    vibe: state.vibe,
    longDistanceMode: state.longDistanceMode,
    hostId: state.players[0].id,
    you: {
      id: viewer.id,
      name: viewer.name,
      hand: viewer.hand,
      calledUno: viewer.calledUno,
      score: viewer.score,
      daresCompleted: viewer.daresCompleted,
    },
    partner: {
      id: partner.id,
      name: partner.name,
      cardCount: partner.hand.length,
      connected: true,
      calledUno: partner.calledUno,
      score: partner.score,
      daresCompleted: partner.daresCompleted,
    },
    currentTurnPlayerId: state.currentTurnPlayerId,
    topDiscard,
    discardHistory: state.discardPile.slice(-3),
    activeColor: state.activeColor,
    drawPileCount: state.drawPile.length,
    activeDare: state.activeDare,
    winnerId: state.winnerId,
    roundPointsAwarded: state.roundPointsAwarded,
    lastActionText: state.lastActionText,
    customDares: state.customDares,
    unoCatchablePlayerId: state.unoCatchablePlayerId,
    messages: state.messages,
    roundNumber: state.roundNumber,
    rps: null,
    chess: null,
    smashPass: null,
    knowPartner: null,
  };
}
