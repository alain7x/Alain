import crypto from 'crypto';
import {
  applyChessMove,
  CHESS_PIECE_NAMES,
  createInitialChessBoardState,
  type ChessBoardState,
} from '../shared/chessEngine';
import {
  pickRandomKnowQuestion,
  pickRandomSmashPassCard,
} from '../shared/couplePrompts';
import { pickDareOptions } from '../shared/dares';
import { pickRpsDareOptions, resolveRpsWinner } from '../shared/rpsDares';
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
  GamePhase,
  GameType,
  KnowPartnerPhase,
  KnowPartnerQuestion,
  RpsChoice,
  RpsEdition,
  RpsPhase,
  SmashPassCard,
  SmashPassPhase,
  SmashPassPick,
  VibeLevel,
} from '../shared/types';

export interface ServerPlayer {
  id: string;
  token: string;
  name: string;
  hand: Card[];
  connected: boolean;
  calledUno: boolean;
  score: number;
  daresCompleted: number;
}

export interface ServerRpsState {
  throwNumber: number;
  rpsPhase: RpsPhase;
  picks: Record<string, RpsChoice>;
  throwWinnerId: string | null;
  activeDare: ActiveDareState | null;
}

export interface ServerChessState {
  boardState: ChessBoardState;
  whitePlayerId: string;
  blackPlayerId: string;
  activeDare: ActiveDareState | null;
}

export interface ServerSmashPassState {
  cardNumber: number;
  card: SmashPassCard;
  seenIds: string[];
  phase: SmashPassPhase;
  picks: Record<string, SmashPassPick>;
  outcome: 'both_smash' | 'both_pass' | 'mismatch' | null;
  matchesCount: number;
  activeDare: ActiveDareState | null;
}

export interface ServerKnowPartnerState {
  questionNumber: number;
  question: KnowPartnerQuestion;
  seenIds: string[];
  phase: KnowPartnerPhase;
  spotlightPlayerId: string;
  guesserPlayerId: string;
  truthAnswer: string | null;
  guessAnswer: string | null;
  isMatch: boolean | null;
  matchedCount: number;
  answeredCount: number;
  activeDare: ActiveDareState | null;
}

export interface ServerRoom {
  roomCode: string;
  gameType: GameType;
  rpsEdition: RpsEdition;
  phase: GamePhase;
  vibe: VibeLevel;
  longDistanceMode: boolean;
  hostId: string;
  players: ServerPlayer[];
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
  updatedAt: number;
  rpsInternal: ServerRpsState | null;
  chessInternal: ServerChessState | null;
  smashPassInternal: ServerSmashPassState | null;
  knowPartnerInternal: ServerKnowPartnerState | null;
}

const rooms = new Map<string, ServerRoom>();

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function addSystemMessage(room: ServerRoom, text: string) {
  room.messages.push({
    id: crypto.randomUUID(),
    senderId: 'system',
    senderName: 'Table',
    text,
    kind: 'system',
    timestamp: Date.now(),
  });
  if (room.messages.length > 60) {
    room.messages = room.messages.slice(-60);
  }
}

function drawFromPile(room: ServerRoom, count: number): Card[] {
  const drawn: Card[] = [];
  for (let i = 0; i < count; i++) {
    if (room.drawPile.length === 0) {
      if (room.discardPile.length <= 1) {
        // Emergency fresh deck if somehow all cards are in hands
        room.drawPile = createDeck();
      } else {
        const top = room.discardPile[room.discardPile.length - 1];
        const recycled = room.discardPile.slice(0, -1);
        room.discardPile = [top];
        room.drawPile = shuffleCards(recycled);
      }
    }
    const card = room.drawPile.pop();
    if (card) drawn.push(card);
  }
  return drawn;
}

function getOpponent(room: ServerRoom, playerId: string): ServerPlayer | null {
  return room.players.find((p) => p.id !== playerId) ?? null;
}

function dealRound(room: ServerRoom, startingPlayerId?: string) {
  const deck = createDeck();
  for (const p of room.players) {
    p.hand = deck.splice(0, 7);
    p.calledUno = false;
  }

  // Pick a clean number card for initial top discard
  let firstIdx = deck.findIndex(
    (c) => c.color !== 'wild' && !['skip', 'reverse', 'draw2', 'dare2'].includes(c.value)
  );
  if (firstIdx === -1) firstIdx = 0;
  const [firstCard] = deck.splice(firstIdx, 1);

  room.drawPile = deck;
  room.discardPile = [firstCard];
  room.activeColor =
    firstCard.color === 'wild' ? ACTIVE_COLORS[0] : firstCard.color;
  room.phase = 'PLAYING';
  room.activeDare = null;
  room.winnerId = null;
  room.roundPointsAwarded = 0;
  room.unoCatchablePlayerId = null;
  room.currentTurnPlayerId = startingPlayerId ?? room.players[0].id;

  const starter = room.players.find((p) => p.id === room.currentTurnPlayerId);
  room.lastActionText = `Round ${room.roundNumber} dealt — ${starter?.name ?? 'Host'} goes first.`;
  addSystemMessage(room, room.lastActionText);
  room.updatedAt = Date.now();
}

export function createOnlineRoom(params: {
  playerName: string;
  playerToken: string;
  gameType?: GameType;
  rpsEdition?: RpsEdition;
  vibe: VibeLevel;
  longDistanceMode: boolean;
  customDares: DarePrompt[];
}): { room: ServerRoom; playerId: string } {
  const roomCode = generateRoomCode();
  const hostId = crypto.randomUUID();
  const cleanName = params.playerName.trim().slice(0, 24) || 'Partner 1';

  const host: ServerPlayer = {
    id: hostId,
    token: params.playerToken,
    name: cleanName,
    hand: [],
    connected: true,
    calledUno: false,
    score: 0,
    daresCompleted: 0,
  };

  const room: ServerRoom = {
    roomCode,
    gameType: params.gameType ?? 'uno',
    rpsEdition: params.rpsEdition ?? 'cute_romantic',
    phase: 'LOBBY',
    vibe: params.vibe,
    longDistanceMode: params.longDistanceMode,
    hostId,
    players: [host],
    drawPile: [],
    discardPile: [],
    activeColor: 'crimson',
    currentTurnPlayerId: hostId,
    activeDare: null,
    winnerId: null,
    roundPointsAwarded: 0,
    lastActionText: `${cleanName} opened the table.`,
    customDares: params.customDares.slice(0, 30),
    unoCatchablePlayerId: null,
    messages: [],
    roundNumber: 1,
    updatedAt: Date.now(),
    rpsInternal: null,
    chessInternal: null,
    smashPassInternal: null,
    knowPartnerInternal: null,
  };

  addSystemMessage(room, `${cleanName} created room ${roomCode}.`);
  rooms.set(roomCode, room);
  return { room, playerId: hostId };
}

