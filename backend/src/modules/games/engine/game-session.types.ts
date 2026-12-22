export type GameType =
  | 'tic_tac_toe'
  | 'quiz_battle'
  | 'word_guess'
  | 'rps'
  | 'chess'
  | 'ludo';

export type GameSessionStatus =
  | 'lobby'
  | 'active'
  | 'paused'
  | 'finished'
  | 'cancelled';

export interface GamePlayer {
  userId: string;
  nickname: string;
  slot: number;
  isReady: boolean;
  isSpectator: boolean;
  score: number;
  status: 'joined' | 'playing' | 'left' | 'forfeited';
}

export interface GameOutcome {
  winnerUserIds: string[];
  loserUserIds: string[];
  isDraw: boolean;
  reason: string;
  scores: Record<string, number>;
}

export interface GameServerContext {
  nowMs: number;
  randomInt: (minInclusive: number, maxExclusive: number) => number;
}

export type MoveResult<TState> =
  | {
      ok: true;
      state: TState;
      summary: string;
      nextTurnUserId?: string;
      nextTurnDeadlineMs?: number;
      outcome?: GameOutcome | null;
    }
  | {
      ok: false;
      code:
        | 'GAME_NOT_ACTIVE'
        | 'NOT_YOUR_TURN'
        | 'ILLEGAL_MOVE'
        | 'INVALID_ACTION'
        | 'ALREADY_SUBMITTED';
      message: string;
    };

export interface GameMetadata {
  gameType: GameType;
  nameEn: string;
  nameAr: string;
  minPlayers: number;
  maxPlayers: number;
  defaultTurnTimeoutSec: number;
  isEnabled: boolean;
}
