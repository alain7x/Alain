import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ChessTable } from './components/ChessTable';
import { GameTable } from './components/GameTable';
import { KnowPartnerTable } from './components/KnowPartnerTable';
import { LandingMenu } from './components/LandingMenu';
import { LobbyRoom } from './components/LobbyRoom';
import { RpsTable } from './components/RpsTable';
import { DareLibraryModal, RulesModal } from './components/RulesAndDaresModals';
import { SmashPassTable } from './components/SmashPassTable';
import { TopBar } from './components/TopBar';
import { useVoiceChat } from './hooks/useVoiceChat';
import { pickBotChessMove } from './shared/chessEngine';
import {
  I18N_STRINGS,
  LANGUAGE_OPTIONS,
  type SupportedLang,
} from './shared/i18n';
import { isCardPlayable } from './shared/rules';
import type {
  ActiveColor,
  ClientGameState,
  ClientToServerEvent,
  DarePrompt,
  DareVibe,
  GameMode,
  GameType,
  RpsEdition,
  ServerToClientEvent,
  VibeLevel,
  VoiceSignalPayload,
} from './shared/types';
import {
  dealNextLocalRound,
  initLocalGame,
  localAddChat,
  localCallUno,
  localCatchUno,
  localDeclineDare,
  localDrawCard,
  localPlayCard,
  localSelectDare,
  localShuffleDares,
  localSubmitDareDone,
  localVerifyDare,
  pickBotColor,
  toClientViewFromLocal,
  type LocalGameEngineState,
} from './utils/localEngine';
import {
  initLocalChessGame,
  localChessAddChat,
  localChessDeclineDare,
  localChessMove,
  localChessNewGame,
  localChessSelectDare,
  localChessShuffleDares,
  localChessSubmitDone,
  localChessVerifyDare,
  toClientViewFromChessLocal,
  type LocalChessEngineState,
} from './utils/chessLocalEngine';
import {
  initLocalKnowPartnerGame,
  localKnowAddChat,
  localKnowDeclineDare,
  localKnowGuess,
  localKnowLaunchDare,
  localKnowNext,
  localKnowSelectDare,
  localKnowSetAnswer,
  localKnowShuffleDares,
  localKnowSubmitDone,
  localKnowVerifyDare,
  toClientViewFromKnowLocal,
  type LocalKnowPartnerEngineState,
} from './utils/knowPartnerLocalEngine';
import {
  initLocalRpsGame,
  localRpsAddChat,
  localRpsDeclineDare,
  localRpsNextThrow,
  localRpsPick,
  localRpsSelectDare,
  localRpsShuffleDares,
  localRpsSubmitDone,
  localRpsVerifyDare,
  toClientViewFromRpsLocal,
  type LocalRpsEngineState,
} from './utils/rpsLocalEngine';
import {
  initLocalSmashPassGame,
  localSmashPassAddChat,
  localSmashPassDeclineDare,
  localSmashPassLaunchDare,
  localSmashPassNext,
  localSmashPassPick,
  localSmashPassSelectDare,
  localSmashPassShuffleDares,
  localSmashPassSubmitDone,
  localSmashPassVerifyDare,
  toClientViewFromSmashPassLocal,
  type LocalSmashPassEngineState,
} from './utils/smashPassLocalEngine';
import { soundFX } from './utils/sound';

const CUSTOM_DARES_STORAGE_KEY = 'velvet_uno_custom_dares_v1';
const LANG_STORAGE_KEY = 'soulbett_lang';
const MUSIC_STORAGE_KEY = 'soulbett_music_enabled';