export function joinOrReconnectRoom(params: {
  roomCode: string;
  playerName: string;
  playerToken: string;
}): { room: ServerRoom; playerId: string } | { error: string } {
  const code = params.roomCode.trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    return { error: `No table found for room code "${code}".` };
  }

  const cleanName = params.playerName.trim().slice(0, 24) || 'Partner 2';

  // Check reconnect by token
  const existing = room.players.find((p) => p.token === params.playerToken);
  if (existing) {
    existing.connected = true;
    if (params.playerName.trim()) {
      existing.name = cleanName;
    }
    room.updatedAt = Date.now();
    return { room, playerId: existing.id };
  }

  if (room.players.length >= 2) {
    return { error: 'This couple’s table already has 2 players seated.' };
  }

  const guestId = crypto.randomUUID();
  const guest: ServerPlayer = {
    id: guestId,
    token: params.playerToken,
    name: cleanName,
    hand: [],
    connected: true,
    calledUno: false,
    score: 0,
    daresCompleted: 0,
  };

  room.players.push(guest);
  room.lastActionText = `${cleanName} joined the table.`;
  addSystemMessage(room, `${cleanName} took a seat at the table.`);
  room.updatedAt = Date.now();
  return { room, playerId: guestId };
}

export function getRoom(roomCode: string): ServerRoom | undefined {
  return rooms.get(roomCode);
}

export function markPlayerDisconnected(roomCode: string, playerId: string): ServerRoom | null {
  const room = rooms.get(roomCode);
  if (!room) return null;
  const player = room.players.find((p) => p.id === playerId);
  if (player) {
    player.connected = false;
    room.updatedAt = Date.now();
  }
  return room;
}

export function updateRoomSettings(
  room: ServerRoom,
  playerId: string,
  settings: {
    gameType?: GameType;
    rpsEdition?: RpsEdition;
    vibe: VibeLevel;
    longDistanceMode: boolean;
    customDares: DarePrompt[];
  }
): { error?: string } {
  if (room.hostId !== playerId) {
    return { error: 'Only the table host can change dare settings.' };
  }
  if (settings.gameType) room.gameType = settings.gameType;
  if (settings.rpsEdition) room.rpsEdition = settings.rpsEdition;
  room.vibe = settings.vibe;
  room.longDistanceMode = settings.longDistanceMode;
  room.customDares = settings.customDares.slice(0, 30);
  room.updatedAt = Date.now();
  return {};
}

export function startGame(room: ServerRoom, playerId: string): { error?: string } {
  if (room.hostId !== playerId) {
    return { error: 'Only the host can start the game.' };
  }
  if (room.players.length < 2) {
    return { error: 'Wait for your partner to join the table first.' };
  }
  room.roundNumber = 1;
  room.rpsInternal = null;
  room.chessInternal = null;
  room.smashPassInternal = null;
  room.knowPartnerInternal = null;
  room.activeDare = null;

  if (room.gameType === 'rps') {
    room.phase = 'PLAYING';
    room.rpsInternal = {
      throwNumber: 1,
      rpsPhase: 'PICKING',
      picks: {},
      throwWinnerId: null,
      activeDare: null,
    };
    room.lastActionText = 'Stone Paper Scissor Dare started — lock in your first throw!';
    addSystemMessage(room, room.lastActionText);
    room.updatedAt = Date.now();
    return {};
  }

  if (room.gameType === 'chess') {
    const p1 = room.players[0];
    const p2 = room.players[1];
    room.phase = 'PLAYING';
    room.chessInternal = {
      boardState: createInitialChessBoardState(),
      whitePlayerId: p1.id,
      blackPlayerId: p2.id,
      activeDare: null,
    };
    room.lastActionText = `Love Chess started — ${p1.name} (White) moves first! Every lost piece sparks a dare.`;
    addSystemMessage(room, room.lastActionText);
    room.updatedAt = Date.now();
    return {};
  }

  if (room.gameType === 'smash_pass') {
    const card = pickRandomSmashPassCard([]);
    room.phase = 'PLAYING';
    room.smashPassInternal = {
      cardNumber: 1,
      card,
      seenIds: [card.id],
      phase: 'PICKING',
      picks: {},
      outcome: null,
      matchesCount: 0,
      activeDare: null,
    };
    room.lastActionText = 'Smash or Pass started — secretly choose Smash or Pass!';
    addSystemMessage(room, room.lastActionText);
    room.updatedAt = Date.now();
    return {};
  }

  if (room.gameType === 'know_partner') {
    const q = pickRandomKnowQuestion([]);
    const p1 = room.players[0];
    const p2 = room.players[1];
    room.phase = 'PLAYING';
    room.knowPartnerInternal = {
      questionNumber: 1,
      question: q,
      seenIds: [q.id],
      phase: 'SETTING_ANSWER',
      spotlightPlayerId: p1.id,
      guesserPlayerId: p2.id,
      truthAnswer: null,
      guessAnswer: null,
      isMatch: null,
      matchedCount: 0,
      answeredCount: 0,
      activeDare: null,
    };
    room.lastActionText = `How Much Do You Know Your Partner? — ${p1.name} sets Question #1!`;
    addSystemMessage(room, room.lastActionText);
    room.updatedAt = Date.now();
    return {};
  }

  dealRound(room, room.hostId);
  return {};
}

export function startNextRound(room: ServerRoom, playerId: string): { error?: string } {
  if (room.phase !== 'ROUND_OVER') {
    return { error: 'The current round is not finished yet.' };
  }
  if (room.players.length < 2) {
    return { error: 'Both partners are needed to deal the next round.' };
  }
  room.roundNumber += 1;
  const nextStarter =
    room.winnerId && room.players.some((p) => p.id === room.winnerId)
      ? room.winnerId
      : playerId;
  dealRound(room, nextStarter);
  return {};
}

