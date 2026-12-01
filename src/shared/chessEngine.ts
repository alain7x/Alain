import type {
  ChessCastlingRights,
  ChessColor,
  ChessMoveRecord,
  ChessPiece,
  ChessPieceType,
} from './types';

export interface ChessBoardState {
  board: (ChessPiece | null)[][];
  turn: ChessColor;
  castling: ChessCastlingRights;
  enPassantTarget: string | null;
  inCheckColor: ChessColor | null;
  winnerColor: ChessColor | 'draw' | null;
  capturedByWhite: ChessPieceType[];
  capturedByBlack: ChessPieceType[];
  lastMove: ChessMoveRecord | null;
  moveCount: number;
}

const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

export const CHESS_PIECE_NAMES: Record<ChessPieceType, string> = {
  p: 'Pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

export function coordToSquare(row: number, col: number): string {
  const file = String.fromCharCode(97 + col);
  const rank = String(8 - row);
  return `${file}${rank}`;
}

export function squareToCoord(sq: string): { row: number; col: number } | null {
  if (!/^[a-h][1-8]$/.test(sq)) return null;
  const col = sq.charCodeAt(0) - 97;
  const row = 8 - Number(sq[1]);
  return { row, col };
}

export function createInitialChessBoardState(): ChessBoardState {
  const backRank: ChessPieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: (ChessPiece | null)[][] = Array.from({ length: 8 }, () =>
    Array<ChessPiece | null>(8).fill(null)
  );

  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: backRank[col], color: 'b' };
    board[1][col] = { type: 'p', color: 'b' };
    board[6][col] = { type: 'p', color: 'w' };
    board[7][col] = { type: backRank[col], color: 'w' };
  }

  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassantTarget: null,
    inCheckColor: null,
    winnerColor: null,
    capturedByWhite: [],
    capturedByBlack: [],
    lastMove: null,
    moveCount: 0,
  };
}

function cloneBoard(board: (ChessPiece | null)[][]): (ChessPiece | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function findKing(
  board: (ChessPiece | null)[][],
  color: ChessColor
): { row: number; col: number } | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type === 'k' && p.color === color) {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function isSquareAttacked(
  board: (ChessPiece | null)[][],
  targetRow: number,
  targetCol: number,
  byColor: ChessColor
): boolean {
  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = targetRow + pawnDir;
    const pc = targetCol + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = targetRow + dr;
    const nc = targetCol + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // Orthogonal (rook / queen)
  const orthoDirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of orthoDirs) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Diagonal (bishop / queen)
  const diagDirs = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const [dr, dc] of diagDirs) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // King adjacency
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetRow + dr;
      const kc = targetCol + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  return false;
}

export function isKingInCheck(
  board: (ChessPiece | null)[][],
  color: ChessColor
): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  const enemy: ChessColor = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, king.row, king.col, enemy);
}

interface CandidateMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
}

function getPseudoMovesForSquare(
  board: (ChessPiece | null)[][],
  row: number,
  col: number,
  castling: ChessCastlingRights,
  enPassantTarget: string | null
): CandidateMove[] {
  const piece = board[row][col];
  if (!piece) return [];

  const moves: CandidateMove[] = [];
  const enemy: ChessColor = piece.color === 'w' ? 'b' : 'w';

  const pushIfValid = (tr: number, tc: number) => {
    if (!inBounds(tr, tc)) return;
    const target = board[tr][tc];
    if (!target || target.color === enemy) {
      moves.push({ fromRow: row, fromCol: col, toRow: tr, toCol: tc });
    }
  };

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const r1 = row + dir;
    if (inBounds(r1, col) && !board[r1][col]) {
      moves.push({ fromRow: row, fromCol: col, toRow: r1, toCol: col });
      const r2 = row + dir * 2;
      if (row === startRow && inBounds(r2, col) && !board[r2][col]) {
        moves.push({ fromRow: row, fromCol: col, toRow: r2, toCol: col });
      }
    }
    for (const dc of [-1, 1]) {
      const cr = row + dir;
      const cc = col + dc;
      if (!inBounds(cr, cc)) continue;
      const target = board[cr][cc];
      if (target && target.color === enemy) {
        moves.push({ fromRow: row, fromCol: col, toRow: cr, toCol: cc });
      } else if (enPassantTarget && coordToSquare(cr, cc) === enPassantTarget) {
        moves.push({ fromRow: row, fromCol: col, toRow: cr, toCol: cc });
      }
    }
    return moves;
  }

  if (piece.type === 'n') {
    for (const [dr, dc] of [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ]) {
      pushIfValid(row + dr, col + dc);
    }
    return moves;
  }

  if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
    const dirs: [number, number][] = [];
    if (piece.type === 'b' || piece.type === 'q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (piece.type === 'r' || piece.type === 'q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    for (const [dr, dc] of dirs) {
      let r = row + dr;
      let c = col + dc;
      while (inBounds(r, c)) {
        const target = board[r][c];
        if (!target) {
          moves.push({ fromRow: row, fromCol: col, toRow: r, toCol: c });
        } else {
          if (target.color === enemy) {
            moves.push({ fromRow: row, fromCol: col, toRow: r, toCol: c });
          }
          break;
        }
        r += dr;
        c += dc;
      }
    }
    return moves;
  }

  if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        pushIfValid(row + dr, col + dc);
      }
    }

    // Castling
    const homeRow = piece.color === 'w' ? 7 : 0;
    if (row === homeRow && col === 4 && !isKingInCheck(board, piece.color)) {
      const canK = piece.color === 'w' ? castling.wK : castling.bK;
      const canQ = piece.color === 'w' ? castling.wQ : castling.bQ;
      if (
        canK &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        board[homeRow][7]?.type === 'r' &&
        board[homeRow][7]?.color === piece.color &&
        !isSquareAttacked(board, homeRow, 5, enemy) &&
        !isSquareAttacked(board, homeRow, 6, enemy)
      ) {
        moves.push({ fromRow: homeRow, fromCol: 4, toRow: homeRow, toCol: 6 });
      }
      if (
        canQ &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        board[homeRow][0]?.type === 'r' &&
        board[homeRow][0]?.color === piece.color &&
        !isSquareAttacked(board, homeRow, 3, enemy) &&
        !isSquareAttacked(board, homeRow, 2, enemy)
      ) {
        moves.push({ fromRow: homeRow, fromCol: 4, toRow: homeRow, toCol: 2 });
      }
    }
  }

  return moves;
}

