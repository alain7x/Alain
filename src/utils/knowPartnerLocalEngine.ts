import { pickRandomKnowQuestion } from '../shared/couplePrompts';
import { pickRpsDareOptions } from '../shared/rpsDares';
import type {
  ActiveDareState,
  ChatMessage,
  ClientGameState,
  DarePrompt,
  GameMode,
  KnowPartnerPhase,
  KnowPartnerQuestion,
  RpsEdition,
} from '../shared/types';
import type { LocalPlayer } from './localEngine';

export interface LocalKnowPartnerEngineState {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  rpsEdition: RpsEdition;
  longDistanceMode: boolean;
  players: [LocalPlayer, LocalPlayer];
  activeViewerIndex: 0 | 1;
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
  customDares: DarePrompt[];
  messages: ChatMessage[];
  lastActionText: string;
  needsPrivacyCurtain: boolean;
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function initLocalKnowPartnerGame(params: {
  mode: Extract<GameMode, 'pass_and_play' | 'bot'>;
  player1Name: string;
  player2Name: string;
  rpsEdition: RpsEdition;
  longDistanceMode: boolean;
  customDares: DarePrompt[];
}): LocalKnowPartnerEngineState {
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
  const question = pickRandomKnowQuestion([]);
  // In Solo vs Bot, let Mochi set Question #1 so human gets to guess right away, or alternate!
  const spotlightPlayerId = params.mode === 'bot' ? p2.id : p1.id;
  const guesserPlayerId = params.mode === 'bot' ? p1.id : p2.id;
  const botTruth =
    params.mode === 'bot'
      ? question.options[Math.floor(Math.random() * question.options.length)]
      : null;

  return {
    mode: params.mode,
    rpsEdition: params.rpsEdition,
    longDistanceMode: params.longDistanceMode,
    players: [p1, p2],
    activeViewerIndex: 0,
    questionNumber: 1,
    question,
    seenIds: [question.id],
    phase: params.mode === 'bot' ? 'GUESSING' : 'SETTING_ANSWER',
    spotlightPlayerId,
    guesserPlayerId,
    truthAnswer: botTruth,
    guessAnswer: null,
    isMatch: null,
    matchedCount: 0,
    answeredCount: 0,
    activeDare: null,
    customDares: params.customDares,
    messages: [],
    lastActionText:
      params.mode === 'bot'
        ? `${p2.name} locked in their secret answer — how well do you know Mochi?`
        : `${p1.name} sets the true answer for Question #1!`,
    needsPrivacyCurtain: false,
  };
}

export function localKnowSetAnswer(
  state: LocalKnowPartnerEngineState,
  playerId: string,
  answer: string
): LocalKnowPartnerEngineState {
  if (state.phase !== 'SETTING_ANSWER' || state.spotlightPlayerId !== playerId) {
    return state;
  }
  const clean = answer.trim().slice(0, 120);
  if (!clean) return state;

  const guesserIdx: 0 | 1 =
    state.guesserPlayerId === state.players[1].id ? 1 : 0;

  return {
    ...state,
    truthAnswer: clean,
    phase: 'GUESSING',
    activeViewerIndex: state.mode === 'bot' ? 0 : guesserIdx,
    needsPrivacyCurtain: state.mode === 'pass_and_play',
    lastActionText: `Truth locked! Pass screen to ${state.players[guesserIdx].name} to guess.`,
  };
}

export function localKnowGuess(
  state: LocalKnowPartnerEngineState,
  playerId: string,
  guess: string
): LocalKnowPartnerEngineState {
  if (state.phase !== 'GUESSING' || state.guesserPlayerId !== playerId) {
    return state;
  }
  const clean = guess.trim().slice(0, 120);
  if (!clean) return state;

  const isMatch =
    (state.truthAnswer ?? '').trim().toLowerCase() === clean.toLowerCase();
  const guesserIdx: 0 | 1 =
    state.guesserPlayerId === state.players[1].id ? 1 : 0;
  const guesser = {
    ...state.players[guesserIdx],
    score: isMatch
      ? state.players[guesserIdx].score + 1
      : state.players[guesserIdx].score,
  };
  const other = state.players[guesserIdx === 0 ? 1 : 0];
  const players: [LocalPlayer, LocalPlayer] =
    guesserIdx === 0 ? [guesser, other] : [other, guesser];

  return {
    ...state,
    players,
    guessAnswer: clean,
    isMatch,
    answeredCount: state.answeredCount + 1,
    matchedCount: isMatch ? state.matchedCount + 1 : state.matchedCount,
    phase: 'REVEAL',
    activeViewerIndex: 0,
    needsPrivacyCurtain: false,
    lastActionText: isMatch
      ? `Exact match! ${guesser.name} knew it (+1 sync point)!`
      : `Missed! Spotlight Partner can send a cute dare or move on.`,
  };
}

export function localKnowNext(
  state: LocalKnowPartnerEngineState
): LocalKnowPartnerEngineState {
  if (state.activeDare) return state;
  const nextQ = pickRandomKnowQuestion(state.seenIds.slice(-14));
  const nextSpotlight = state.guesserPlayerId;
  const nextGuesser = state.spotlightPlayerId;
  const spotlightIdx: 0 | 1 =
    nextSpotlight === state.players[1].id ? 1 : 0;

  // In Bot mode, if Bot becomes spotlight, pre-pick bot's answer immediately
  const botIsSpotlight = state.mode === 'bot' && spotlightIdx === 1;
  const botTruth = botIsSpotlight
    ? nextQ.options[Math.floor(Math.random() * nextQ.options.length)]
    : null;

  return {
    ...state,
    questionNumber: state.questionNumber + 1,
    question: nextQ,
    seenIds: [...state.seenIds.slice(-14), nextQ.id],
    phase: botIsSpotlight ? 'GUESSING' : 'SETTING_ANSWER',
    spotlightPlayerId: nextSpotlight,
    guesserPlayerId: nextGuesser,
    truthAnswer: botTruth,
    guessAnswer: null,
    isMatch: null,
    activeDare: null,
    activeViewerIndex: state.mode === 'bot' ? 0 : spotlightIdx,
    needsPrivacyCurtain: state.mode === 'pass_and_play',
    lastActionText: botIsSpotlight
      ? `${state.players[1].name} locked in Question #${state.questionNumber + 1} — your turn to guess!`
      : `Question #${state.questionNumber + 1} — ${state.players[spotlightIdx].name} sets the true answer!`,
  };
}

export function localKnowLaunchDare(
  state: LocalKnowPartnerEngineState
): LocalKnowPartnerEngineState {
  if (state.phase !== 'REVEAL' || state.isMatch) return state;
  const spotlightIdx: 0 | 1 =
    state.spotlightPlayerId === state.players[1].id ? 1 : 0;

  return {
    ...state,
    phase: 'DARE',
    activeViewerIndex: state.mode === 'bot' ? 0 : spotlightIdx,
    activeDare: {
      id: makeId('kp-dare'),
      issuedByPlayerId: state.spotlightPlayerId,
      targetPlayerId: state.guesserPlayerId,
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
    lastActionText: `${state.players[spotlightIdx].name} is picking a missed-guess dare!`,
  };
}

export function localKnowShuffleDares(
  state: LocalKnowPartnerEngineState
): LocalKnowPartnerEngineState {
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

export function localKnowSelectDare(
  state: LocalKnowPartnerEngineState,
  params: { dareId?: string; customText?: string }
): LocalKnowPartnerEngineState {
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

export function localKnowSubmitDone(
  state: LocalKnowPartnerEngineState
): LocalKnowPartnerEngineState {
  if (!state.activeDare || state.activeDare.status !== 'AWAITING_EXECUTION') return state;

  if (state.mode === 'bot' && state.activeDare.targetPlayerId === state.players[0].id) {
    const p0 = {
      ...state.players[0],
      daresCompleted: state.players[0].daresCompleted + 1,
    };
    return localKnowNext({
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

export function localKnowDeclineDare(
  state: LocalKnowPartnerEngineState,
  reason?: string
): LocalKnowPartnerEngineState {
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

  const next = localKnowNext({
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

export function localKnowVerifyDare(
  state: LocalKnowPartnerEngineState,
  approved: boolean
): LocalKnowPartnerEngineState {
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
    return localKnowNext({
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

export function localKnowAddChat(
  state: LocalKnowPartnerEngineState,
  senderId: string,
  text: string,
  kind: 'chat' | 'reaction' | 'voice',
  audioDataUrl?: string,
  audioDurationSec?: number,
  emoji?: string
): LocalKnowPartnerEngineState {
  const sender = state.players.find((p) => p.id === senderId) ?? state.players[0];
  const msg: ChatMessage = {
    id: makeId('kp-msg'),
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

export function toClientViewFromKnowLocal(
  state: LocalKnowPartnerEngineState
): ClientGameState {
  const viewer = state.players[state.activeViewerIndex];
  const partner = state.players[state.activeViewerIndex === 0 ? 1 : 0];
  return {
    roomCode: state.mode === 'bot' ? 'SOLO' : 'LOCAL',
    gameType: 'know_partner',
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
      state.phase === 'SETTING_ANSWER'
        ? state.spotlightPlayerId
        : state.guesserPlayerId,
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
    roundNumber: state.questionNumber,
    rps: null,
    chess: null,
    smashPass: null,
    knowPartner: {
      questionNumber: state.questionNumber,
      question: state.question,
      phase: state.phase,
      spotlightPlayerId: state.spotlightPlayerId,
      guesserPlayerId: state.guesserPlayerId,
      truthAnswer:
        state.phase === 'GUESSING' && state.guesserPlayerId === viewer.id
          ? null
          : state.truthAnswer,
      guessAnswer: state.guessAnswer,
      hasTruthSet: Boolean(state.truthAnswer),
      isMatch: state.isMatch,
      matchedCount: state.matchedCount,
      answeredCount: state.answeredCount,
      activeDare: state.activeDare,
    },
  };
}