export function playCard(
  room: ServerRoom,
  playerId: string,
  cardId: string,
  chosenColor?: ActiveColor
): { error?: string } {
  if (room.phase !== 'PLAYING') {
    return { error: 'Game is not currently active.' };
  }
  if (room.activeDare) {
    return { error: 'Resolve the active dare before playing another card.' };
  }
  if (room.currentTurnPlayerId !== playerId) {
    return { error: 'It is not your turn.' };
  }

  const player = room.players.find((p) => p.id === playerId);
  const opponent = getOpponent(room, playerId);
  if (!player || !opponent) {
    return { error: 'Players are not ready.' };
  }

  const cardIdx = player.hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) {
    return { error: 'Card not found in your hand.' };
  }

  const card = player.hand[cardIdx];
  const topDiscard = room.discardPile[room.discardPile.length - 1] ?? null;

  if (!isCardPlayable(card, topDiscard, room.activeColor)) {
    return { error: 'That card does not match the active color or symbol.' };
  }

  if (card.color === 'wild' && !chosenColor) {
    return { error: 'Please pick a color for your wild card.' };
  }

  // Remove card and push to discard
  player.hand.splice(cardIdx, 1);
  room.discardPile.push(card);

  const nextColor: ActiveColor =
    card.color === 'wild' ? (chosenColor ?? 'crimson') : card.color;
  room.activeColor = nextColor;

  // Check UNO status
  if (player.hand.length === 1) {
    if (!player.calledUno) {
      room.unoCatchablePlayerId = player.id;
    } else {
      room.unoCatchablePlayerId = null;
    }
  } else {
    player.calledUno = false;
    if (room.unoCatchablePlayerId === player.id) {
      room.unoCatchablePlayerId = null;
    }
  }

  // Check Victory!
  if (player.hand.length === 0) {
    const pts = calculateHandPoints(opponent.hand);
    player.score += pts;
    room.winnerId = player.id;
    room.roundPointsAwarded = pts;
    room.phase = 'ROUND_OVER';
    room.activeDare = null;
    room.unoCatchablePlayerId = null;
    room.lastActionText = `${player.name} emptied their hand and won Round ${room.roundNumber} (+${pts} pts)!`;
    addSystemMessage(room, room.lastActionText);
    room.updatedAt = Date.now();
    return {};
  }

  // Handle card effects in 2-player UNO Dare
  if (card.value === 'skip' || card.value === 'reverse') {
    room.currentTurnPlayerId = player.id;
    room.lastActionText = `${player.name} played ${card.value === 'skip' ? 'Skip' : 'Reverse'} — ${player.name} plays again!`;
  } else if (card.value === 'draw2') {
    const drawn = drawFromPile(room, 2);
    opponent.hand.push(...drawn);
    opponent.calledUno = false;
    if (room.unoCatchablePlayerId === opponent.id) {
      room.unoCatchablePlayerId = null;
    }
    room.currentTurnPlayerId = player.id;
    room.lastActionText = `${player.name} played +2! ${opponent.name} drew 2 cards and loses a turn.`;
  } else if (isDareCard(card.value)) {
    const penaltyCount = card.value === 'wild_draw4_dare' ? 4 : 2;
    const options = pickDareOptions(
      room.vibe,
      room.longDistanceMode,
      room.customDares,
      3
    );
    room.activeDare = {
      id: crypto.randomUUID(),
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
    const colorText = card.color === 'wild' ? ` (${COLOR_LABELS[nextColor]})` : '';
    room.lastActionText = `${player.name} played a Dare card${colorText}! Choosing a dare for ${opponent.name}...`;
  } else {
    room.currentTurnPlayerId = opponent.id;
    const colorText = card.color === 'wild' ? ` (${COLOR_LABELS[nextColor]})` : '';
    room.lastActionText = `${player.name} played ${card.value === 'wild' ? 'Wild' : card.value}${colorText}.`;
  }

  room.updatedAt = Date.now();
  return {};
}

export function drawCardAction(room: ServerRoom, playerId: string): { error?: string } {
  if (room.phase !== 'PLAYING') return { error: 'Game is not active.' };
  if (room.activeDare) return { error: 'Finish the active dare first.' };
  if (room.currentTurnPlayerId !== playerId) return { error: 'It is not your turn.' };

  const player = room.players.find((p) => p.id === playerId);
  const opponent = getOpponent(room, playerId);
  if (!player || !opponent) return { error: 'Players are not ready.' };

  const drawn = drawFromPile(room, 1);
  player.hand.push(...drawn);
  player.calledUno = false;
  if (room.unoCatchablePlayerId === player.id) {
    room.unoCatchablePlayerId = null;
  }

  room.currentTurnPlayerId = opponent.id;
  room.lastActionText = `${player.name} drew 1 card. ${opponent.name}’s turn.`;
  room.updatedAt = Date.now();
  return {};
}

export function callUnoAction(room: ServerRoom, playerId: string): { error?: string } {
  if (room.phase !== 'PLAYING') return { error: 'Game is not active.' };
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { error: 'Player not found.' };

  if (player.hand.length > 2) {
    return { error: 'You can only call UNO when you have 1 or 2 cards.' };
  }

  player.calledUno = true;
  if (room.unoCatchablePlayerId === player.id) {
    room.unoCatchablePlayerId = null;
  }
  room.lastActionText = `${player.name} called UNO!`;
  addSystemMessage(room, `${player.name} called UNO!`);
  room.updatedAt = Date.now();
  return {};
}

export function catchUnoAction(room: ServerRoom, playerId: string): { error?: string } {
  if (room.phase !== 'PLAYING') return { error: 'Game is not active.' };
  const opponent = getOpponent(room, playerId);
  const catcher = room.players.find((p) => p.id === playerId);
  if (!opponent || !catcher) return { error: 'Players not ready.' };

  if (room.unoCatchablePlayerId !== opponent.id || opponent.hand.length !== 1) {
    return { error: 'Your partner already called UNO or has more than 1 card.' };
  }

  const drawn = drawFromPile(room, 2);
  opponent.hand.push(...drawn);
  opponent.calledUno = false;
  room.unoCatchablePlayerId = null;
  room.lastActionText = `${catcher.name} caught ${opponent.name} without UNO! +2 penalty cards.`;
  addSystemMessage(room, room.lastActionText);
  room.updatedAt = Date.now();
  return {};
}

function getCurrentDare(room: ServerRoom): ActiveDareState | null {
  if (room.gameType === 'rps') return room.rpsInternal?.activeDare ?? null;
  if (room.gameType === 'chess') return room.chessInternal?.activeDare ?? null;
  if (room.gameType === 'smash_pass') return room.smashPassInternal?.activeDare ?? null;
  if (room.gameType === 'know_partner') return room.knowPartnerInternal?.activeDare ?? null;
  return room.activeDare;
}