function loadSavedLang(): SupportedLang {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    if (raw && LANGUAGE_OPTIONS.some((o) => o.code === raw)) {
      return raw as SupportedLang;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

function loadSavedMusicPref(): boolean {
  try {
    const raw = localStorage.getItem(MUSIC_STORAGE_KEY);
    if (raw === 'false') return false;
  } catch {
    // Ignore storage access errors
  }
  return true;
}

function getOrCreatePlayerToken(): string {
  try {
    const existing = sessionStorage.getItem('velvet_uno_player_token');
    if (existing) return existing;
    const token =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `tok-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    sessionStorage.setItem('velvet_uno_player_token', token);
    return token;
  } catch {
    return `tok-${Math.random().toString(36).slice(2)}`;
  }
}

function loadSavedCustomDares(): DarePrompt[] {
  try {
    const raw = localStorage.getItem(CUSTOM_DARES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const initialRoomParam = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').toUpperCase().slice(0, 6);
  }, []);

  const playerToken = useMemo(() => getOrCreatePlayerToken(), []);

  const [gameType, setGameType] = useState<GameType>('uno');
  const [rpsEdition, setRpsEdition] = useState<RpsEdition>('cute_romantic');
  const [vibe, setVibe] = useState<VibeLevel>('cozy');
  const [longDistanceMode, setLongDistanceMode] = useState(false);
  const [customDares, setCustomDares] = useState<DarePrompt[]>(() =>
    loadSavedCustomDares()
  );

  const [onlineState, setOnlineState] = useState<ClientGameState | null>(null);
  const [localEngine, setLocalEngine] = useState<LocalGameEngineState | null>(
    null
  );
  const [rpsLocalEngine, setRpsLocalEngine] =
    useState<LocalRpsEngineState | null>(null);
  const [chessLocalEngine, setChessLocalEngine] =
    useState<LocalChessEngineState | null>(null);
  const [smashPassLocalEngine, setSmashPassLocalEngine] =
    useState<LocalSmashPassEngineState | null>(null);
  const [knowPartnerLocalEngine, setKnowPartnerLocalEngine] =
    useState<LocalKnowPartnerEngineState | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [soundMuted, setSoundMuted] = useState(false);
  const [musicOn, setMusicOn] = useState<boolean>(() => loadSavedMusicPref());
  const [lang, setLang] = useState<SupportedLang>(() => loadSavedLang());
  const [rulesOpen, setRulesOpen] = useState(false);
  const [dareLibraryOpen, setDareLibraryOpen] = useState(false);
  const [inviteCopiedFeedback, setInviteCopiedFeedback] = useState(false);

  const strings = useMemo(() => I18N_STRINGS[lang] ?? I18N_STRINGS.en, [lang]);

  const wsRef = useRef<WebSocket | null>(null);
  const musicWantedRef = useRef(musicOn);
  musicWantedRef.current = musicOn;
  const voiceSignalHandlerRef = useRef<
    ((fromPlayerId: string, payload: VoiceSignalPayload) => void) | null
  >(null);
  const activeOnlineCredsRef = useRef<{
    roomCode: string;
    playerName: string;
  } | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  // Persist custom dares
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_DARES_STORAGE_KEY, JSON.stringify(customDares));
    } catch {
      // Ignore storage quota errors
    }
  }, [customDares]);

  // Persist language preference
  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage quota errors
    }
  }, [lang]);

  // Auto-unlock soft background music cleanly on first user interaction when enabled
  useEffect(() => {
    const unlock = () => {
      if (musicWantedRef.current && !soundFX.musicPlaying) {
        soundFX.startMusic();
      }
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      soundFX.stopMusic();
    };
  }, []);

  const showError = useCallback((msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => {
      setErrorMsg((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  const openSocketAndSend = useCallback(
    (initialPayload: ClientToServerEvent) => {
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      setConnecting(true);
      setErrorMsg(null);

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnecting(false);
        ws.send(JSON.stringify(initialPayload));
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as ServerToClientEvent;
          if (parsed.type === 'ERROR') {
            setConnecting(false);
            showError(parsed.message);
          } else if (parsed.type === 'VOICE_SIGNAL') {
            voiceSignalHandlerRef.current?.(
              parsed.fromPlayerId,
              parsed.payload
            );
          } else if (parsed.type === 'STATE_SYNC') {
            setConnecting(false);
            setOnlineState(parsed.state);
            activeOnlineCredsRef.current = {
              roomCode: parsed.state.roomCode,
              playerName: parsed.state.you.name,
            };
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        setConnecting(false);
        showError('Unable to reach the game server. Retrying...');
      };

      ws.onclose = () => {
        setConnecting(false);
        if (activeOnlineCredsRef.current) {
          const creds = activeOnlineCredsRef.current;
          reconnectTimerRef.current = window.setTimeout(() => {
            openSocketAndSend({
              type: 'JOIN_ROOM',
              roomCode: creds.roomCode,
              playerName: creds.playerName,
              playerToken,
            });
          }, 1800);
        }
      };
    },
    [playerToken, showError]
  );

  useEffect(() => {
    return () => {
      activeOnlineCredsRef.current = null;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, []);

  const sendOnlineEvent = useCallback((payload: ClientToServerEvent) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  // Derive unified game state view
  const activeGame: ClientGameState | null = useMemo(() => {
    if (onlineState) return onlineState;
    if (chessLocalEngine) return toClientViewFromChessLocal(chessLocalEngine);
    if (smashPassLocalEngine)
      return toClientViewFromSmashPassLocal(smashPassLocalEngine);
    if (knowPartnerLocalEngine)
      return toClientViewFromKnowLocal(knowPartnerLocalEngine);
    if (rpsLocalEngine) return toClientViewFromRpsLocal(rpsLocalEngine);
    if (localEngine) return toClientViewFromLocal(localEngine);
    return null;
  }, [
    onlineState,
    chessLocalEngine,
    smashPassLocalEngine,
    knowPartnerLocalEngine,
    rpsLocalEngine,
    localEngine,
  ]);

  const sendVoiceSignal = useCallback(
    (payload: VoiceSignalPayload) => {
      sendOnlineEvent({ type: 'VOICE_SIGNAL', payload });
    },
    [sendOnlineEvent]
  );

  const liveVoice = useVoiceChat({
    isOnlineRoom: activeGame?.mode === 'online',
    yourId: activeGame?.you.id ?? null,
    partnerId: activeGame?.partner?.id ?? null,
    sendSignal: sendVoiceSignal,
  });

  voiceSignalHandlerRef.current = liveVoice.handleIncomingSignal;

  // Sound FX reactions to key state changes
  const prevStateSnap = useRef<{
    discardId: string | null;
    dareId: string | null;
    phase: string | null;
  }>({ discardId: null, dareId: null, phase: null });

  useEffect(() => {
    if (!activeGame) {
      prevStateSnap.current = { discardId: null, dareId: null, phase: null };
      return;
    }
    const currDiscard = activeGame.topDiscard?.id ?? null;
    const currDare = activeGame.activeDare?.id ?? null;
    const currPhase = activeGame.phase;

    if (
      prevStateSnap.current.phase &&
      currPhase === 'ROUND_OVER' &&
      prevStateSnap.current.phase !== 'ROUND_OVER'
    ) {
      soundFX.victory();
    } else if (currDare && currDare !== prevStateSnap.current.dareId) {
      soundFX.dareChime();
    } else if (
      currDiscard &&
      prevStateSnap.current.discardId &&
      currDiscard !== prevStateSnap.current.discardId
    ) {
      soundFX.playCard();
    }

    prevStateSnap.current = {
      discardId: currDiscard,
      dareId: currDare,
      phase: currPhase,
    };
  }, [activeGame]);

  // Bot turn automation when in Solo vs Bot mode
  useEffect(() => {
    if (!localEngine || localEngine.mode !== 'bot' || localEngine.phase !== 'PLAYING') {
      return;
    }

    const bot = localEngine.players[1];
    const dare = localEngine.activeDare;

    // Case 1: Bot needs to pick a dare after playing a Dare card
    if (dare && dare.status === 'CHOOSING_DARE' && dare.issuedByPlayerId === bot.id) {
      const timer = window.setTimeout(() => {
        setLocalEngine((curr) => {
          if (!curr || !curr.activeDare || curr.activeDare.status !== 'CHOOSING_DARE') {
            return curr;
          }
          const choice = curr.activeDare.dareOptions[0];
          return choice ? localSelectDare(curr, { dareId: choice.id }) : curr;
        });
      }, 750);
      return () => window.clearTimeout(timer);
    }

    // Case 2: Bot was challenged with a dare!
    if (dare && dare.status === 'AWAITING_EXECUTION' && dare.targetPlayerId === bot.id) {
      const timer = window.setTimeout(() => {
        setLocalEngine((curr) => {
          if (!curr || !curr.activeDare) return curr;
          // Bot completes dares 80% of the time (or declines if penalty is small occasionally)
          const willDoIt = Math.random() < 0.8;
          if (willDoIt) {
            const submitted = localSubmitDareDone(curr);
            return localVerifyDare(submitted, true);
          }
          return localDeclineDare(curr);
        });
      }, 1100);
      return () => window.clearTimeout(timer);
    }

    // Case 3: Normal Bot turn
    if (!dare && localEngine.currentTurnPlayerId === bot.id) {
      const timer = window.setTimeout(() => {
        setLocalEngine((curr) => {
          if (
            !curr ||
            curr.phase !== 'PLAYING' ||
            curr.activeDare ||
            curr.currentTurnPlayerId !== curr.players[1].id
          ) {
            return curr;
          }
          let working = curr;
          const botHand = working.players[1].hand;
          const top = working.discardPile[working.discardPile.length - 1] ?? null;

          // Call UNO most of the time when down to 2 cards
          if (botHand.length === 2 && Math.random() < 0.75) {
            working = localCallUno(working, working.players[1].id);
          }

          const playableCards = botHand.filter((c) =>
            isCardPlayable(c, top, working.activeColor)
          );

          if (playableCards.length > 0) {
            // Prefer non-wild cards first so bot saves wilds
            const nonWild = playableCards.find((c) => c.color !== 'wild');
            const chosen = nonWild ?? playableCards[0];
            const colorChoice =
              chosen.color === 'wild' ? pickBotColor(botHand) : undefined;
            return localPlayCard(
              working,
              working.players[1].id,
              chosen.id,
              colorChoice
            );
          }

          soundFX.drawCard();
          return localDrawCard(working, working.players[1].id);
        });
      }, 850);
      return () => window.clearTimeout(timer);
    }
  }, [localEngine]);

  // Bot turn automation when in Solo vs Bot RPS mode
  useEffect(() => {
    if (!rpsLocalEngine || rpsLocalEngine.mode !== 'bot') return;
    const bot = rpsLocalEngine.players[1];
    const dare = rpsLocalEngine.activeDare;

    if (
      dare &&
      dare.status === 'CHOOSING_DARE' &&
      dare.issuedByPlayerId === bot.id
    ) {
      const timer = window.setTimeout(() => {
        setRpsLocalEngine((curr) => {
          if (!curr || !curr.activeDare || curr.activeDare.status !== 'CHOOSING_DARE') {
            return curr;
          }
          const choice = curr.activeDare.dareOptions[0];
          return choice ? localRpsSelectDare(curr, { dareId: choice.id }) : curr;
        });
      }, 2150);
      return () => window.clearTimeout(timer);
    }

    if (
      dare &&
      dare.status === 'AWAITING_EXECUTION' &&
      dare.targetPlayerId === bot.id
    ) {
      const timer = window.setTimeout(() => {
        setRpsLocalEngine((curr) => {
          if (!curr || !curr.activeDare) return curr;
          const willDoIt = Math.random() < 0.8;
          if (willDoIt) {
            const submitted = localRpsSubmitDone(curr);
            return localRpsVerifyDare(submitted, true);
          }
          return localRpsDeclineDare(curr, 'Blushing way too hard right now!');
        });
      }, 1050);
      return () => window.clearTimeout(timer);
    }
  }, [rpsLocalEngine]);

  // Bot turn automation when in Solo vs Bot Love Chess mode
  useEffect(() => {
    if (!chessLocalEngine || chessLocalEngine.mode !== 'bot') return;
    const bot = chessLocalEngine.players[1];
    const dare = chessLocalEngine.activeDare;

    if (dare && dare.status === 'CHOOSING_DARE' && dare.issuedByPlayerId === bot.id) {
      const timer = window.setTimeout(() => {
        setChessLocalEngine((curr) => {
          if (!curr || !curr.activeDare || curr.activeDare.status !== 'CHOOSING_DARE') {
            return curr;
          }
          const choice = curr.activeDare.dareOptions[0];
          return choice ? localChessSelectDare(curr, { dareId: choice.id }) : curr;
        });
      }, 900);
      return () => window.clearTimeout(timer);
    }

    if (
      dare &&
      dare.status === 'AWAITING_EXECUTION' &&
      dare.targetPlayerId === bot.id
    ) {
      const timer = window.setTimeout(() => {
        setChessLocalEngine((curr) => {
          if (!curr || !curr.activeDare) return curr;
          if (Math.random() < 0.8) {
            return localChessVerifyDare(localChessSubmitDone(curr), true);
          }
          return localChessDeclineDare(curr, 'Too shy — I owe you a kiss!');
        });
      }, 1050);
      return () => window.clearTimeout(timer);
    }

    const botColor = chessLocalEngine.blackPlayerId === bot.id ? 'b' : 'w';
    if (
      !dare &&
      !chessLocalEngine.boardState.winnerColor &&
      chessLocalEngine.boardState.turn === botColor
    ) {
      const timer = window.setTimeout(() => {
        setChessLocalEngine((curr) => {
          if (!curr || curr.activeDare || curr.boardState.winnerColor) return curr;
          const curBotColor = curr.blackPlayerId === curr.players[1].id ? 'b' : 'w';
          if (curr.boardState.turn !== curBotColor) return curr;
          const move = pickBotChessMove(curr.boardState, curBotColor);
          if (!move) return curr;
          return localChessMove(curr, curr.players[1].id, move.from, move.to);
        });
      }, 700);
      return () => window.clearTimeout(timer);
    }
  }, [chessLocalEngine]);

  // Bot automation in Solo vs Bot Smash or Pass mode
  useEffect(() => {
    if (!smashPassLocalEngine || smashPassLocalEngine.mode !== 'bot') return;
    const bot = smashPassLocalEngine.players[1];
    const dare = smashPassLocalEngine.activeDare;

    if (dare && dare.status === 'CHOOSING_DARE' && dare.issuedByPlayerId === bot.id) {
      const timer = window.setTimeout(() => {
        setSmashPassLocalEngine((curr) => {
          if (!curr || !curr.activeDare || curr.activeDare.status !== 'CHOOSING_DARE') {
            return curr;
          }
          const choice = curr.activeDare.dareOptions[0];
          return choice ? localSmashPassSelectDare(curr, { dareId: choice.id }) : curr;
        });
      }, 900);
      return () => window.clearTimeout(timer);
    }

    if (
      dare &&
      dare.status === 'AWAITING_EXECUTION' &&
      dare.targetPlayerId === bot.id
    ) {
      const timer = window.setTimeout(() => {
        setSmashPassLocalEngine((curr) => {
          if (!curr || !curr.activeDare) return curr;
          if (Math.random() < 0.8) {
            return localSmashPassVerifyDare(localSmashPassSubmitDone(curr), true);
          }
          return localSmashPassDeclineDare(curr, 'Blushing way too hard right now!');
        });
      }, 1050);
      return () => window.clearTimeout(timer);
    }
  }, [smashPassLocalEngine]);

  // Bot automation in Solo vs Bot Know Your Partner mode
  useEffect(() => {
    if (!knowPartnerLocalEngine || knowPartnerLocalEngine.mode !== 'bot') return;
    const bot = knowPartnerLocalEngine.players[1];
    const dare = knowPartnerLocalEngine.activeDare;

    if (dare && dare.status === 'CHOOSING_DARE' && dare.issuedByPlayerId === bot.id) {
      const timer = window.setTimeout(() => {
        setKnowPartnerLocalEngine((curr) => {
          if (!curr || !curr.activeDare || curr.activeDare.status !== 'CHOOSING_DARE') {
            return curr;
          }
          const choice = curr.activeDare.dareOptions[0];
          return choice ? localKnowSelectDare(curr, { dareId: choice.id }) : curr;
        });
      }, 900);
      return () => window.clearTimeout(timer);
    }

    if (
      dare &&
      dare.status === 'AWAITING_EXECUTION' &&
      dare.targetPlayerId === bot.id
    ) {
      const timer = window.setTimeout(() => {
        setKnowPartnerLocalEngine((curr) => {
          if (!curr || !curr.activeDare) return curr;
          if (Math.random() < 0.8) {
            return localKnowVerifyDare(localKnowSubmitDone(curr), true);
          }
          return localKnowDeclineDare(curr, 'Saving this one for our next date!');
        });
      }, 1050);
      return () => window.clearTimeout(timer);
    }

    if (
      !dare &&
      knowPartnerLocalEngine.phase === 'GUESSING' &&
      knowPartnerLocalEngine.guesserPlayerId === bot.id
    ) {
      const timer = window.setTimeout(() => {
        setKnowPartnerLocalEngine((curr) => {
          if (
            !curr ||
            curr.phase !== 'GUESSING' ||
            curr.guesserPlayerId !== curr.players[1].id
          ) {
            return curr;
          }
          const shouldGuessRight = curr.truthAnswer && Math.random() < 0.55;
          const opts = curr.question.options;
          const guess = shouldGuessRight
            ? curr.truthAnswer!
            : opts[Math.floor(Math.random() * opts.length)];
          return localKnowGuess(curr, curr.players[1].id, guess);
        });
      }, 950);
      return () => window.clearTimeout(timer);
    }
  }, [knowPartnerLocalEngine]);

  // Action Handlers
  const handleCreateOnlineRoom = (playerName: string) => {
    setLocalEngine(null);
    setRpsLocalEngine(null);
    setChessLocalEngine(null);
    setSmashPassLocalEngine(null);
    setKnowPartnerLocalEngine(null);
    openSocketAndSend({
      type: 'CREATE_ROOM',
      playerName,
      playerToken,
      gameType,
      rpsEdition,
      vibe,
      longDistanceMode,
      customDares,
    });
  };

  const handleJoinOnlineRoom = (roomCode: string, playerName: string) => {
    if (!roomCode) {
      showError('Please enter a 6-character room code.');
      return;
    }
    setLocalEngine(null);
    setRpsLocalEngine(null);
    setChessLocalEngine(null);
    setSmashPassLocalEngine(null);
    setKnowPartnerLocalEngine(null);
    openSocketAndSend({
      type: 'JOIN_ROOM',
      roomCode,
      playerName,
      playerToken,
    });
  };

  const handleStartLocalGame = (
    mode: Extract<GameMode, 'pass_and_play' | 'bot'>,
    p1Name: string,
    p2Name: string
  ) => {
    activeOnlineCredsRef.current = null;
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    setOnlineState(null);
    setErrorMsg(null);
    setLocalEngine(null);
    setRpsLocalEngine(null);
    setChessLocalEngine(null);
    setSmashPassLocalEngine(null);
    setKnowPartnerLocalEngine(null);

    if (gameType === 'rps') {
      setRpsLocalEngine(
        initLocalRpsGame({
          mode,
          player1Name: p1Name,
          player2Name: p2Name,
          rpsEdition,
          longDistanceMode,
          customDares,
        })
      );
      return;
    }
    if (gameType === 'chess') {
      setChessLocalEngine(
        initLocalChessGame({
          mode,
          player1Name: p1Name,
          player2Name: p2Name,
          rpsEdition,
          longDistanceMode,
          customDares,
        })
      );
      return;
    }
    if (gameType === 'smash_pass') {
      setSmashPassLocalEngine(
        initLocalSmashPassGame({
          mode,
          player1Name: p1Name,
          player2Name: p2Name,
          rpsEdition,
          longDistanceMode,
          customDares,
        })
      );
      return;
    }
    if (gameType === 'know_partner') {
      setKnowPartnerLocalEngine(
        initLocalKnowPartnerGame({
          mode,
          player1Name: p1Name,
          player2Name: p2Name,
          rpsEdition,
          longDistanceMode,
          customDares,
        })
      );
      return;
    }
    setLocalEngine(
      initLocalGame({
        mode,
        player1Name: p1Name,
        player2Name: p2Name,
        vibe,
        longDistanceMode,
        customDares,
      })
    );
  };

  const handleLeaveTable = () => {
    activeOnlineCredsRef.current = null;
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    setOnlineState(null);
    setLocalEngine(null);
    setRpsLocalEngine(null);
    setChessLocalEngine(null);
    setSmashPassLocalEngine(null);
    setKnowPartnerLocalEngine(null);
    setErrorMsg(null);
  };

  const handleAddCustomDare = (
    text: string,
    dareVibe: DareVibe,
    kind: 'truth' | 'dare'
  ) => {
    const item: DarePrompt = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text,
      vibe: dareVibe,
      kind,
      longDistanceFriendly: true,
      isCustom: true,
    };
    const next = [item, ...customDares];
    setCustomDares(next);
    if (onlineState && onlineState.you.id === onlineState.hostId) {
      sendOnlineEvent({
        type: 'UPDATE_SETTINGS',
        gameType: onlineState.gameType,
        rpsEdition: onlineState.rpsEdition,
        vibe: onlineState.vibe,
        longDistanceMode: onlineState.longDistanceMode,
        customDares: next,
      });
    }
  };

  const handleRemoveCustomDare = (id: string) => {
    const next = customDares.filter((d) => d.id !== id);
    setCustomDares(next);
    if (onlineState && onlineState.you.id === onlineState.hostId) {
      sendOnlineEvent({
        type: 'UPDATE_SETTINGS',
        gameType: onlineState.gameType,
        rpsEdition: onlineState.rpsEdition,
        vibe: onlineState.vibe,
        longDistanceMode: onlineState.longDistanceMode,
        customDares: next,
      });
    }
  };

  const handleToggleSound = () => {
    const next = !soundMuted;
    soundFX.muted = next;
    setSoundMuted(next);
  };

  const handleToggleMusic = () => {
    setMusicOn((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MUSIC_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      if (next) {
        soundFX.startMusic();
      } else {
        soundFX.stopMusic();
      }
      return next;
    });
  };

  const handleCopyInviteTopBar = async () => {
    if (!activeGame) return;
    if (activeGame.mode === 'online') {
      const url = `${window.location.origin}/?room=${activeGame.roomCode}`;
      try {
        await navigator.clipboard.writeText(url);
        setInviteCopiedFeedback(true);
        setTimeout(() => setInviteCopiedFeedback(false), 2000);
      } catch {
        // Ignore clipboard errors
      }
    } else if (chessLocalEngine) {
      setChessLocalEngine(localChessNewGame(chessLocalEngine));
    } else if (smashPassLocalEngine) {
      setSmashPassLocalEngine(localSmashPassNext(smashPassLocalEngine));
    } else if (knowPartnerLocalEngine) {
      setKnowPartnerLocalEngine(localKnowNext(knowPartnerLocalEngine));
    } else if (rpsLocalEngine) {
      setRpsLocalEngine(localRpsNextThrow(rpsLocalEngine));
    } else if (localEngine) {
      setLocalEngine(dealNextLocalRound(localEngine));
    }
  };

  // TopBar Primary Action Config
  const topBarPrimaryLabel = activeGame
    ? activeGame.mode === 'online'
      ? inviteCopiedFeedback
        ? strings.linkCopied
        : `${strings.invite} (${activeGame.roomCode})`
      : activeGame.gameType === 'rps'
        ? 'Next Throw'
        : activeGame.gameType === 'chess'
          ? 'New Match'
          : activeGame.gameType === 'smash_pass'
            ? 'Next Card'
            : activeGame.gameType === 'know_partner'
              ? 'Next Question'
              : 'Redeal Round'
    : strings.quickSolo;

  const handleTopBarPrimary = () => {
    if (activeGame) {
      handleCopyInviteTopBar();
    } else {
      handleStartLocalGame('bot', 'You', 'Mochi');
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#140B10] text-[#FCF9F5]">
      <TopBar
        inGame={activeGame !== null}
        soundMuted={soundMuted}
        onToggleSound={handleToggleSound}
        musicOn={musicOn}
        onToggleMusic={handleToggleMusic}
        lang={lang}
        onChangeLang={setLang}
        strings={strings}
        onOpenRules={() => setRulesOpen(true)}
        onOpenDareLibrary={() => setDareLibraryOpen(true)}
        onLeaveTable={activeGame ? handleLeaveTable : undefined}
        onPrimaryAction={handleTopBarPrimary}
        primaryActionLabel={topBarPrimaryLabel}
      />

      {!activeGame && (
        <LandingMenu
          initialRoomCode={initialRoomParam}
          gameType={gameType}
          onChangeGameType={setGameType}
          rpsEdition={rpsEdition}
          onChangeRpsEdition={setRpsEdition}
          vibe={vibe}
          onChangeVibe={setVibe}
          longDistanceMode={longDistanceMode}
          onChangeLongDistance={setLongDistanceMode}
          customDares={customDares}
          onOpenDareLibrary={() => setDareLibraryOpen(true)}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          onStartLocalGame={handleStartLocalGame}
          errorMsg={errorMsg}
          connecting={connecting}
          lang={lang}
          onChangeLang={setLang}
          musicOn={musicOn}
          onToggleMusic={handleToggleMusic}
          strings={strings}
        />
      )}

      {activeGame && activeGame.phase === 'LOBBY' && (
        <LobbyRoom
          game={activeGame}
          liveVoice={liveVoice}
          strings={strings}
          onSendChat={(text, kind, extra) => {
            sendOnlineEvent({
              type: 'SEND_CHAT',
              text,
              kind,
              emoji: extra?.emoji,
              audioDataUrl: extra?.audioDataUrl,
              audioDurationSec: extra?.audioDurationSec,
            });
          }}
          onUpdateSettings={(nextVibe, nextLd, nextGameType, nextRpsEdition) => {
            setVibe(nextVibe);
            setLongDistanceMode(nextLd);
            setGameType(nextGameType);
            setRpsEdition(nextRpsEdition);
            sendOnlineEvent({
              type: 'UPDATE_SETTINGS',
              gameType: nextGameType,
              rpsEdition: nextRpsEdition,
              vibe: nextVibe,
              longDistanceMode: nextLd,
              customDares,
            });
          }}
          onStartGame={() => sendOnlineEvent({ type: 'START_GAME' })}
          onOpenDareLibrary={() => setDareLibraryOpen(true)}
        />
      )}

      {activeGame &&
        activeGame.gameType === 'rps' &&
        (activeGame.phase === 'PLAYING' || activeGame.phase === 'ROUND_OVER') && (
          <RpsTable
            game={activeGame}
            needsPrivacyCurtain={rpsLocalEngine?.needsPrivacyCurtain ?? false}
            onRevealPrivacyCurtain={() =>
              setRpsLocalEngine((curr) =>
                curr ? { ...curr, needsPrivacyCurtain: false } : curr
              )
            }
            onPickChoice={(choice) => {
              soundFX.playCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'RPS_PICK', choice });
              } else if (rpsLocalEngine) {
                setRpsLocalEngine((curr) =>
                  curr
                    ? localRpsPick(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        choice
                      )
                    : curr
                );
              }
            }}
            onNextThrow={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'RPS_NEXT_THROW' });
              } else if (rpsLocalEngine) {
                setRpsLocalEngine((curr) =>
                  curr ? localRpsNextThrow(curr) : curr
                );
              }
            }}
            onSelectDare={(params) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SELECT_DARE', ...params });
              } else if (rpsLocalEngine) {
                setRpsLocalEngine((curr) =>
                  curr ? localRpsSelectDare(curr, params) : curr
                );
              }
            }}
            onShuffleDareOptions={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SHUFFLE_DARE_OPTIONS' });
              } else if (rpsLocalEngine) {
                setRpsLocalEngine((curr) =>
                  curr ? localRpsShuffleDares(curr) : curr
                );
              }
            }}
            onSubmitDareDone={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SUBMIT_DARE_DONE' });
              } else if (rpsLocalEngine) {
                setRpsLocalEngine((curr) =>
                  curr ? localRpsSubmitDone(curr) : curr
                );
              }
            }}
            onDeclineDare={(reason) => {
              soundFX.drawCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'DECLINE_DARE', reason });
              } else if (rpsLocalEngine) {
                setRpsLocalEngine((curr) =>
                  curr ? localRpsDeclineDare(curr, reason) : curr
                );
              }
            }}
            onVerifyDare={(approved) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'VERIFY_DARE', approved });
              } else if (rpsLocalEngine) {
                setRpsLocalEngine((curr) =>
                  curr ? localRpsVerifyDare(curr, approved) : curr
                );
              }
            }}
            onSendChat={(text, kind, extra) => {
              if (onlineState) {
                sendOnlineEvent({
                  type: 'SEND_CHAT',
                  text,
                  kind,
                  emoji: extra?.emoji,
                  audioDataUrl: extra?.audioDataUrl,
                  audioDurationSec: extra?.audioDurationSec,
                });
              } else if (rpsLocalEngine) {
                setRpsLocalEngine((curr) =>
                  curr
                    ? localRpsAddChat(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        text,
                        kind,
                        extra?.audioDataUrl,
                        extra?.audioDurationSec,
                        extra?.emoji
                      )
                    : curr
                );
              }
            }}
            liveVoice={liveVoice}
            onLeaveTable={handleLeaveTable}
            errorMsg={errorMsg}
          />
        )}

      {activeGame &&
        activeGame.gameType === 'chess' &&
        (activeGame.phase === 'PLAYING' || activeGame.phase === 'ROUND_OVER') && (
          <ChessTable
            game={activeGame}
            liveVoice={liveVoice}
            onMovePiece={(from, to) => {
              soundFX.playCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'CHESS_MOVE', from, to });
              } else if (chessLocalEngine) {
                setChessLocalEngine((curr) =>
                  curr
                    ? localChessMove(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        from,
                        to
                      )
                    : curr
                );
              }
            }}
            onNewGame={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'CHESS_NEW_GAME' });
              } else if (chessLocalEngine) {
                setChessLocalEngine((curr) =>
                  curr ? localChessNewGame(curr) : curr
                );
              }
            }}
            onSelectDare={(params) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SELECT_DARE', ...params });
              } else if (chessLocalEngine) {
                setChessLocalEngine((curr) =>
                  curr ? localChessSelectDare(curr, params) : curr
                );
              }
            }}
            onShuffleDareOptions={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SHUFFLE_DARE_OPTIONS' });
              } else if (chessLocalEngine) {
                setChessLocalEngine((curr) =>
                  curr ? localChessShuffleDares(curr) : curr
                );
              }
            }}
            onSubmitDareDone={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SUBMIT_DARE_DONE' });
              } else if (chessLocalEngine) {
                setChessLocalEngine((curr) =>
                  curr ? localChessSubmitDone(curr) : curr
                );
              }
            }}
            onDeclineDare={(reason) => {
              soundFX.drawCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'DECLINE_DARE', reason });
              } else if (chessLocalEngine) {
                setChessLocalEngine((curr) =>
                  curr ? localChessDeclineDare(curr, reason) : curr
                );
              }
            }}
            onVerifyDare={(approved) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'VERIFY_DARE', approved });
              } else if (chessLocalEngine) {
                setChessLocalEngine((curr) =>
                  curr ? localChessVerifyDare(curr, approved) : curr
                );
              }
            }}
            onSendChat={(text, kind, extra) => {
              if (onlineState) {
                sendOnlineEvent({
                  type: 'SEND_CHAT',
                  text,
                  kind,
                  emoji: extra?.emoji,
                  audioDataUrl: extra?.audioDataUrl,
                  audioDurationSec: extra?.audioDurationSec,
                });
              } else if (chessLocalEngine) {
                setChessLocalEngine((curr) =>
                  curr
                    ? localChessAddChat(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        text,
                        kind,
                        extra?.audioDataUrl,
                        extra?.audioDurationSec,
                        extra?.emoji
                      )
                    : curr
                );
              }
            }}
            errorMsg={errorMsg}
          />
        )}

      {activeGame &&
        activeGame.gameType === 'smash_pass' &&
        (activeGame.phase === 'PLAYING' || activeGame.phase === 'ROUND_OVER') && (
          <SmashPassTable
            game={activeGame}
            liveVoice={liveVoice}
            needsPrivacyCurtain={
              smashPassLocalEngine?.needsPrivacyCurtain ?? false
            }
            onRevealPrivacyCurtain={() =>
              setSmashPassLocalEngine((curr) =>
                curr ? { ...curr, needsPrivacyCurtain: false } : curr
              )
            }
            onPick={(pick) => {
              soundFX.playCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'SMASH_PASS_PICK', pick });
              } else if (smashPassLocalEngine) {
                setSmashPassLocalEngine((curr) =>
                  curr
                    ? localSmashPassPick(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        pick
                      )
                    : curr
                );
              }
            }}
            onNextCard={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SMASH_PASS_NEXT' });
              } else if (smashPassLocalEngine) {
                setSmashPassLocalEngine((curr) =>
                  curr ? localSmashPassNext(curr) : curr
                );
              }
            }}
            onLaunchDare={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SMASH_PASS_DARE' });
              } else if (smashPassLocalEngine) {
                setSmashPassLocalEngine((curr) =>
                  curr
                    ? localSmashPassLaunchDare(
                        curr,
                        curr.players[curr.activeViewerIndex].id
                      )
                    : curr
                );
              }
            }}
            onSelectDare={(params) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SELECT_DARE', ...params });
              } else if (smashPassLocalEngine) {
                setSmashPassLocalEngine((curr) =>
                  curr ? localSmashPassSelectDare(curr, params) : curr
                );
              }
            }}
            onShuffleDareOptions={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SHUFFLE_DARE_OPTIONS' });
              } else if (smashPassLocalEngine) {
                setSmashPassLocalEngine((curr) =>
                  curr ? localSmashPassShuffleDares(curr) : curr
                );
              }
            }}
            onSubmitDareDone={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SUBMIT_DARE_DONE' });
              } else if (smashPassLocalEngine) {
                setSmashPassLocalEngine((curr) =>
                  curr ? localSmashPassSubmitDone(curr) : curr
                );
              }
            }}
            onDeclineDare={(reason) => {
              soundFX.drawCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'DECLINE_DARE', reason });
              } else if (smashPassLocalEngine) {
                setSmashPassLocalEngine((curr) =>
                  curr ? localSmashPassDeclineDare(curr, reason) : curr
                );
              }
            }}
            onVerifyDare={(approved) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'VERIFY_DARE', approved });
              } else if (smashPassLocalEngine) {
                setSmashPassLocalEngine((curr) =>
                  curr ? localSmashPassVerifyDare(curr, approved) : curr
                );
              }
            }}
            onSendChat={(text, kind, extra) => {
              if (onlineState) {
                sendOnlineEvent({
                  type: 'SEND_CHAT',
                  text,
                  kind,
                  emoji: extra?.emoji,
                  audioDataUrl: extra?.audioDataUrl,
                  audioDurationSec: extra?.audioDurationSec,
                });
              } else if (smashPassLocalEngine) {
                setSmashPassLocalEngine((curr) =>
                  curr
                    ? localSmashPassAddChat(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        text,
                        kind,
                        extra?.audioDataUrl,
                        extra?.audioDurationSec,
                        extra?.emoji
                      )
                    : curr
                );
              }
            }}
            errorMsg={errorMsg}
          />
        )}

      {activeGame &&
        activeGame.gameType === 'know_partner' &&
        (activeGame.phase === 'PLAYING' || activeGame.phase === 'ROUND_OVER') && (
          <KnowPartnerTable
            game={activeGame}
            liveVoice={liveVoice}
            needsPrivacyCurtain={
              knowPartnerLocalEngine?.needsPrivacyCurtain ?? false
            }
            onRevealPrivacyCurtain={() =>
              setKnowPartnerLocalEngine((curr) =>
                curr ? { ...curr, needsPrivacyCurtain: false } : curr
              )
            }
            onSetTruthAnswer={(answer) => {
              soundFX.playCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'KNOW_SET_ANSWER', answer });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr
                    ? localKnowSetAnswer(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        answer
                      )
                    : curr
                );
              }
            }}
            onSubmitGuess={(guess) => {
              soundFX.playCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'KNOW_GUESS', guess });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr
                    ? localKnowGuess(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        guess
                      )
                    : curr
                );
              }
            }}
            onNextQuestion={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'KNOW_NEXT' });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr ? localKnowNext(curr) : curr
                );
              }
            }}
            onSendDare={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'KNOW_SEND_DARE' });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr ? localKnowLaunchDare(curr) : curr
                );
              }
            }}
            onSelectDare={(params) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SELECT_DARE', ...params });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr ? localKnowSelectDare(curr, params) : curr
                );
              }
            }}
            onShuffleDareOptions={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SHUFFLE_DARE_OPTIONS' });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr ? localKnowShuffleDares(curr) : curr
                );
              }
            }}
            onSubmitDareDone={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SUBMIT_DARE_DONE' });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr ? localKnowSubmitDone(curr) : curr
                );
              }
            }}
            onDeclineDare={(reason) => {
              soundFX.drawCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'DECLINE_DARE', reason });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr ? localKnowDeclineDare(curr, reason) : curr
                );
              }
            }}
            onVerifyDare={(approved) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'VERIFY_DARE', approved });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr ? localKnowVerifyDare(curr, approved) : curr
                );
              }
            }}
            onSendChat={(text, kind, extra) => {
              if (onlineState) {
                sendOnlineEvent({
                  type: 'SEND_CHAT',
                  text,
                  kind,
                  emoji: extra?.emoji,
                  audioDataUrl: extra?.audioDataUrl,
                  audioDurationSec: extra?.audioDurationSec,
                });
              } else if (knowPartnerLocalEngine) {
                setKnowPartnerLocalEngine((curr) =>
                  curr
                    ? localKnowAddChat(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        text,
                        kind,
                        extra?.audioDataUrl,
                        extra?.audioDurationSec,
                        extra?.emoji
                      )
                    : curr
                );
              }
            }}
            errorMsg={errorMsg}
          />
        )}

      {activeGame &&
        activeGame.gameType === 'uno' &&
        (activeGame.phase === 'PLAYING' || activeGame.phase === 'ROUND_OVER') && (
          <GameTable
            game={activeGame}
            liveVoice={liveVoice}
            needsPrivacyCurtain={localEngine?.needsPrivacyCurtain ?? false}
            onRevealPrivacyCurtain={() =>
              setLocalEngine((curr) =>
                curr ? { ...curr, needsPrivacyCurtain: false } : curr
              )
            }
            onPlayCard={(cardId, chosenColor?: ActiveColor) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'PLAY_CARD', cardId, chosenColor });
              } else if (localEngine) {
                setLocalEngine((curr) =>
                  curr
                    ? localPlayCard(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        cardId,
                        chosenColor
                      )
                    : curr
                );
              }
            }}
            onDrawCard={() => {
              soundFX.drawCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'DRAW_CARD' });
              } else if (localEngine) {
                setLocalEngine((curr) =>
                  curr
                    ? localDrawCard(curr, curr.players[curr.activeViewerIndex].id)
                    : curr
                );
              }
            }}
            onCallUno={() => {
              soundFX.unoCall();
              if (onlineState) {
                sendOnlineEvent({ type: 'CALL_UNO' });
              } else if (localEngine) {
                setLocalEngine((curr) =>
                  curr
                    ? localCallUno(curr, curr.players[curr.activeViewerIndex].id)
                    : curr
                );
              }
            }}
            onCatchUno={() => {
              soundFX.unoCall();
              if (onlineState) {
                sendOnlineEvent({ type: 'CATCH_UNO' });
              } else if (localEngine) {
                setLocalEngine((curr) =>
                  curr
                    ? localCatchUno(curr, curr.players[curr.activeViewerIndex].id)
                    : curr
                );
              }
            }}
            onSelectDare={(params) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SELECT_DARE', ...params });
              } else if (localEngine) {
                setLocalEngine((curr) => (curr ? localSelectDare(curr, params) : curr));
              }
            }}
            onShuffleDareOptions={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SHUFFLE_DARE_OPTIONS' });
              } else if (localEngine) {
                setLocalEngine((curr) => (curr ? localShuffleDares(curr) : curr));
              }
            }}
            onSubmitDareDone={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'SUBMIT_DARE_DONE' });
              } else if (localEngine) {
                setLocalEngine((curr) => (curr ? localSubmitDareDone(curr) : curr));
              }
            }}
            onDeclineDare={(reason) => {
              soundFX.drawCard();
              if (onlineState) {
                sendOnlineEvent({ type: 'DECLINE_DARE', reason });
              } else if (localEngine) {
                setLocalEngine((curr) =>
                  curr ? localDeclineDare(curr, reason) : curr
                );
              }
            }}
            onVerifyDare={(approved) => {
              if (onlineState) {
                sendOnlineEvent({ type: 'VERIFY_DARE', approved });
              } else if (localEngine) {
                setLocalEngine((curr) =>
                  curr ? localVerifyDare(curr, approved) : curr
                );
              }
            }}
            onSendChat={(text, kind, extra) => {
              if (onlineState) {
                sendOnlineEvent({
                  type: 'SEND_CHAT',
                  text,
                  kind,
                  emoji: extra?.emoji,
                  audioDataUrl: extra?.audioDataUrl,
                  audioDurationSec: extra?.audioDurationSec,
                });
              } else if (localEngine) {
                setLocalEngine((curr) =>
                  curr
                    ? localAddChat(
                        curr,
                        curr.players[curr.activeViewerIndex].id,
                        text,
                        kind,
                        extra?.audioDataUrl,
                        extra?.audioDurationSec,
                        extra?.emoji
                      )
                    : curr
                );
              }
            }}
            onNextRound={() => {
              if (onlineState) {
                sendOnlineEvent({ type: 'NEXT_ROUND' });
              } else if (localEngine) {
                setLocalEngine((curr) => (curr ? dealNextLocalRound(curr) : curr));
              }
            }}
            onLeaveTable={handleLeaveTable}
            errorMsg={errorMsg}
          />
        )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <DareLibraryModal
        open={dareLibraryOpen}
        onClose={() => setDareLibraryOpen(false)}
        vibe={activeGame?.vibe ?? vibe}
        longDistanceMode={activeGame?.longDistanceMode ?? longDistanceMode}
        customDares={activeGame?.customDares ?? customDares}
        onAddCustomDare={handleAddCustomDare}
        onRemoveCustomDare={handleRemoveCustomDare}
        canEditCustom={!activeGame || activeGame.you.id === activeGame.hostId}
      />
      </div>
    </MotionConfig>
  );
}
