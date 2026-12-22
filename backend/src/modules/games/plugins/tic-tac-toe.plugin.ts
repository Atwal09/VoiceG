import { GamePlugin } from '../engine/game-plugin.interface';
import {
  GameOutcome,
  GamePlayer,
  GameServerContext,
  MoveResult,
} from '../engine/game-session.types';
import { V1_GAME_CATALOG } from '../engine/game-registry.service';

export type TttMark = 'X' | 'O';
export type TttCell = TttMark | null;

export interface TttState {
  board: TttCell[];
  players: { userId: string; nickname: string; mark: TttMark }[];
  currentTurnUserId: string;
  moveCount: number;
  winningLine: number[] | null;
  outcome: GameOutcome | null;
  turnTimeoutSec: number;
}

export interface TttMove {
  cellIndex: number;
}

export interface TttView {
  board: TttCell[];
  players: { userId: string; nickname: string; mark: TttMark }[];
  currentTurnUserId: string;
  winningLine: number[] | null;
  outcome: GameOutcome | null;
}

const WIN_LINES: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export class TicTacToePlugin implements GamePlugin<TttState, TttMove, TttView> {
  readonly gameType = 'tic_tac_toe' as const;
  readonly metadata = V1_GAME_CATALOG.find((g) => g.gameType === 'tic_tac_toe')!;

  initState(
    players: GamePlayer[],
    config: Record<string, unknown>,
  ): TttState {
    if (players.length !== 2) {
      throw new Error('Tic-Tac-Toe requires exactly 2 players');
    }
    const assigned = players.map((p, i) => ({
      userId: p.userId,
      nickname: p.nickname,
      mark: (i === 0 ? 'X' : 'O') as TttMark,
    }));
    return {
      board: Array<TttCell>(9).fill(null),
      players: assigned,
      currentTurnUserId: assigned[0].userId,
      moveCount: 0,
      winningLine: null,
      outcome: null,
      turnTimeoutSec:
        typeof config.turnTimeoutSec === 'number'
          ? config.turnTimeoutSec
          : this.metadata.defaultTurnTimeoutSec,
    };
  }

  validateAndApplyMove(
    state: TttState,
    playerId: string,
    move: TttMove,
    ctx: GameServerContext,
  ): MoveResult<TttState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    if (state.currentTurnUserId !== playerId) {
      return { ok: false, code: 'NOT_YOUR_TURN', message: 'Not your turn' };
    }
    const idx = move?.cellIndex;
    if (!Number.isInteger(idx) || idx < 0 || idx > 8) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Cell index must be 0..8' };
    }
    if (state.board[idx] !== null) {
      return { ok: false, code: 'ILLEGAL_MOVE', message: 'Cell is already occupied' };
    }

    const player = state.players.find((p) => p.userId === playerId)!;
    const nextBoard = [...state.board];
    nextBoard[idx] = player.mark;
    const nextMoveCount = state.moveCount + 1;

    let winningLine: number[] | null = null;
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (nextBoard[a] && nextBoard[a] === nextBoard[b] && nextBoard[b] === nextBoard[c]) {
        winningLine = line;
        break;
      }
    }

    let outcome: GameOutcome | null = null;
    if (winningLine) {
      const loser = state.players.find((p) => p.userId !== playerId)!;
      outcome = {
        winnerUserIds: [playerId],
        loserUserIds: [loser.userId],
        isDraw: false,
        reason: 'three_in_a_row',
        scores: { [playerId]: 1, [loser.userId]: 0 },
      };
    } else if (nextMoveCount === 9) {
      outcome = {
        winnerUserIds: [],
        loserUserIds: [],
        isDraw: true,
        reason: 'board_full',
        scores: Object.fromEntries(state.players.map((p) => [p.userId, 0])),
      };
    }

    const nextPlayer = state.players.find((p) => p.userId !== playerId)!;
    const nextState: TttState = {
      ...state,
      board: nextBoard,
      moveCount: nextMoveCount,
      winningLine,
      outcome,
      currentTurnUserId: outcome ? state.currentTurnUserId : nextPlayer.userId,
    };

    return {
      ok: true,
      state: nextState,
      summary: `${player.nickname} placed ${player.mark} at cell ${idx}`,
      nextTurnUserId: outcome ? undefined : nextPlayer.userId,
      nextTurnDeadlineMs: outcome ? undefined : ctx.nowMs + state.turnTimeoutSec * 1000,
      outcome,
    };
  }

  handleTimeout(
    state: TttState,
    timedOutPlayerId: string,
    ctx: GameServerContext,
  ): MoveResult<TttState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    const emptyIndices = state.board
      .map((cell, i) => (cell === null ? i : -1))
      .filter((i) => i >= 0);
    if (emptyIndices.length === 0) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'No moves left' };
    }
    const chosen = emptyIndices[ctx.randomInt(0, emptyIndices.length)];
    return this.validateAndApplyMove(state, timedOutPlayerId, { cellIndex: chosen }, ctx);
  }

  handlePlayerLeave(state: TttState, playerId: string): MoveResult<TttState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    const winner = state.players.find((p) => p.userId !== playerId);
    const outcome: GameOutcome = {
      winnerUserIds: winner ? [winner.userId] : [],
      loserUserIds: [playerId],
      isDraw: !winner,
      reason: 'forfeit',
      scores: winner ? { [winner.userId]: 1, [playerId]: 0 } : { [playerId]: 0 },
    };
    return {
      ok: true,
      state: { ...state, outcome },
      summary: `Player ${playerId} forfeited`,
      outcome,
    };
  }

  evaluateOutcome(state: TttState): GameOutcome | null {
    return state.outcome;
  }

  projectViewForPlayer(state: TttState): TttView {
    return {
      board: state.board,
      players: state.players,
      currentTurnUserId: state.currentTurnUserId,
      winningLine: state.winningLine,
      outcome: state.outcome,
    };
  }
}