function simulateMoveOnBoard(
  board: (ChessPiece | null)[][],
  move: CandidateMove,
  enPassantTarget: string | null
): {
  nextBoard: (ChessPiece | null)[][];
  captured: ChessPieceType | undefined;
  promotion: ChessPieceType | undefined;
} {
  const nextBoard = cloneBoard(board);
  const moving = nextBoard[move.fromRow][move.fromCol]!;
  let captured = nextBoard[move.toRow][move.toCol]?.type;
  let promotion: ChessPieceType | undefined;

  // En passant capture
  if (
    moving.type === 'p' &&
    enPassantTarget &&
    coordToSquare(move.toRow, move.toCol) === enPassantTarget &&
    !captured
  ) {
    const capRow = moving.color === 'w' ? move.toRow + 1 : move.toRow - 1;
    captured = nextBoard[capRow][move.toCol]?.type;
    nextBoard[capRow][move.toCol] = null;
  }

  // Castling rook move
  if (moving.type === 'k' && Math.abs(move.toCol - move.fromCol) === 2) {
    const homeRow = move.fromRow;
    if (move.toCol === 6) {
      nextBoard[homeRow][5] = nextBoard[homeRow][7];
      nextBoard[homeRow][7] = null;
    } else if (move.toCol === 2) {
      nextBoard[homeRow][3] = nextBoard[homeRow][0];
      nextBoard[homeRow][0] = null;
    }
  }

  nextBoard[move.fromRow][move.fromCol] = null;
  // Auto-promote pawns to Queen for crisp casual play
  if (moving.type === 'p' && (move.toRow === 0 || move.toRow === 7)) {
    promotion = 'q';
    nextBoard[move.toRow][move.toCol] = { type: 'q', color: moving.color };
  } else {
    nextBoard[move.toRow][move.toCol] = { ...moving };
  }

  return { nextBoard, captured, promotion };
}

export function getLegalDestinations(
  state: ChessBoardState,
  fromSquare: string
): string[] {
  if (state.winnerColor) return [];
  const coord = squareToCoord(fromSquare);
  if (!coord) return [];
  const piece = state.board[coord.row][coord.col];
  if (!piece || piece.color !== state.turn) return [];

  const pseudo = getPseudoMovesForSquare(
    state.board,
    coord.row,
    coord.col,
    state.castling,
    state.enPassantTarget
  );

  const legal: string[] = [];
  for (const m of pseudo) {
    const { nextBoard } = simulateMoveOnBoard(
      state.board,
      m,
      state.enPassantTarget
    );
    if (!isKingInCheck(nextBoard, piece.color)) {
      legal.push(coordToSquare(m.toRow, m.toCol));
    }
  }
  return legal;
}

export function getAllLegalMoves(
  state: ChessBoardState,
  color: ChessColor
): Array<{ from: string; to: string }> {
  const result: Array<{ from: string; to: string }> = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.color !== color) continue;
      const from = coordToSquare(r, c);
      const pseudo = getPseudoMovesForSquare(
        state.board,
        r,
        c,
        state.castling,
        state.enPassantTarget
      );
      for (const m of pseudo) {
        const { nextBoard } = simulateMoveOnBoard(
          state.board,
          m,
          state.enPassantTarget
        );
        if (!isKingInCheck(nextBoard, color)) {
          result.push({ from, to: coordToSquare(m.toRow, m.toCol) });
        }
      }
    }
  }
  return result;
}