export function chessMoveAction(
  room: ServerRoom,
  playerId: string,
  from: string,
  to: string
): { error?: string } {
  if (room.gameType !== 'chess' || !room.chessInternal) {
    return { error: 'This room is not playing Love Chess.' };
  }
  const chess = room.chessInternal;
  if (chess.activeDare) {
    return { error: 'Resolve the piece-lost dare before making the next move!' };
  }
  if (chess.boardState.winnerColor) {
    return { error: 'This match has ended — start a New Match!' };
  }

  const activePlayerId =
    chess.boardState.turn === 'w' ? chess.whitePlayerId : chess.blackPlayerId;
  if (activePlayerId !== playerId) {
    return { error: 'Wait for your partner’s move.' };
  }

  const res = applyChessMove(chess.boardState, from, to);
  if ('error' in res) return { error: res.error };

  chess.boardState = res.nextState;
  const mover = room.players.find((p) => p.id === playerId);
  const opponent = getOpponent(room, playerId);

  if (res.nextState.winnerColor === 'w' || res.nextState.winnerColor === 'b') {
    if (mover) mover.score += 1;
    room.lastActionText = `Checkmate! ${mover?.name ?? 'Partner'} won the Love Chess match!`;
    addSystemMessage(room, room.lastActionText);
  } else if (res.nextState.winnerColor === 'draw') {
    room.lastActionText = 'Stalemate! A gentle draw between both partners.';
    addSystemMessage(room, room.lastActionText);
  } else if (res.capturedPiece && mover && opponent) {
    const pieceName = CHESS_PIECE_NAMES[res.capturedPiece];
    chess.activeDare = {
      id: crypto.randomUUID(),
      issuedByPlayerId: mover.id,
      targetPlayerId: opponent.id,
      cardValue: 'dare2',
      penaltyCount: 1,
      status: 'CHOOSING_DARE',
      selectedDare: null,
      dareOptions: pickRpsDareOptions(
        room.rpsEdition,
        room.longDistanceMode,
        room.customDares,
        3
      ),
      nudgeCount: 0,
      createdAt: Date.now(),
    };
    room.lastActionText = `${mover.name} captured ${opponent.name}’s ${pieceName}! Picking an 18+ Truth or Dare...`;
    addSystemMessage(
      room,
      `${mover.name} captured ${opponent.name}’s ${pieceName} — dare triggered!`
    );
  } else if (res.nextState.inCheckColor && opponent) {
    room.lastActionText = `Check! ${opponent.name}’s King is under threat.`;
  } else {
    room.lastActionText = `${mover?.name ?? 'Partner'} moved ${from.toUpperCase()} → ${to.toUpperCase()}.`;
  }

  room.updatedAt = Date.now();
  return {};
}

export function chessNewGameAction(room: ServerRoom): { error?: string } {
  if (room.gameType !== 'chess' || !room.chessInternal) {
    return { error: 'Not in Love Chess mode.' };
  }
  const prevWhite = room.chessInternal.whitePlayerId;
  const prevBlack = room.chessInternal.blackPlayerId;
  room.roundNumber += 1;
  room.chessInternal = {
    boardState: createInitialChessBoardState(),
    whitePlayerId: prevBlack,
    blackPlayerId: prevWhite,
    activeDare: null,
  };
  const nextWhite = room.players.find((p) => p.id === prevBlack);
  room.lastActionText = `New Love Chess match — ${nextWhite?.name ?? 'Partner'} plays White first!`;
  addSystemMessage(room, room.lastActionText);
  room.updatedAt = Date.now();
  return {};
}

export function smashPassPickAction(
  room: ServerRoom,
  playerId: string,
  pick: SmashPassPick
): { error?: string } {
  if (room.gameType !== 'smash_pass' || !room.smashPassInternal) {
    return { error: 'Not in Smash or Pass mode.' };
  }
  const sp = room.smashPassInternal;
  if (sp.phase !== 'PICKING') {
    return { error: 'Wait for the next card to pick.' };
  }
  if (room.players.length < 2) {
    return { error: 'Wait for your partner to join first.' };
  }

  sp.picks[playerId] = pick;
  const p1 = room.players[0];
  const p2 = room.players[1];
  const pick1 = sp.picks[p1.id];
  const pick2 = sp.picks[p2.id];

  if (pick1 && pick2) {
    sp.phase = 'REVEAL';
    if (pick1 === 'smash' && pick2 === 'smash') {
      sp.outcome = 'both_smash';
      sp.matchesCount += 1;
      p1.score += 1;
      p2.score += 1;
      room.lastActionText = `Both SMASHED "${sp.card.title}"! Chemistry match (+1 pt each)!`;
      addSystemMessage(room, room.lastActionText);
    } else if (pick1 === 'pass' && pick2 === 'pass') {
      sp.outcome = 'both_pass';
      room.lastActionText = `Both passed on "${sp.card.title}" — onto the next vibe!`;
    } else {
      sp.outcome = 'mismatch';
      const smasher = pick1 === 'smash' ? p1 : p2;
      const passer = pick1 === 'smash' ? p2 : p1;
      room.lastActionText = `Plot twist! ${smasher.name} Smashed & ${passer.name} Passed — spark a Truth or Dare?`;
    }
  } else {
    const picker = room.players.find((p) => p.id === playerId);
    room.lastActionText = `${picker?.name ?? 'Partner'} locked in their choice...`;
  }

  room.updatedAt = Date.now();
  return {};
}

export function smashPassNextAction(room: ServerRoom): { error?: string } {
  if (room.gameType !== 'smash_pass' || !room.smashPassInternal) {
    return { error: 'Not in Smash or Pass mode.' };
  }
  const sp = room.smashPassInternal;
  if (sp.activeDare) {
    return { error: 'Resolve the active dare first.' };
  }
  const nextCard = pickRandomSmashPassCard(sp.seenIds.slice(-16));
  sp.cardNumber += 1;
  sp.card = nextCard;
  sp.seenIds = [...sp.seenIds.slice(-16), nextCard.id];
  sp.phase = 'PICKING';
  sp.picks = {};
  sp.outcome = null;
  sp.activeDare = null;
  room.lastActionText = `Card #${sp.cardNumber}: "${nextCard.title}" — Smash or Pass?`;
  room.updatedAt = Date.now();
  return {};
}

