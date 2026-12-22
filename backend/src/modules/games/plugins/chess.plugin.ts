import { Chess } from 'chess.js';
import { GamePlugin } from '../engine/game-plugin.interface';
import {
  GameOutcome,
  GamePlayer,
  GameServerContext,
  MoveResult,
} from '../engine/game-session.types';
import { V1_GAME_CATALOG } from '../engine/game-registry.service';

export interface ChessState {
  whiteUserId: string;
  blackUserId: string;
  players: { userId: string; nickname: string; color: 'w' | 'b' }[];
  fen: string;
  pgn: string;
  lastMove: { from: string; to: string; san: string } | null;
  drawOfferedBy: string | null;
  turnTimeoutSec: number;
  outcome: GameOutcome | null;
}

export type ChessMove =
  | { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }
  | { type: 'draw_offer' }
  | { type: 'draw_accept' }
  | { type: 'draw_decline' }
  | { type: 'resign' };

export interface ChessView {
  players: { userId: string; nickname: string; color: 'w' | 'b' }[];
  fen: string;
  turnUserId: string;
  turnColor: 'w' | 'b';
  lastMove: { from: string; to: string; san: string } | null;
  inCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  drawOfferedBy: string | null;
  legalMovesFrom: Record<string, string[]>;
  outcome: GameOutcome | null;
}

export class ChessPlugin implements GamePlugin<ChessState, ChessMove, ChessView> {
  readonly gameType = 'chess' as const;
  readonly metadata = V1_GAME_CATALOG.find((g) => g.gameType === 'chess')!;

  initState(players: GamePlayer[], config: Record<string, unknown>): ChessState {
    if (players.length !== 2) {
      throw new Error('Chess requires exactly 2 players');
    }
    const chess = new Chess();
    return {
      whiteUserId: players[0].userId,
      blackUserId: players[1].userId,
      players: [
        { userId: players[0].userId, nickname: players[0].nickname, color: 'w' },
        { userId: players[1].userId, nickname: players[1].nickname, color: 'b' },
      ],
      fen: chess.fen(),
      pgn: chess.pgn(),
      lastMove: null,
      drawOfferedBy: null,
      turnTimeoutSec:
        typeof config.turnTimeoutSec === 'number'
          ? config.turnTimeoutSec
          : this.metadata.defaultTurnTimeoutSec,
      outcome: null,
    };
  }

