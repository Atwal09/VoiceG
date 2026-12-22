import { GamePlugin } from '../engine/game-plugin.interface';
import {
  GameOutcome,
  GamePlayer,
  GameServerContext,
  MoveResult,
} from '../engine/game-session.types';
import { V1_GAME_CATALOG } from '../engine/game-registry.service';

export type RpsChoice = 'rock' | 'paper' | 'scissors';

export interface RpsState {
  players: { userId: string; nickname: string }[];
  round: number;
  targetWins: number;
  wins: Record<string, number>;
  /** HIDDEN until both players commit or timer expires */
  currentChoices: Record<string, RpsChoice | undefined>;
  lastReveal: {
    round: number;
    choices: Record<string, RpsChoice | 'none'>;
    winnerUserId: string | null;
  } | null;
  outcome: GameOutcome | null;
  roundTimeoutSec: number;
}

export interface RpsMove {
  round: number;
  choice: RpsChoice;
}

export interface RpsView {
  players: { userId: string; nickname: string }[];
  round: number;
  targetWins: number;
  wins: Record<string, number>;
  committedUserIds: string[];
  myChoice: RpsChoice | null;
  lastReveal: RpsState['lastReveal'];
  outcome: GameOutcome | null;
}

const VALID_CHOICES: Set<string> = new Set(['rock', 'paper', 'scissors']);

function beats(a: RpsChoice, b: RpsChoice): boolean {
  return (
    (a === 'rock' && b === 'scissors') ||
    (a === 'paper' && b === 'rock') ||
    (a === 'scissors' && b === 'paper')
  );
}

export class RpsPlugin implements GamePlugin<RpsState, RpsMove, RpsView> {
  readonly gameType = 'rps' as const;
  readonly metadata = V1_GAME_CATALOG.find((g) => g.gameType === 'rps')!;

  initState(players: GamePlayer[], config: Record<string, unknown>): RpsState {
    if (players.length !== 2) {
      throw new Error('Rock Paper Scissors requires exactly 2 players');
    }
    const targetWins =
      config.bestOf === 5 ? 3 : typeof config.targetWins === 'number' ? config.targetWins : 2;
    return {
      players: players.map((p) => ({ userId: p.userId, nickname: p.nickname })),
      round: 1,
      targetWins,
      wins: Object.fromEntries(players.map((p) => [p.userId, 0])),
      currentChoices: {},
      lastReveal: null,
      outcome: null,
      roundTimeoutSec:
        typeof config.turnTimeoutSec === 'number'
          ? config.turnTimeoutSec
          : this.metadata.defaultTurnTimeoutSec,
    };
  }

  validateAndApplyMove(
    state: RpsState,
    playerId: string,
    move: RpsMove,
    ctx: GameServerContext,
  ): MoveResult<RpsState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    if (!state.players.some((p) => p.userId === playerId)) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Not a participant' };
    }
    if (move?.round !== state.round) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Stale round number' };
    }
    if (!VALID_CHOICES.has(move.choice)) {
      return { ok: false, code: 'ILLEGAL_MOVE', message: 'Choice must be rock, paper, or scissors' };
    }
    if (state.currentChoices[playerId]) {
      return { ok: false, code: 'ALREADY_SUBMITTED', message: 'Already locked in for this round' };
    }

    const updatedChoices = { ...state.currentChoices, [playerId]: move.choice };
    const [p1, p2] = state.players;
    const c1 = updatedChoices[p1.userId];
    const c2 = updatedChoices[p2.userId];

    // Wait for both players before revealing anything
    if (!c1 || !c2) {
      return {
        ok: true,
        state: { ...state, currentChoices: updatedChoices },
        summary: 'A player locked in their choice',
        nextTurnDeadlineMs: ctx.nowMs + state.roundTimeoutSec * 1000,
        outcome: null,
      };
    }

    return this.resolveRound(state, updatedChoices, ctx);
  }

  handleTimeout(state: RpsState, _timedOutPlayerId: string, ctx: GameServerContext): MoveResult<RpsState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    return this.resolveRound(state, { ...state.currentChoices }, ctx);
  }

  private resolveRound(
    state: RpsState,
    choices: Record<string, RpsChoice | undefined>,
    ctx: GameServerContext,
  ): MoveResult<RpsState> {
    const [p1, p2] = state.players;
    const c1 = choices[p1.userId];
    const c2 = choices[p2.userId];
    const wins = { ...state.wins };
    let winnerUserId: string | null = null;

    if (c1 && !c2) {
      winnerUserId = p1.userId;
    } else if (c2 && !c1) {
      winnerUserId = p2.userId;
    } else if (c1 && c2 && c1 !== c2) {
      winnerUserId = beats(c1, c2) ? p1.userId : p2.userId;
    }

    if (winnerUserId) {
      wins[winnerUserId] = (wins[winnerUserId] ?? 0) + 1;
    }

    let outcome: GameOutcome | null = null;
    if (winnerUserId && wins[winnerUserId] >= state.targetWins) {
      const loser = state.players.find((p) => p.userId !== winnerUserId)!;
      outcome = {
        winnerUserIds: [winnerUserId],
        loserUserIds: [loser.userId],
        isDraw: false,
        reason: 'target_wins_reached',
        scores: { ...wins },
      };
    }

    const nextState: RpsState = {
      ...state,
      round: outcome ? state.round : state.round + 1,
      wins,
      currentChoices: {},
      lastReveal: {
        round: state.round,
        choices: {
          [p1.userId]: c1 ?? 'none',
          [p2.userId]: c2 ?? 'none',
        },
        winnerUserId,
      },
      outcome,
    };

    return {
      ok: true,
      state: nextState,
      summary: winnerUserId ? `Round ${state.round} won` : `Round ${state.round} draw`,
      nextTurnDeadlineMs: outcome ? undefined : ctx.nowMs + state.roundTimeoutSec * 1000,
      outcome,
    };
  }

  handlePlayerLeave(state: RpsState, playerId: string): MoveResult<RpsState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    const winner = state.players.find((p) => p.userId !== playerId);
    const outcome: GameOutcome = {
      winnerUserIds: winner ? [winner.userId] : [],
      loserUserIds: [playerId],
      isDraw: !winner,
      reason: 'forfeit',
      scores: { ...state.wins },
    };
    return { ok: true, state: { ...state, outcome }, summary: 'Player forfeited', outcome };
  }

  evaluateOutcome(state: RpsState): GameOutcome | null {
    return state.outcome;
  }

  projectViewForPlayer(state: RpsState, viewerUserId: string | null): RpsView {
    return {
      players: state.players,
      round: state.round,
      targetWins: state.targetWins,
      wins: state.wins,
      committedUserIds: Object.keys(state.currentChoices).filter(
        (uid) => Boolean(state.currentChoices[uid]),
      ),
      myChoice: viewerUserId ? (state.currentChoices[viewerUserId] ?? null) : null,
      lastReveal: state.lastReveal,
      outcome: state.outcome,
    };
  }
}
