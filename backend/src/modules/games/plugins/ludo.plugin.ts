import { GamePlugin } from '../engine/game-plugin.interface';
import {
  GameOutcome,
  GamePlayer,
  GameServerContext,
  MoveResult,
} from '../engine/game-session.types';
import { V1_GAME_CATALOG } from '../engine/game-registry.service';

export type LudoColor = 'red' | 'green' | 'yellow' | 'blue';

/** Track coordinates:
 * -1 = inside home base
 * 0..50 = relative steps along the 52-square main loop
 * 51..55 = safe home lane
 * 56 = finished home triangle
 */
export const LUDO_FINISH_STEP = 56;
const COLOR_START_OFFSET: Record<LudoColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};
// Standard safe squares on the 52-square global track
export const LUDO_SAFE_GLOBAL_SQUARES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export interface LudoPlayerState {
  userId: string;
  nickname: string;
  color: LudoColor;
  /** 4 token progress values in [-1 .. 56] */
  tokens: [number, number, number, number];
  finishedCount: number;
}

export interface LudoState {
  players: LudoPlayerState[];
  turnIndex: number;
  diceValue: number | null;
  diceRolled: boolean;
  consecutiveSixes: number;
  validMovableTokenIds: number[];
  rankings: string[];
  outcome: GameOutcome | null;
  turnTimeoutSec: number;
}

export type LudoMove =
  | { type: 'roll' }
  | { type: 'move'; tokenId: number };

export interface LudoView {
  players: LudoPlayerState[];
  turnUserId: string;
  diceValue: number | null;
  diceRolled: boolean;
  validMovableTokenIds: number[];
  rankings: string[];
  outcome: GameOutcome | null;
}

function toGlobalSquare(color: LudoColor, step: number): number | null {
  if (step < 0 || step > 50) return null;
  return (COLOR_START_OFFSET[color] + step) % 52;
}

function computeMovableTokens(player: LudoPlayerState, dice: number): number[] {
  const movable: number[] = [];
  for (let i = 0; i < 4; i++) {
    const pos = player.tokens[i];
    if (pos === LUDO_FINISH_STEP) continue;
    if (pos === -1) {
      if (dice === 6) movable.push(i);
    } else if (pos + dice <= LUDO_FINISH_STEP) {
      movable.push(i);
    }
  }
  return movable;
}

export class LudoPlugin implements GamePlugin<LudoState, LudoMove, LudoView> {
  readonly gameType = 'ludo' as const;
  readonly metadata = V1_GAME_CATALOG.find((g) => g.gameType === 'ludo')!;

  initState(players: GamePlayer[], config: Record<string, unknown>): LudoState {
    if (players.length < 2 || players.length > 4) {
      throw new Error('Ludo requires 2 to 4 players');
    }
    const colors: LudoColor[] =
      players.length === 2
        ? ['red', 'yellow']
        : players.length === 3
          ? ['red', 'green', 'yellow']
          : ['red', 'green', 'yellow', 'blue'];

    return {
      players: players.map((p, i) => ({
        userId: p.userId,
        nickname: p.nickname,
        color: colors[i],
        tokens: [-1, -1, -1, -1],
        finishedCount: 0,
      })),
      turnIndex: 0,
      diceValue: null,
      diceRolled: false,
      consecutiveSixes: 0,
      validMovableTokenIds: [],
      rankings: [],
      outcome: null,
      turnTimeoutSec:
        typeof config.turnTimeoutSec === 'number'
          ? config.turnTimeoutSec
          : this.metadata.defaultTurnTimeoutSec,
    };
  }