export function smashPassDareAction(
  room: ServerRoom,
  playerId: string
): { error?: string } {
  if (room.gameType !== 'smash_pass' || !room.smashPassInternal) {
    return { error: 'Not in Smash or Pass mode.' };
  }
  const sp = room.smashPassInternal;
  if (sp.phase !== 'REVEAL' || sp.outcome !== 'mismatch') {
    return { error: 'Mismatch dare is only available when partners disagree.' };
  }
  const challenger = room.players.find((p) => p.id === playerId);
  const opponent = getOpponent(room, playerId);
  if (!challenger || !opponent) return { error: 'Players missing.' };

  sp.phase = 'DARE';
  sp.activeDare = {
    id: crypto.randomUUID(),
    issuedByPlayerId: challenger.id,
    targetPlayerId: opponent.id,
    cardValue: 'dare2',
    penaltyCount: 1,
    status: 'CHOOSING_DARE',
    selectedDare: null,
    dareOptions: pickRpsDareOptions(
      room.rpsEdition,
      room.longDistanceMode,
      room.customDares,
      3
    ),
    nudgeCount: 0,
    createdAt: Date.now(),
  };
  room.lastActionText = `${challenger.name} is picking a Smash/Pass mismatch dare for ${opponent.name}!`;
  room.updatedAt = Date.now();
  return {};
}

export function knowSetAnswerAction(
  room: ServerRoom,
  playerId: string,
  answer: string
): { error?: string } {
  if (room.gameType !== 'know_partner' || !room.knowPartnerInternal) {
    return { error: 'Not in Know Your Partner mode.' };
  }
  const kp = room.knowPartnerInternal;
  if (kp.phase !== 'SETTING_ANSWER') {
    return { error: 'True answer is already locked.' };
  }
  if (kp.spotlightPlayerId !== playerId) {
    return { error: 'Wait for the Spotlight Partner to set the true answer.' };
  }
  const clean = answer.trim().slice(0, 120);
  if (!clean) return { error: 'Please select or enter an answer.' };

  kp.truthAnswer = clean;
  kp.phase = 'GUESSING';
  const guesser = room.players.find((p) => p.id === kp.guesserPlayerId);
  const spotlight = room.players.find((p) => p.id === kp.spotlightPlayerId);
  room.lastActionText = `${spotlight?.name ?? 'Partner'} locked the truth! Now ${guesser?.name ?? 'Partner'} guesses.`;
  room.updatedAt = Date.now();
  return {};
}

export function knowGuessAction(
  room: ServerRoom,
  playerId: string,
  guess: string
): { error?: string } {
  if (room.gameType !== 'know_partner' || !room.knowPartnerInternal) {
    return { error: 'Not in Know Your Partner mode.' };
  }
  const kp = room.knowPartnerInternal;
  if (kp.phase !== 'GUESSING') {
    return { error: 'Not currently waiting for a guess.' };
  }
  if (kp.guesserPlayerId !== playerId) {
    return { error: 'Only the guessing partner can submit a guess.' };
  }
  const clean = guess.trim().slice(0, 120);
  if (!clean) return { error: 'Please select or enter your guess.' };

  kp.guessAnswer = clean;
  kp.answeredCount += 1;
  const matched =
    (kp.truthAnswer ?? '').trim().toLowerCase() === clean.toLowerCase();
  kp.isMatch = matched;
  kp.phase = 'REVEAL';

  const guesser = room.players.find((p) => p.id === kp.guesserPlayerId);
  if (matched) {
    kp.matchedCount += 1;
    if (guesser) guesser.score += 1;
    room.lastActionText = `Perfect match! ${guesser?.name ?? 'Partner'} knew the exact answer (+1 sync point)!`;
    addSystemMessage(room, room.lastActionText);
  } else {
    room.lastActionText = `Close, not quite! Spotlight Partner can send a cute dare or continue.`;
  }

  room.updatedAt = Date.now();
  return {};
}

export function knowNextAction(room: ServerRoom): { error?: string } {
  if (room.gameType !== 'know_partner' || !room.knowPartnerInternal) {
    return { error: 'Not in Know Your Partner mode.' };
  }
  const kp = room.knowPartnerInternal;
  if (kp.activeDare) {
    return { error: 'Resolve the active dare first.' };
  }
  const nextQ = pickRandomKnowQuestion(spExclude(kp.seenIds));
  const nextSpotlight = kp.guesserPlayerId;
  const nextGuesser = kp.spotlightPlayerId;
  kp.questionNumber += 1;
  kp.question = nextQ;
  kp.seenIds = [...kp.seenIds.slice(-14), nextQ.id];
  kp.phase = 'SETTING_ANSWER';
  kp.spotlightPlayerId = nextSpotlight;
  kp.guesserPlayerId = nextGuesser;
  kp.truthAnswer = null;
  kp.guessAnswer = null;
  kp.isMatch = null;
  kp.activeDare = null;
  const spotlight = room.players.find((p) => p.id === nextSpotlight);
  room.lastActionText = `Question #${kp.questionNumber} — ${spotlight?.name ?? 'Partner'} sets the true answer!`;
  room.updatedAt = Date.now();
  return {};
}

function spExclude(ids: string[]): string[] {
  return ids.slice(-14);
}

export function knowSendDareAction(
  room: ServerRoom,
  playerId: string
): { error?: string } {
  if (room.gameType !== 'know_partner' || !room.knowPartnerInternal) {
    return { error: 'Not in Know Your Partner mode.' };
  }
  const kp = room.knowPartnerInternal;
  if (kp.phase !== 'REVEAL' || kp.isMatch) {
    return { error: 'Dares are for missed guesses.' };
  }
  if (kp.spotlightPlayerId !== playerId) {
    return { error: 'Only the Spotlight Partner sends the missed-guess dare.' };
  }

  const spotlight = room.players.find((p) => p.id === kp.spotlightPlayerId);
  const guesser = room.players.find((p) => p.id === kp.guesserPlayerId);
  if (!spotlight || !guesser) return { error: 'Players missing.' };

  kp.phase = 'DARE';
  kp.activeDare = {
    id: crypto.randomUUID(),
    issuedByPlayerId: spotlight.id,
    targetPlayerId: guesser.id,
    cardValue: 'dare2',
    penaltyCount: 1,
    status: 'CHOOSING_DARE',
    selectedDare: null,
    dareOptions: pickRpsDareOptions(
      room.rpsEdition,
      room.longDistanceMode,
      room.customDares,
      3
    ),
    nudgeCount: 0,
    createdAt: Date.now(),
  };
  room.lastActionText = `${spotlight.name} is picking a Truth or Dare penalty for ${guesser.name}!`;
  room.updatedAt = Date.now();
  return {};
}

