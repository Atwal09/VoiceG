import { randomInt, randomUUID } from 'node:crypto';
import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { GameRegistryService } from './game-registry.service';
import { PostgresRepositoryService } from '../../../infra/postgres-repository.service';
import {
  GameOutcome,
  GamePlayer,
  GameServerContext,
  GameSessionStatus,
  GameType,
} from './game-session.types';

export interface ActiveGameSession {
  id: string;
  roomId: string;
  gameType: GameType;
  createdBy: string;
  status: GameSessionStatus;
  config: Record<string, unknown>;
  players: GamePlayer[];
  spectatorUserIds: Set<string>;
  seq: number;
  state: unknown;
  processedActionIds: Set<string>;
  turnUserId?: string;
  turnDeadlineMs?: number;
  outcome: GameOutcome | null;
  createdAt: string;
  startedAt?: string;
  endedAt?: string;
  moveHistory: { seq: number; playerId: string; summary: string; at: string }[];
}

@Injectable()
export class GameSessionService {
  private readonly sessions = new Map<string, ActiveGameSession>();

  constructor(
    private readonly registry: GameRegistryService,
    private readonly repo?: PostgresRepositoryService,
  ) {}

  private serverCtx(): GameServerContext {
    return {
      nowMs: Date.now(),
      randomInt: (min, max) => randomInt(min, max),
    };
  }

  createSession(
    roomId: string,
    creator: { userId: string; nickname: string },
    gameType: GameType,
    config: Record<string, unknown> = {},
  ): ActiveGameSession {
    const plugin = this.registry.getPlugin(gameType);
    const id = randomUUID();
    const session: ActiveGameSession = {
      id,
      roomId,
      gameType,
      createdBy: creator.userId,
      status: 'lobby',
      config,
      players: [
        {
          userId: creator.userId,
          nickname: creator.nickname,
          slot: 0,
          isReady: true,
          isSpectator: false,
          score: 0,
          status: 'joined',
        },
      ],
      spectatorUserIds: new Set(),
      seq: 0,
      state: null,
      processedActionIds: new Set(),
      outcome: null,
      createdAt: new Date().toISOString(),
      moveHistory: [],
    };
    if (!plugin.metadata.isEnabled) {
      throw new ForbiddenException(`Game ${gameType} is currently disabled`);
    }
    this.sessions.set(id, session);
    return session;
  }

  getSession(sessionId: string): ActiveGameSession {
    const session = this.sessions.get(sessionId);
    if (!session) throw new NotFoundException(`Game session not found: ${sessionId}`);
    return session;
  }

  listActiveInRoom(roomId: string): ActiveGameSession[] {
    return [...this.sessions.values()].filter(
      (s) => s.roomId === roomId && (s.status === 'lobby' || s.status === 'active'),
    );
  }

  listAllSessions(): ActiveGameSession[] {
    return [...this.sessions.values()];
  }

  joinSession(
    sessionId: string,
    user: { userId: string; nickname: string },
    asSpectator = false,
  ): ActiveGameSession {
    const session = this.getSession(sessionId);
    if (asSpectator || session.status !== 'lobby') {
      session.spectatorUserIds.add(user.userId);
      return session;
    }
    if (session.players.some((p) => p.userId === user.userId)) return session;

    const plugin = this.registry.getPlugin(session.gameType);
    if (session.players.length >= plugin.metadata.maxPlayers) {
      throw new BadRequestException('Game lobby is full');
    }
    session.players.push({
      userId: user.userId,
      nickname: user.nickname,
      slot: session.players.length,
      isReady: true,
      isSpectator: false,
      score: 0,
      status: 'joined',
    });
    return session;
  }

