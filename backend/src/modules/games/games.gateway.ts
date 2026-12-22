import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameSessionService } from './engine/game-session.service';
import { GameType } from './engine/game-session.types';

@WebSocketGateway({
  cors: { origin: '*' },
})
export class GamesGateway {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly sessions: GameSessionService) {}

  @SubscribeMessage('game:create')
  handleCreate(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: {
      roomId: string;
      userId: string;
      nickname: string;
      gameType: GameType;
      config?: Record<string, unknown>;
    },
  ) {
    const session = this.sessions.createSession(
      body.roomId,
      { userId: body.userId, nickname: body.nickname },
      body.gameType,
      body.config,
    );
    client.join(`game:${session.id}`);
    this.server.to(`room:${body.roomId}`).emit('room:active_game_updated', {
      roomId: body.roomId,
      activeGame: {
        id: session.id,
        gameType: session.gameType,
        status: session.status,
        playersCount: session.players.length,
      },
    });
    return this.sessions.projectView(session.id, body.userId);
  }

  @SubscribeMessage('game:join')
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: { sessionId: string; userId: string; nickname: string; asSpectator?: boolean },
  ) {
    const session = this.sessions.joinSession(
      body.sessionId,
      { userId: body.userId, nickname: body.nickname },
      body.asSpectator,
    );
    client.join(`game:${session.id}`);
    this.server.to(`game:${session.id}`).emit('game:lobby_updated', {
      sessionId: session.id,
      gameType: session.gameType,
      players: session.players,
      spectatorsCount: session.spectatorUserIds.size,
      status: session.status,
    });
    return this.sessions.projectView(session.id, body.userId);
  }

  @SubscribeMessage('game:start')
  handleStart(
    @MessageBody() body: { sessionId: string; userId: string },
  ) {
    const session = this.sessions.startSession(body.sessionId, body.userId);
    const payload = this.sessions.projectView(session.id, null);
    this.server.to(`game:${session.id}`).emit('game:started', payload);
    return payload;
  }

  @SubscribeMessage('game:action')
  handleAction(
    @MessageBody()
    body: { sessionId: string; userId: string; actionId: string; payload: unknown },
  ) {
    const result = this.sessions.applyAction(
      body.sessionId,
      body.userId,
      body.actionId,
      body.payload,
    );
    if (!result.ok) {
      return { ok: false, code: result.code, message: result.message };
    }
    const view = this.sessions.projectView(body.sessionId, null);
    this.server.to(`game:${body.sessionId}`).emit('game:state_updated', {
      ...view,
      lastActionSummary: result.summary,
    });
    if (result.session.outcome) {
      this.server.to(`game:${body.sessionId}`).emit('game:finished', {
        sessionId: result.session.id,
        gameType: result.session.gameType,
        outcome: result.session.outcome,
      });
    }
    return { ok: true, ...view };
  }

  @SubscribeMessage('game:leave')
  handleLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { sessionId: string; userId: string },
  ) {
    const session = this.sessions.leaveSession(body.sessionId, body.userId);
    client.leave(`game:${session.id}`);
    // NOTE: intentionally does NOT leave room:{roomId} — voice audio stays active!
    const view = this.sessions.projectView(session.id, null);
    this.server.to(`game:${session.id}`).emit('game:state_updated', view);
    return { ok: true, status: session.status };
  }

  /**
   * 1v1 Challenge System inside a live voice room (supports RPS, Tic-Tac-Toe, Chess, etc.)
   * Does NOT disconnect either player from voice audio.
   */
  @SubscribeMessage('game:challenge_send')
  handleChallengeSend(
    @MessageBody()
    body: {
      roomId: string;
      fromUserId: string;
      fromNickname: string;
      toUserId: string;
      gameType: GameType;
    },
  ) {
    const session = this.sessions.createSession(
      body.roomId,
      { userId: body.fromUserId, nickname: body.fromNickname },
      body.gameType,
      { isChallenge1v1: true, invitedUserId: body.toUserId },
    );
    this.server.to(`room:${body.roomId}`).emit('game:challenge_received', {
      sessionId: session.id,
      roomId: body.roomId,
      fromUserId: body.fromUserId,
      fromNickname: body.fromNickname,
      toUserId: body.toUserId,
      gameType: body.gameType,
      expiresInSec: 30,
    });
    return { ok: true, sessionId: session.id };
  }

  @SubscribeMessage('game:challenge_respond')
  handleChallengeRespond(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: {
      sessionId: string;
      userId: string;
      nickname: string;
      accept: boolean;
    },
  ) {
    const session = this.sessions.getSession(body.sessionId);
    if (!body.accept) {
      session.status = 'cancelled';
      session.endedAt = new Date().toISOString();
      this.server.to(`room:${session.roomId}`).emit('game:challenge_declined', {
        sessionId: session.id,
        byUserId: body.userId,
      });
      return { ok: true, accepted: false };
    }
    this.sessions.joinSession(session.id, { userId: body.userId, nickname: body.nickname });
    client.join(`game:${session.id}`);
    this.sessions.startSession(session.id, session.createdBy);
    const payload = this.sessions.projectView(session.id, null);
    this.server.to(`game:${session.id}`).emit('game:started', payload);
    this.server.to(`room:${session.roomId}`).emit('room:active_game_updated', {
      roomId: session.roomId,
      activeGame: {
        id: session.id,
        gameType: session.gameType,
        status: session.status,
        playersCount: session.players.length,
      },
    });
    return { ok: true, accepted: true, ...payload };
  }

  @SubscribeMessage('game:rematch')
  handleRematch(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { previousSessionId: string; userId: string; nickname: string },
  ) {
    const prev = this.sessions.getSession(body.previousSessionId);
    const next = this.sessions.createSession(
      prev.roomId,
      { userId: body.userId, nickname: body.nickname },
      prev.gameType,
      { ...prev.config, rematchOf: prev.id },
    );
    client.join(`game:${next.id}`);
    this.server.to(`room:${prev.roomId}`).emit('game:rematch_proposed', {
      previousSessionId: prev.id,
      newSessionId: next.id,
      byUserId: body.userId,
      gameType: next.gameType,
    });
    return this.sessions.projectView(next.id, body.userId);
  }
}