export function rpsPickAction(
  room: ServerRoom,
  playerId: string,
  choice: RpsChoice
): { error?: string } {
  if (room.gameType !== 'rps' || !room.rpsInternal) {
    return { error: 'This room is not playing Stone Paper Scissor.' };
  }
  if (room.rpsInternal.rpsPhase !== 'PICKING') {
    return { error: 'Wait for the next throw to pick.' };
  }
  if (room.players.length < 2) {
    return { error: 'Wait for your partner to join first.' };
  }

  room.rpsInternal.picks[playerId] = choice;
  const p1 = room.players[0];
  const p2 = room.players[1];
  const c1 = room.rpsInternal.picks[p1.id];
  const c2 = room.rpsInternal.picks[p2.id];

  if (c1 && c2) {
    const outcome = resolveRpsWinner(c1, c2);
    if (outcome === 'draw') {
      room.rpsInternal.rpsPhase = 'REVEAL_TIE';
      room.rpsInternal.throwWinnerId = null;
      room.rpsInternal.activeDare = null;
      room.lastActionText = `Tie! Both threw ${c1}. Rematch when ready!`;
      addSystemMessage(room, room.lastActionText);
    } else {
      const winner = outcome === 'player1' ? p1 : p2;
      const loser = outcome === 'player1' ? p2 : p1;
      winner.score += 1;
      room.rpsInternal.rpsPhase = 'CHOOSING_DARE';
      room.rpsInternal.throwWinnerId = winner.id;
      room.rpsInternal.activeDare = {
        id: crypto.randomUUID(),
        issuedByPlayerId: winner.id,
        targetPlayerId: loser.id,
        cardValue: 'dare2',
        penaltyCount: 1,
        status: 'CHOOSING_DARE',
        selectedDare: null,
        dareOptions: pickRpsDareOptions(
          room.rpsEdition,
          room.longDistanceMode,
          room.customDares,
          3
        ),
        nudgeCount: 0,
        createdAt: Date.now(),
      };
      room.lastActionText = `${winner.name} won Throw ${room.rpsInternal.throwNumber}! Choosing a Truth or Dare for ${loser.name}...`;
      addSystemMessage(room, `${winner.name} won Throw ${room.rpsInternal.throwNumber}!`);
    }
  } else {
    const picker = room.players.find((p) => p.id === playerId);
    room.lastActionText = `${picker?.name ?? 'Partner'} locked in their throw...`;
  }

  room.updatedAt = Date.now();
  return {};
}

export function rpsNextThrowAction(room: ServerRoom): { error?: string } {
  if (room.gameType !== 'rps' || !room.rpsInternal) {
    return { error: 'Not in Stone Paper Scissor mode.' };
  }
  if (room.rpsInternal.rpsPhase !== 'REVEAL_TIE') {
    return { error: 'Resolve the active challenge first.' };
  }
  room.rpsInternal.throwNumber += 1;
  room.rpsInternal.rpsPhase = 'PICKING';
  room.rpsInternal.picks = {};
  room.rpsInternal.throwWinnerId = null;
  room.rpsInternal.activeDare = null;
  room.lastActionText = `Throw ${room.rpsInternal.throwNumber} — lock in Stone, Paper, or Scissor!`;
  room.updatedAt = Date.now();
  return {};
}

export function shuffleDareOptionsAction(
  room: ServerRoom,
  playerId: string
): { error?: string } {
  const dare = getCurrentDare(room);
  if (!dare || dare.status !== 'CHOOSING_DARE') {
    return { error: 'No dare selection is currently open.' };
  }
  if (dare.issuedByPlayerId !== playerId) {
    return { error: 'Only the dare issuer can shuffle options.' };
  }
  const prevIds = dare.dareOptions.map((d) => d.id);
  dare.dareOptions =
    room.gameType === 'uno'
      ? pickDareOptions(
          room.vibe,
          room.longDistanceMode,
          room.customDares,
          3,
          prevIds
        )
      : pickRpsDareOptions(
          room.rpsEdition,
          room.longDistanceMode,
          room.customDares,
          3,
          prevIds
        );
  room.updatedAt = Date.now();
  return {};
}

export function selectDareAction(
  room: ServerRoom,
  playerId: string,
  params: { dareId?: string; customText?: string }
): { error?: string } {
  const dare = getCurrentDare(room);
  if (!dare || dare.status !== 'CHOOSING_DARE') {
    return { error: 'No dare selection is currently open.' };
  }
  if (dare.issuedByPlayerId !== playerId) {
    return { error: 'Only the dare issuer can choose the dare.' };
  }

  let selected: DarePrompt | undefined;
  if (params.customText && params.customText.trim()) {
    selected = {
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      text: params.customText.trim().slice(0, 180),
      vibe: room.vibe === 'mixed' ? 'flirty' : room.vibe,
      longDistanceFriendly: true,
      isCustom: true,
    };
  } else if (params.dareId) {
    selected = dare.dareOptions.find((d) => d.id === params.dareId);
  }

  if (!selected) {
    return { error: 'Please pick a dare or write your own.' };
  }

  dare.selectedDare = selected;
  dare.status = 'AWAITING_EXECUTION';
  if (room.gameType === 'rps' && room.rpsInternal) {
    room.rpsInternal.rpsPhase = 'AWAITING_EXECUTION';
  }
  const issuer = room.players.find((p) => p.id === playerId);
  const target = room.players.find((p) => p.id === dare.targetPlayerId);
  room.lastActionText = `${issuer?.name ?? 'Partner'} sent a dare to ${target?.name ?? 'you'}!`;
  room.updatedAt = Date.now();
  return {};
}

export function submitDareDoneAction(
  room: ServerRoom,
  playerId: string
): { error?: string } {
  const dare = getCurrentDare(room);
  if (!dare || dare.status !== 'AWAITING_EXECUTION') {
    return { error: 'There is no dare awaiting completion.' };
  }
  if (dare.targetPlayerId !== playerId) {
    return { error: 'Only the challenged partner can mark the dare done.' };
  }
  dare.status = 'AWAITING_VERIFICATION';
  if (room.gameType === 'rps' && room.rpsInternal) {
    room.rpsInternal.rpsPhase = 'AWAITING_VERIFICATION';
  }
  const target = room.players.find((p) => p.id === playerId);
  room.lastActionText = `${target?.name ?? 'Partner'} marked it completed — awaiting confirmation.`;
  room.updatedAt = Date.now();
  return {};
}