  startSession(sessionId: string, requesterId: string): ActiveGameSession {
    const session = this.getSession(sessionId);
    if (session.status !== 'lobby') {
      throw new BadRequestException('Game session is not in lobby state');
    }
    if (session.createdBy !== requesterId) {
      throw new ForbiddenException('Only the game creator can start the match');
    }
    const plugin = this.registry.getPlugin(session.gameType);
    if (session.players.length < plugin.metadata.minPlayers) {
      throw new BadRequestException(
        `${plugin.metadata.nameEn} requires at least ${plugin.metadata.minPlayers} players`,
      );
    }
    const ctx = this.serverCtx();
    session.state = plugin.initState(session.players, session.config, ctx);
    session.status = 'active';
    session.seq = 1;
    session.startedAt = new Date().toISOString();
    session.players.forEach((p) => (p.status = 'playing'));
    const view = plugin.projectViewForPlayer(session.state, null) as Record<string, unknown>;
    if (typeof view.turnUserId === 'string') session.turnUserId = view.turnUserId;
    if (typeof view.currentTurnUserId === 'string') session.turnUserId = view.currentTurnUserId;
    session.turnDeadlineMs = ctx.nowMs + plugin.metadata.defaultTurnTimeoutSec * 1000;
    return session;
  }

  applyAction(
    sessionId: string,
    playerId: string,
    actionId: string,
    payload: unknown,
  ) {
    const session = this.getSession(sessionId);
    if (session.status !== 'active') {
      return { ok: false as const, code: 'GAME_NOT_ACTIVE', message: 'Game is not active' };
    }
    if (actionId && session.processedActionIds.has(actionId)) {
      return { ok: true as const, replayed: true, session, summary: 'Idempotent replay' };
    }

    const plugin = this.registry.getPlugin(session.gameType);
    const result = plugin.validateAndApplyMove(session.state, playerId, payload, this.serverCtx());
    if (!result.ok) {
      return result;
    }

    if (actionId) session.processedActionIds.add(actionId);
    session.state = result.state;
    session.seq += 1;
    session.turnUserId = result.nextTurnUserId;
    session.turnDeadlineMs = result.nextTurnDeadlineMs;
    session.moveHistory.push({
      seq: session.seq,
      playerId,
      summary: result.summary,
      at: new Date().toISOString(),
    });
    if (this.repo) {
      void this.repo.cacheGameState(session.id, session.state);
      if (actionId) {
        void this.repo.persistGameMove({
          sessionId: session.id,
          seq: session.seq,
          playerId,
          actionId,
          payload,
        });
      }
    }

    if (result.outcome) {
      session.outcome = result.outcome;
      session.status = 'finished';
      session.endedAt = new Date().toISOString();
      for (const p of session.players) {
        p.score = result.outcome.scores[p.userId] ?? p.score;
      }
    }

    return { ok: true as const, replayed: false, session, summary: result.summary };
  }

  leaveSession(sessionId: string, userId: string): ActiveGameSession {
    const session = this.getSession(sessionId);
    if (session.spectatorUserIds.has(userId)) {
      session.spectatorUserIds.delete(userId);
      return session;
    }
    if (session.status === 'lobby') {
      session.players = session.players.filter((p) => p.userId !== userId);
      if (session.players.length === 0) {
        session.status = 'cancelled';
        session.endedAt = new Date().toISOString();
      }
      return session;
    }
    if (session.status === 'active') {
      const plugin = this.registry.getPlugin(session.gameType);
      const res = plugin.handlePlayerLeave(session.state, userId, this.serverCtx());
      if (res.ok) {
        session.state = res.state;
        session.seq += 1;
        if (res.outcome) {
          session.outcome = res.outcome;
          session.status = 'finished';
          session.endedAt = new Date().toISOString();
        }
      }
    }
    return session;
  }

  projectView(sessionId: string, viewerUserId: string | null) {
    const session = this.getSession(sessionId);
    const plugin = this.registry.getPlugin(session.gameType);
    return {
      id: session.id,
      roomId: session.roomId,
      gameType: session.gameType,
      status: session.status,
      seq: session.seq,
      players: session.players,
      spectatorsCount: session.spectatorUserIds.size,
      turnUserId: session.turnUserId,
      turnDeadlineMs: session.turnDeadlineMs,
      outcome: session.outcome,
      view: session.state ? plugin.projectViewForPlayer(session.state, viewerUserId) : null,
      moveHistory: session.moveHistory,
    };
  }
}