export function applyChessMove(
  state: ChessBoardState,
  fromSquare: string,
  toSquare: string
):
  | {
      nextState: ChessBoardState;
      capturedPiece: ChessPieceType | undefined;
    }
  | { error: string } {
  if (state.winnerColor) {
    return { error: 'This chess game is already over.' };
  }
  const from = squareToCoord(fromSquare);
  const to = squareToCoord(toSquare);
  if (!from || !to) {
    return { error: 'Invalid chess square.' };
  }
  const moving = state.board[from.row][from.col];
  if (!moving || moving.color !== state.turn) {
    return { error: 'Select one of your active pieces.' };
  }

  const legalTos = getLegalDestinations(state, fromSquare);
  if (!legalTos.includes(toSquare)) {
    return { error: 'That chess move is not legal.' };
  }

  const { nextBoard, captured, promotion } = simulateMoveOnBoard(
    state.board,
    { fromRow: from.row, fromCol: from.col, toRow: to.row, toCol: to.col },
    state.enPassantTarget
  );

  // Update castling rights
  const castling: ChessCastlingRights = { ...state.castling };
  if (moving.type === 'k') {
    if (moving.color === 'w') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (moving.type === 'r') {
    if (from.row === 7 && from.col === 0) castling.wQ = false;
    if (from.row === 7 && from.col === 7) castling.wK = false;
    if (from.row === 0 && from.col === 0) castling.bQ = false;
    if (from.row === 0 && from.col === 7) castling.bK = false;
  }
  if (to.row === 7 && to.col === 0) castling.wQ = false;
  if (to.row === 7 && to.col === 7) castling.wK = false;
  if (to.row === 0 && to.col === 0) castling.bQ = false;
  if (to.row === 0 && to.col === 7) castling.bK = false;

  // En passant target
  let nextEnPassant: string | null = null;
  if (moving.type === 'p' && Math.abs(to.row - from.row) === 2) {
    nextEnPassant = coordToSquare((from.row + to.row) / 2, from.col);
  }

  const nextTurn: ChessColor = state.turn === 'w' ? 'b' : 'w';
  const opponentInCheck = isKingInCheck(nextBoard, nextTurn);

  const capturedByWhite = [...state.capturedByWhite];
  const capturedByBlack = [...state.capturedByBlack];
  if (captured) {
    if (state.turn === 'w') capturedByWhite.push(captured);
    else capturedByBlack.push(captured);
  }

  const nextBase: ChessBoardState = {
    board: nextBoard,
    turn: nextTurn,
    castling,
    enPassantTarget: nextEnPassant,
    inCheckColor: opponentInCheck ? nextTurn : null,
    winnerColor: null,
    capturedByWhite,
    capturedByBlack,
    lastMove: {
      from: fromSquare,
      to: toSquare,
      piece: moving.type,
      color: state.turn,
      captured,
      promotion,
      isCheck: opponentInCheck,
    },
    moveCount: state.moveCount + 1,
  };

  const oppMoves = getAllLegalMoves(nextBase, nextTurn);
  if (oppMoves.length === 0) {
    nextBase.winnerColor = opponentInCheck ? state.turn : 'draw';
  }

  return { nextState: nextBase, capturedPiece: captured };
}

export function pickBotChessMove(
  state: ChessBoardState,
  botColor: ChessColor = 'b'
): { from: string; to: string } | null {
  const moves = getAllLegalMoves(state, botColor);
  if (moves.length === 0) return null;

  let bestScore = -Infinity;
  let bestMoves: Array<{ from: string; to: string }> = [];

  for (const m of moves) {
    const res = applyChessMove(state, m.from, m.to);
    if ('error' in res) continue;
    const { nextState, capturedPiece } = res;

    let score = 0;
    if (nextState.winnerColor === botColor) score += 100000;
    if (capturedPiece) score += PIECE_VALUES[capturedPiece] * 1.2;
    if (nextState.inCheckColor) score += 45;

    // Slight bonus for central squares
    const to = squareToCoord(m.to);
    if (to && to.row >= 2 && to.row <= 5 && to.col >= 2 && to.col <= 5) {
      score += 18;
    }

    // Penalize if destination is immediately attacked by opponent without capture gain
    if (to) {
      const opp: ChessColor = botColor === 'w' ? 'b' : 'w';
      const movedPiece = nextState.board[to.row][to.col];
      if (movedPiece && isSquareAttacked(nextState.board, to.row, to.col, opp)) {
        score -= PIECE_VALUES[movedPiece.type] * 0.65;
      }
    }

    score += Math.random() * 12;

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [m];
    } else if (Math.abs(score - bestScore) < 0.01) {
      bestMoves.push(m);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
}
