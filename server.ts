import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  addChatAction,
  buildClientView,
  callUnoAction,
  catchUnoAction,
  chessMoveAction,
  chessNewGameAction,
  createOnlineRoom,
  declineDareAction,
  drawCardAction,
  getRoom,
  joinOrReconnectRoom,
  knowGuessAction,
  knowNextAction,
  knowSendDareAction,
  knowSetAnswerAction,
  markPlayerDisconnected,
  playCard,
  rpsNextThrowAction,
  rpsPickAction,
  selectDareAction,
  shuffleDareOptionsAction,
  smashPassDareAction,
  smashPassNextAction,
  smashPassPickAction,
  startGame,
  startNextRound,
  submitDareDoneAction,
  updateRoomSettings,
  verifyDareAction,
} from './src/server/gameEngine';
import type { ClientToServerEvent, ServerToClientEvent } from './src/shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface SocketSession {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const sessions = new Set<SocketSession>();

  const sendToSocket = (ws: WebSocket, payload: ServerToClientEvent) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcastRoom = (roomCode: string) => {
    const room = getRoom(roomCode);
    if (!room) return;
    for (const s of sessions) {
      if (s.roomCode === roomCode && s.playerId) {
        sendToSocket(s.ws, {
          type: 'STATE_SYNC',
          state: buildClientView(room, s.playerId),
        });
      }
    }
  };

  wss.on('connection', (ws) => {
    const session: SocketSession = { ws, roomCode: null, playerId: null };
    sessions.add(session);

    ws.on('message', (raw) => {
      let msg: ClientToServerEvent;
      try {
        msg = JSON.parse(raw.toString()) as ClientToServerEvent;
      } catch {
        sendToSocket(ws, { type: 'ERROR', message: 'Invalid message payload.' });
        return;
      }

      if (msg.type === 'CREATE_ROOM') {
        const { room, playerId } = createOnlineRoom({
          playerName: msg.playerName,
          playerToken: msg.playerToken,
          gameType: msg.gameType,
          rpsEdition: msg.rpsEdition,
          vibe: msg.vibe,
          longDistanceMode: msg.longDistanceMode,
          customDares: msg.customDares ?? [],
        });
        session.roomCode = room.roomCode;
        session.playerId = playerId;
        broadcastRoom(room.roomCode);
        return;
      }

      if (msg.type === 'JOIN_ROOM') {
        const res = joinOrReconnectRoom({
          roomCode: msg.roomCode,
          playerName: msg.playerName,
          playerToken: msg.playerToken,
        });
        if ('error' in res) {
          sendToSocket(ws, { type: 'ERROR', message: res.error });
          return;
        }
        session.roomCode = res.room.roomCode;
        session.playerId = res.playerId;
        broadcastRoom(res.room.roomCode);
        return;
      }

      if (!session.roomCode || !session.playerId) {
        sendToSocket(ws, {
          type: 'ERROR',
          message: 'Please create or join a room first.',
        });
        return;
      }

      const room = getRoom(session.roomCode);
      if (!room) {
        sendToSocket(ws, {
          type: 'ERROR',
          message: 'This table session has expired.',
        });
        return;
      }

      let result: { error?: string } = {};

      switch (msg.type) {
        case 'UPDATE_SETTINGS':
          result = updateRoomSettings(room, session.playerId, {
            gameType: msg.gameType,
            rpsEdition: msg.rpsEdition,
            vibe: msg.vibe,
            longDistanceMode: msg.longDistanceMode,
            customDares: msg.customDares,
          });
          break;
        case 'START_GAME':
          result = startGame(room, session.playerId);
          break;
        case 'NEXT_ROUND':
          result = startNextRound(room, session.playerId);
          break;
        case 'RPS_PICK':
          result = rpsPickAction(room, session.playerId, msg.choice);
          break;
        case 'RPS_NEXT_THROW':
          result = rpsNextThrowAction(room);
          break;
        case 'CHESS_MOVE':
          result = chessMoveAction(room, session.playerId, msg.from, msg.to);
          break;
        case 'CHESS_NEW_GAME':
          result = chessNewGameAction(room);
          break;
        case 'SMASH_PASS_PICK':
          result = smashPassPickAction(room, session.playerId, msg.pick);
          break;
        case 'SMASH_PASS_NEXT':
          result = smashPassNextAction(room);
          break;
        case 'SMASH_PASS_DARE':
          result = smashPassDareAction(room, session.playerId);
          break;
        case 'KNOW_SET_ANSWER':
          result = knowSetAnswerAction(room, session.playerId, msg.answer);
          break;
        case 'KNOW_GUESS':
          result = knowGuessAction(room, session.playerId, msg.guess);
          break;
        case 'KNOW_NEXT':
          result = knowNextAction(room);
          break;
        case 'KNOW_SEND_DARE':
          result = knowSendDareAction(room, session.playerId);
          break;
        case 'PLAY_CARD':
          result = playCard(room, session.playerId, msg.cardId, msg.chosenColor);
          break;
        case 'DRAW_CARD':
          result = drawCardAction(room, session.playerId);
          break;
        case 'CALL_UNO':
          result = callUnoAction(room, session.playerId);
          break;
        case 'CATCH_UNO':
          result = catchUnoAction(room, session.playerId);
          break;
        case 'SHUFFLE_DARE_OPTIONS':
          result = shuffleDareOptionsAction(room, session.playerId);
          break;
        case 'SELECT_DARE':
          result = selectDareAction(room, session.playerId, {
            dareId: msg.dareId,
            customText: msg.customText,
          });
          break;
        case 'SUBMIT_DARE_DONE':
          result = submitDareDoneAction(room, session.playerId);
          break;
        case 'DECLINE_DARE':
          result = declineDareAction(room, session.playerId, msg.reason);
          break;
        case 'VERIFY_DARE':
          result = verifyDareAction(room, session.playerId, msg.approved);
          break;
        case 'SEND_CHAT':
          result = addChatAction(
            room,
            session.playerId,
            msg.text,
            msg.kind,
            msg.audioDataUrl,
            msg.audioDurationSec,
            msg.emoji
          );
          break;
        case 'VOICE_SIGNAL': {
          const sender = room.players.find((p) => p.id === session.playerId);
          for (const s of sessions) {
            if (
              s.roomCode === room.roomCode &&
              s.playerId &&
              s.playerId !== session.playerId
            ) {
              sendToSocket(s.ws, {
                type: 'VOICE_SIGNAL',
                fromPlayerId: session.playerId,
                fromName: sender?.name ?? 'Partner',
                payload: msg.payload,
              });
            }
          }
          return;
        }
      }

      if (result.error) {
        sendToSocket(ws, { type: 'ERROR', message: result.error });
      } else {
        broadcastRoom(room.roomCode);
      }
    });

    ws.on('close', () => {
      sessions.delete(session);
      if (session.roomCode && session.playerId) {
        // Only mark disconnected if no other active socket holds this playerId
        const stillOnline = Array.from(sessions).some(
          (s) => s.roomCode === session.roomCode && s.playerId === session.playerId
        );
        if (!stillOnline) {
          const updated = markPlayerDisconnected(session.roomCode, session.playerId);
          if (updated) {
            const leaver = updated.players.find((p) => p.id === session.playerId);
            for (const s of sessions) {
              if (
                s.roomCode === updated.roomCode &&
                s.playerId &&
                s.playerId !== session.playerId
              ) {
                sendToSocket(s.ws, {
                  type: 'VOICE_SIGNAL',
                  fromPlayerId: session.playerId,
                  fromName: leaver?.name ?? 'Partner',
                  payload: { kind: 'leave' },
                });
              }
            }
            broadcastRoom(updated.roomCode);
          }
        }
      }
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Soulbett listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