  validateAndApplyMove(
    state: ChessState,
    playerId: string,
    move: ChessMove,
    ctx: GameServerContext,
  ): MoveResult<ChessState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Chess match already finished' };
    }
    const opponent = state.players.find((p) => p.userId !== playerId);
    if (!opponent) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Player is not in this match' };
    }

    if ('type' in move) {
      if (move.type === 'resign') {
        const outcome: GameOutcome = {
          winnerUserIds: [opponent.userId],
          loserUserIds: [playerId],
          isDraw: false,
          reason: 'resignation',
          scores: { [opponent.userId]: 1, [playerId]: 0 },
        };
        return { ok: true, state: { ...state, outcome }, summary: 'Player resigned', outcome };
      }
      if (move.type === 'draw_offer') {
        return {
          ok: true,
          state: { ...state, drawOfferedBy: playerId },
          summary: 'Draw offered',
          outcome: null,
        };
      }
      if (move.type === 'draw_decline') {
        return {
          ok: true,
          state: { ...state, drawOfferedBy: null },
          summary: 'Draw declined',
          outcome: null,
        };
      }
      if (move.type === 'draw_accept') {
        if (!state.drawOfferedBy || state.drawOfferedBy === playerId) {
          return { ok: false, code: 'INVALID_ACTION', message: 'No opponent draw offer pending' };
        }
        const outcome: GameOutcome = {
          winnerUserIds: [],
          loserUserIds: [],
          isDraw: true,
          reason: 'draw_agreement',
          scores: { [state.whiteUserId]: 0.5, [state.blackUserId]: 0.5 },
        };
        return { ok: true, state: { ...state, drawOfferedBy: null, outcome }, summary: 'Draw agreed', outcome };
      }
    }

    const chess = new Chess(state.fen);
    const activeUserId = chess.turn() === 'w' ? state.whiteUserId : state.blackUserId;
    if (activeUserId !== playerId) {
      return { ok: false, code: 'NOT_YOUR_TURN', message: 'Not your turn' };
    }

    const pieceMove = move as { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' };
    let applied;
    try {
      applied = chess.move({
        from: pieceMove.from,
        to: pieceMove.to,
        promotion: pieceMove.promotion,
      });
    } catch {
      return { ok: false, code: 'ILLEGAL_MOVE', message: 'Illegal chess move' };
    }

    if (!applied) {
      return { ok: false, code: 'ILLEGAL_MOVE', message: 'Illegal chess move' };
    }

    let outcome: GameOutcome | null = null;
    if (chess.isCheckmate()) {
      outcome = {
        winnerUserIds: [playerId],
        loserUserIds: [opponent.userId],
        isDraw: false,
        reason: 'checkmate',
        scores: { [playerId]: 1, [opponent.userId]: 0 },
      };
    } else if (chess.isStalemate()) {
      outcome = this.drawOutcome(state, 'stalemate');
    } else if (chess.isThreefoldRepetition()) {
      outcome = this.drawOutcome(state, 'threefold_repetition');
    } else if (chess.isInsufficientMaterial()) {
      outcome = this.drawOutcome(state, 'insufficient_material');
    } else if (chess.isDraw()) {
      outcome = this.drawOutcome(state, 'fifty_move_rule');
    }

    const nextTurnUserId = chess.turn() === 'w' ? state.whiteUserId : state.blackUserId;
    const nextState: ChessState = {
      ...state,
      fen: chess.fen(),
      pgn: chess.pgn(),
      lastMove: { from: applied.from, to: applied.to, san: applied.san },
      drawOfferedBy: null,
      outcome,
    };

    return {
      ok: true,
      state: nextState,
      summary: `Played ${applied.san}`,
      nextTurnUserId: outcome ? undefined : nextTurnUserId,
      nextTurnDeadlineMs: outcome ? undefined : ctx.nowMs + state.turnTimeoutSec * 1000,
      outcome,
    };
  }

  private drawOutcome(state: ChessState, reason: string): GameOutcome {
    return {
      winnerUserIds: [],
      loserUserIds: [],
      isDraw: true,
      reason,
      scores: { [state.whiteUserId]: 0.5, [state.blackUserId]: 0.5 },
    };
  }

  handleTimeout(state: ChessState, timedOutPlayerId: string): MoveResult<ChessState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    const winner = state.players.find((p) => p.userId !== timedOutPlayerId)!;
    const outcome: GameOutcome = {
      winnerUserIds: [winner.userId],
      loserUserIds: [timedOutPlayerId],
      isDraw: false,
      reason: 'timeout',
      scores: { [winner.userId]: 1, [timedOutPlayerId]: 0 },
    };
    return { ok: true, state: { ...state, outcome }, summary: 'Time expired', outcome };
  }

  handlePlayerLeave(state: ChessState, playerId: string): MoveResult<ChessState> {
    return this.handleTimeout(state, playerId);
  }

  evaluateOutcome(state: ChessState): GameOutcome | null {
    return state.outcome;
  }

  projectViewForPlayer(state: ChessState): ChessView {
    const chess = new Chess(state.fen);
    const legalMovesFrom: Record<string, string[]> = {};
    if (!state.outcome) {
      for (const m of chess.moves({ verbose: true })) {
        if (!legalMovesFrom[m.from]) legalMovesFrom[m.from] = [];
        if (!legalMovesFrom[m.from].includes(m.to)) legalMovesFrom[m.from].push(m.to);
      }
    }
    return {
      players: state.players,
      fen: state.fen,
      turnUserId: chess.turn() === 'w' ? state.whiteUserId : state.blackUserId,
      turnColor: chess.turn(),
      lastMove: state.lastMove,
      inCheck: chess.inCheck(),
      isCheckmate: chess.isCheckmate(),
      isStalemate: chess.isStalemate(),
      isDraw: chess.isDraw(),
      drawOfferedBy: state.drawOfferedBy,
      legalMovesFrom,
      outcome: state.outcome,
    };
  }
}