export function declineDareAction(
  room: ServerRoom,
  playerId: string,
  reason?: string
): { error?: string } {
  const dare = getCurrentDare(room);
  if (!dare || dare.status !== 'AWAITING_EXECUTION') {
    return { error: 'There is no active dare to decline.' };
  }
  if (dare.targetPlayerId !== playerId) {
    return { error: 'Only the challenged partner can decline the dare.' };
  }

  const target = room.players.find((p) => p.id === playerId);
  const issuer = room.players.find((p) => p.id === dare.issuedByPlayerId);
  if (!target || !issuer) return { error: 'Players missing.' };

  const cleanReason = reason?.trim().slice(0, 120);

  if (room.gameType === 'rps' && room.rpsInternal) {
    issuer.score += 1;
    room.rpsInternal.throwNumber += 1;
    room.rpsInternal.rpsPhase = 'PICKING';
    room.rpsInternal.picks = {};
    room.rpsInternal.throwWinnerId = null;
    room.rpsInternal.activeDare = null;
    room.lastActionText = cleanReason
      ? `${target.name} skipped (+1 bonus pt to ${issuer.name}) with excuse: "${cleanReason}"`
      : `${target.name} skipped (+1 bonus pt to ${issuer.name}).`;
    addSystemMessage(room, room.lastActionText);
    room.updatedAt = Date.now();
    return {};
  }

  if (room.gameType === 'chess' && room.chessInternal) {
    issuer.score += 1;
    room.chessInternal.activeDare = null;
    room.lastActionText = cleanReason
      ? `${target.name} skipped (+1 bonus pt to ${issuer.name}): "${cleanReason}" — continue chess!`
      : `${target.name} skipped (+1 bonus pt to ${issuer.name}) — continue chess!`;
    addSystemMessage(room, room.lastActionText);
    room.updatedAt = Date.now();
    return {};
  }

  if (room.gameType === 'smash_pass' && room.smashPassInternal) {
    issuer.score += 1;
    room.smashPassInternal.activeDare = null;
    smashPassNextAction(room);
    room.lastActionText = cleanReason
      ? `${target.name} skipped (+1 bonus pt to ${issuer.name}): "${cleanReason}"`
      : `${target.name} skipped (+1 bonus pt to ${issuer.name}).`;
    addSystemMessage(room, room.lastActionText);
    room.updatedAt = Date.now();
    return {};
  }

  if (room.gameType === 'know_partner' && room.knowPartnerInternal) {
    issuer.score += 1;
    room.knowPartnerInternal.activeDare = null;
    knowNextAction(room);
    room.lastActionText = cleanReason
      ? `${target.name} skipped (+1 bonus pt to ${issuer.name}): "${cleanReason}"`
      : `${target.name} skipped (+1 bonus pt to ${issuer.name}).`;
    addSystemMessage(room, room.lastActionText);
    room.updatedAt = Date.now();
    return {};
  }

  const count = dare.penaltyCount;
  const drawn = drawFromPile(room, count);
  target.hand.push(...drawn);
  target.calledUno = false;
  if (room.unoCatchablePlayerId === target.id) {
    room.unoCatchablePlayerId = null;
  }

  room.activeDare = null;
  // Declining forfeits turn to issuer
  room.currentTurnPlayerId = issuer.id;
  room.lastActionText = cleanReason
    ? `${target.name} skipped (+${count} cards) with excuse: "${cleanReason}" — ${issuer.name} plays again.`
    : `${target.name} passed on the dare and drew +${count} cards! ${issuer.name} plays again.`;
  addSystemMessage(room, room.lastActionText);
  room.updatedAt = Date.now();
  return {};
}

export function verifyDareAction(
  room: ServerRoom,
  playerId: string,
  approved: boolean
): { error?: string } {
  const dare = getCurrentDare(room);
  if (!dare || dare.status !== 'AWAITING_VERIFICATION') {
    return { error: 'There is no dare waiting for verification.' };
  }
  if (dare.issuedByPlayerId !== playerId) {
    return { error: 'Only the dare issuer can confirm completion.' };
  }

  const target = room.players.find((p) => p.id === dare.targetPlayerId);
  const issuer = room.players.find((p) => p.id === playerId);
  if (!target || !issuer) return { error: 'Players missing.' };

  if (approved) {
    target.daresCompleted += 1;
    const completedText = dare.selectedDare?.text ?? 'the dare';
    if (room.gameType === 'rps' && room.rpsInternal) {
      room.rpsInternal.throwNumber += 1;
      room.rpsInternal.rpsPhase = 'PICKING';
      room.rpsInternal.picks = {};
      room.rpsInternal.throwWinnerId = null;
      room.rpsInternal.activeDare = null;
      room.lastActionText = `${target.name} completed it! Ready for Throw ${room.rpsInternal.throwNumber}.`;
      addSystemMessage(room, `${target.name} completed the challenge!`);
    } else if (room.gameType === 'chess' && room.chessInternal) {
      room.chessInternal.activeDare = null;
      room.lastActionText = `${target.name} completed the capture dare! Back to the chessboard.`;
      addSystemMessage(room, `${target.name} completed the capture dare!`);
    } else if (room.gameType === 'smash_pass' && room.smashPassInternal) {
      room.smashPassInternal.activeDare = null;
      smashPassNextAction(room);
      room.lastActionText = `${target.name} completed the dare! Fresh Smash or Pass card dealt.`;
      addSystemMessage(room, `${target.name} completed the challenge!`);
    } else if (room.gameType === 'know_partner' && room.knowPartnerInternal) {
      room.knowPartnerInternal.activeDare = null;
      knowNextAction(room);
      room.lastActionText = `${target.name} completed the dare! Moving to the next question.`;
      addSystemMessage(room, `${target.name} completed the challenge!`);
    } else {
      room.activeDare = null;
      room.currentTurnPlayerId = target.id;
      room.lastActionText = `${target.name} completed the dare ("${completedText.slice(0, 48)}${completedText.length > 48 ? '...' : ''}")! ${target.name}’s turn.`;
      addSystemMessage(room, `${target.name} crushed the dare!`);
    }
  } else {
    dare.status = 'AWAITING_EXECUTION';
    dare.nudgeCount += 1;
    if (room.gameType === 'rps' && room.rpsInternal) {
      room.rpsInternal.rpsPhase = 'AWAITING_EXECUTION';
    }
    room.lastActionText = `${issuer.name} nudged ${target.name} — give that one more try!`;
  }

  room.updatedAt = Date.now();
  return {};
}