  validateAndApplyMove(
    state: LudoState,
    playerId: string,
    move: LudoMove,
    ctx: GameServerContext,
  ): MoveResult<LudoState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Ludo match already finished' };
    }
    const active = state.players[state.turnIndex];
    if (active.userId !== playerId) {
      return { ok: false, code: 'NOT_YOUR_TURN', message: 'Not your turn' };
    }

    if (move?.type === 'roll') {
      if (state.diceRolled) {
        return { ok: false, code: 'INVALID_ACTION', message: 'Dice already rolled this turn' };
      }
      // Server-side CSPRNG dice roll — client cannot spoof dice!
      const dice = ctx.randomInt(1, 7);
      const consecutiveSixes = dice === 6 ? state.consecutiveSixes + 1 : 0;

      // Standard rule: 3 consecutive 6s forfeit turn
      if (consecutiveSixes >= 3) {
        const nextIndex = (state.turnIndex + 1) % state.players.length;
        return {
          ok: true,
          state: {
            ...state,
            turnIndex: nextIndex,
            diceValue: dice,
            diceRolled: false,
            consecutiveSixes: 0,
            validMovableTokenIds: [],
          },
          summary: `${active.nickname} rolled three 6s — turn forfeited`,
          nextTurnUserId: state.players[nextIndex].userId,
          nextTurnDeadlineMs: ctx.nowMs + state.turnTimeoutSec * 1000,
          outcome: null,
        };
      }

      const movable = computeMovableTokens(active, dice);
      if (movable.length === 0) {
        const bonusTurn = dice === 6;
        const nextIndex = bonusTurn
          ? state.turnIndex
          : (state.turnIndex + 1) % state.players.length;
        return {
          ok: true,
          state: {
            ...state,
            turnIndex: nextIndex,
            diceValue: dice,
            diceRolled: false,
            consecutiveSixes: bonusTurn ? consecutiveSixes : 0,
            validMovableTokenIds: [],
          },
          summary: `${active.nickname} rolled ${dice} (no movable tokens)`,
          nextTurnUserId: state.players[nextIndex].userId,
          nextTurnDeadlineMs: ctx.nowMs + state.turnTimeoutSec * 1000,
          outcome: null,
        };
      }

      return {
        ok: true,
        state: {
          ...state,
          diceValue: dice,
          diceRolled: true,
          consecutiveSixes,
          validMovableTokenIds: movable,
        },
        summary: `${active.nickname} rolled ${dice}`,
        nextTurnUserId: active.userId,
        nextTurnDeadlineMs: ctx.nowMs + state.turnTimeoutSec * 1000,
        outcome: null,
      };
    }

    if (move?.type === 'move') {
      if (!state.diceRolled || state.diceValue === null) {
        return { ok: false, code: 'INVALID_ACTION', message: 'Roll the dice first' };
      }
      if (!state.validMovableTokenIds.includes(move.tokenId)) {
        return { ok: false, code: 'ILLEGAL_MOVE', message: 'Selected token cannot move' };
      }

      const dice = state.diceValue;
      const players = state.players.map((p) => ({
        ...p,
        tokens: [...p.tokens] as [number, number, number, number],
      }));
      const me = players[state.turnIndex];
      const prevPos = me.tokens[move.tokenId];
      const newPos = prevPos === -1 ? 0 : prevPos + dice;
      me.tokens[move.tokenId] = newPos;

      let captured = false;
      let summary = `${me.nickname} moved token ${move.tokenId + 1}`;

      if (newPos === LUDO_FINISH_STEP) {
        me.finishedCount += 1;
        summary = `${me.nickname} brought a token home!`;
      } else {
        const globalSq = toGlobalSquare(me.color, newPos);
        if (globalSq !== null && !LUDO_SAFE_GLOBAL_SQUARES.has(globalSq)) {
          for (const opp of players) {
            if (opp.userId === me.userId) continue;
            for (let t = 0; t < 4; t++) {
              const oppGlobal = toGlobalSquare(opp.color, opp.tokens[t]);
              if (oppGlobal === globalSq) {
                opp.tokens[t] = -1;
                captured = true;
                summary = `${me.nickname} captured ${opp.nickname}'s token!`;
              }
            }
          }
        }
      }

      let outcome: GameOutcome | null = null;
      const rankings = [...state.rankings];
      if (me.finishedCount === 4) {
        if (!rankings.includes(me.userId)) rankings.push(me.userId);
        const scores = Object.fromEntries(players.map((p) => [p.userId, p.finishedCount]));
        outcome = {
          winnerUserIds: [me.userId],
          loserUserIds: players.filter((p) => p.userId !== me.userId).map((p) => p.userId),
          isDraw: false,
          reason: 'all_tokens_home',
          scores,
        };
      }

      const bonusTurn = dice === 6 || captured || newPos === LUDO_FINISH_STEP;
      const nextIndex = outcome || bonusTurn
        ? state.turnIndex
        : (state.turnIndex + 1) % players.length;

      return {
        ok: true,
        state: {
          ...state,
          players,
          turnIndex: nextIndex,
          diceValue: dice,
          diceRolled: false,
          consecutiveSixes: bonusTurn && dice === 6 ? state.consecutiveSixes : 0,
          validMovableTokenIds: [],
          rankings,
          outcome,
        },
        summary,
        nextTurnUserId: outcome ? undefined : players[nextIndex].userId,
        nextTurnDeadlineMs: outcome ? undefined : ctx.nowMs + state.turnTimeoutSec * 1000,
        outcome,
      };
    }

    return { ok: false, code: 'INVALID_ACTION', message: 'type must be roll or move' };
  }

  handleTimeout(state: LudoState, timedOutPlayerId: string, ctx: GameServerContext): MoveResult<LudoState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    if (!state.diceRolled) {
      return this.validateAndApplyMove(state, timedOutPlayerId, { type: 'roll' }, ctx);
    }
    const tokenId = state.validMovableTokenIds[0];
    return this.validateAndApplyMove(state, timedOutPlayerId, { type: 'move', tokenId }, ctx);
  }

  handlePlayerLeave(state: LudoState, playerId: string, ctx: GameServerContext): MoveResult<LudoState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    const remaining = state.players.filter((p) => p.userId !== playerId);
    if (remaining.length <= 1) {
      const winner = remaining[0];
      const outcome: GameOutcome = {
        winnerUserIds: winner ? [winner.userId] : [],
        loserUserIds: [playerId],
        isDraw: !winner,
        reason: 'forfeit',
        scores: Object.fromEntries(state.players.map((p) => [p.userId, p.finishedCount])),
      };
      return { ok: true, state: { ...state, outcome }, summary: 'Player left; match ended', outcome };
    }
    const nextIndex = state.turnIndex % remaining.length;
    return {
      ok: true,
      state: {
        ...state,
        players: remaining,
        turnIndex: nextIndex,
        diceRolled: false,
        validMovableTokenIds: [],
      },
      summary: 'Player left Ludo match',
      nextTurnUserId: remaining[nextIndex].userId,
      nextTurnDeadlineMs: ctx.nowMs + state.turnTimeoutSec * 1000,
      outcome: null,
    };
  }

  evaluateOutcome(state: LudoState): GameOutcome | null {
    return state.outcome;
  }

  projectViewForPlayer(state: LudoState): LudoView {
    return {
      players: state.players,
      turnUserId: state.players[state.turnIndex].userId,
      diceValue: state.diceValue,
      diceRolled: state.diceRolled,
      validMovableTokenIds: state.validMovableTokenIds,
      rankings: state.rankings,
      outcome: state.outcome,
    };
  }
}
