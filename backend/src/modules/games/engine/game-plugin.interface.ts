import {
  GameMetadata,
  GameOutcome,
  GamePlayer,
  GameServerContext,
  GameType,
  MoveResult,
} from './game-session.types';

/**
 * Reusable contract implemented by every authoritative server-side game.
 * Adding a new game requires implementing this interface and registering it
 * in GameRegistryService — no changes to the voice-room or WebSocket shell.
 */
export interface GamePlugin<TState = unknown, TMove = unknown, TView = unknown> {
  readonly metadata: GameMetadata;
  readonly gameType: GameType;

  initState(
    players: GamePlayer[],
    config: Record<string, unknown>,
    ctx: GameServerContext,
  ): TState;

  validateAndApplyMove(
    state: TState,
    playerId: string,
    move: TMove,
    ctx: GameServerContext,
  ): MoveResult<TState>;

  handleTimeout(
    state: TState,
    timedOutPlayerId: string,
    ctx: GameServerContext,
  ): MoveResult<TState>;

  handlePlayerLeave(
    state: TState,
    playerId: string,
    ctx: GameServerContext,
  ): MoveResult<TState>;

  evaluateOutcome(state: TState): GameOutcome | null;

  /**
   * CRITICAL ANTI-CHEAT BOUNDARY:
   * Must strip hidden state (e.g., Word Guess secret word, Quiz Battle answer key,
   * uncommitted RPS opponent pick) before emitting to any client or spectator.
   */
  projectViewForPlayer(state: TState, viewerUserId: string | null): TView;
}