export function addChatAction(
  room: ServerRoom,
  playerId: string,
  text: string,
  kind: 'chat' | 'reaction' | 'voice',
  audioDataUrl?: string,
  audioDurationSec?: number,
  emoji?: string
): { error?: string } {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { error: 'Player not found.' };

  const cleanEmoji = emoji ? emoji.trim().slice(0, 12) : undefined;

  if (kind === 'voice') {
    if (
      !audioDataUrl ||
      !audioDataUrl.startsWith('data:audio/') ||
      audioDataUrl.length > 550_000
    ) {
      return { error: 'Voice note was empty or too long (max 25s).' };
    }
    const duration =
      typeof audioDurationSec === 'number' && Number.isFinite(audioDurationSec)
        ? Math.max(1, Math.min(30, Math.round(audioDurationSec)))
        : 1;
    room.messages.push({
      id: crypto.randomUUID(),
      senderId: player.id,
      senderName: player.name,
      text: text.trim().slice(0, 120) || 'Voice Note',
      kind: 'voice',
      audioDataUrl,
      audioDurationSec: duration,
      timestamp: Date.now(),
    });
  } else {
    const trimmed = text.trim().slice(0, 220);
    if (!trimmed) return { error: 'Empty message.' };

    room.messages.push({
      id: crypto.randomUUID(),
      senderId: player.id,
      senderName: player.name,
      text: trimmed,
      kind,
      emoji: cleanEmoji,
      timestamp: Date.now(),
    });
  }

  if (room.messages.length > 60) {
    room.messages = room.messages.slice(-60);
  }
  room.updatedAt = Date.now();
  return {};
}

export function buildClientView(
  room: ServerRoom,
  viewerPlayerId: string
): ClientGameState {
  const you = room.players.find((p) => p.id === viewerPlayerId) ?? room.players[0];
  const partner = room.players.find((p) => p.id !== you.id) ?? null;

  const topDiscard =
    room.discardPile.length > 0
      ? room.discardPile[room.discardPile.length - 1]
      : null;

  const rpsInt = room.rpsInternal;
  const bothPicked =
    rpsInt && partner ? Boolean(rpsInt.picks[you.id] && rpsInt.picks[partner.id]) : false;

  const chessInt = room.chessInternal;
  const spInt = room.smashPassInternal;
  const spBothPicked =
    spInt && partner
      ? Boolean(spInt.picks[you.id] && spInt.picks[partner.id])
      : false;
  const kpInt = room.knowPartnerInternal;

  return {
    roomCode: room.roomCode,
    gameType: room.gameType,
    rpsEdition: room.rpsEdition,
    mode: 'online',
    phase: room.phase,
    vibe: room.vibe,
    longDistanceMode: room.longDistanceMode,
    hostId: room.hostId,
    you: {
      id: you.id,
      name: you.name,
      hand: you.hand,
      calledUno: you.calledUno,
      score: you.score,
      daresCompleted: you.daresCompleted,
    },
    partner: partner
      ? {
          id: partner.id,
          name: partner.name,
          cardCount: partner.hand.length,
          connected: partner.connected,
          calledUno: partner.calledUno,
          score: partner.score,
          daresCompleted: partner.daresCompleted,
        }
      : null,
    currentTurnPlayerId: room.currentTurnPlayerId,
    topDiscard,
    discardHistory: room.discardPile.slice(-3),
    activeColor: room.activeColor,
    drawPileCount: room.drawPile.length,
    activeDare: room.activeDare,
    winnerId: room.winnerId,
    roundPointsAwarded: room.roundPointsAwarded,
    lastActionText: room.lastActionText,
    customDares: room.customDares,
    unoCatchablePlayerId: room.unoCatchablePlayerId,
    messages: room.messages,
    roundNumber: room.roundNumber,
    rps: rpsInt
      ? {
          throwNumber: rpsInt.throwNumber,
          rpsPhase: rpsInt.rpsPhase,
          yourChoice: rpsInt.picks[you.id] ?? null,
          partnerHasPicked: partner ? Boolean(rpsInt.picks[partner.id]) : false,
          partnerChoice:
            bothPicked && partner ? rpsInt.picks[partner.id] ?? null : null,
          throwWinnerId: rpsInt.throwWinnerId,
          activeDare: rpsInt.activeDare,
        }
      : null,
    chess: chessInt
      ? {
          board: chessInt.boardState.board,
          turn: chessInt.boardState.turn,
          yourColor: chessInt.whitePlayerId === you.id ? 'w' : 'b',
          whitePlayerId: chessInt.whitePlayerId,
          blackPlayerId: chessInt.blackPlayerId,
          castling: chessInt.boardState.castling,
          enPassantTarget: chessInt.boardState.enPassantTarget,
          inCheckColor: chessInt.boardState.inCheckColor,
          winnerColor: chessInt.boardState.winnerColor,
          capturedByWhite: chessInt.boardState.capturedByWhite,
          capturedByBlack: chessInt.boardState.capturedByBlack,
          lastMove: chessInt.boardState.lastMove,
          moveCount: chessInt.boardState.moveCount,
          activeDare: chessInt.activeDare,
        }
      : null,
    smashPass: spInt
      ? {
          cardNumber: spInt.cardNumber,
          card: spInt.card,
          phase: spInt.phase,
          yourPick: spInt.picks[you.id] ?? null,
          partnerHasPicked: partner ? Boolean(spInt.picks[partner.id]) : false,
          partnerPick:
            spBothPicked && partner ? spInt.picks[partner.id] ?? null : null,
          outcome: spInt.outcome,
          matchesCount: spInt.matchesCount,
          activeDare: spInt.activeDare,
        }
      : null,
    knowPartner: kpInt
      ? {
          questionNumber: kpInt.questionNumber,
          question: kpInt.question,
          phase: kpInt.phase,
          spotlightPlayerId: kpInt.spotlightPlayerId,
          guesserPlayerId: kpInt.guesserPlayerId,
          truthAnswer:
            kpInt.phase === 'GUESSING' && kpInt.guesserPlayerId === you.id
              ? null
              : kpInt.truthAnswer,
          guessAnswer: kpInt.guessAnswer,
          hasTruthSet: Boolean(kpInt.truthAnswer),
          isMatch: kpInt.isMatch,
          matchedCount: kpInt.matchedCount,
          answeredCount: kpInt.answeredCount,
          activeDare: kpInt.activeDare,
        }
      : null,
  };
}

// Cleanup stale rooms every 30 minutes
setInterval(() => {
  const cutoff = Date.now() - 4 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.updatedAt < cutoff) {
      rooms.delete(code);
    }
  }
}, 30 * 60 * 1000);
