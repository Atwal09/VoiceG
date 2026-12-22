import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { GameRegistryService } from './engine/game-registry.service';
import { GameSessionService } from './engine/game-session.service';
import { GameType } from './engine/game-session.types';

@Controller('games')
export class GamesController {
  constructor(
    private readonly registry: GameRegistryService,
    private readonly sessions: GameSessionService,
  ) {}

  @Get()
  listGames() {
    return { games: this.registry.listCatalog() };
  }

  @Get('sessions')
  listSessions(@Query('roomId') roomId?: string) {
    const list = roomId
      ? this.sessions.listActiveInRoom(roomId)
      : this.sessions.listAllSessions();
    return {
      sessions: list.map((s) => this.sessions.projectView(s.id, null)),
    };
  }

  @Post('sessions')
  createSession(
    @Body()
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
    return this.sessions.projectView(session.id, body.userId);
  }

  @Post('sessions/:id/join')
  joinSession(
    @Param('id') id: string,
    @Body() body: { userId: string; nickname: string; asSpectator?: boolean },
  ) {
    this.sessions.joinSession(id, { userId: body.userId, nickname: body.nickname }, body.asSpectator);
    return this.sessions.projectView(id, body.userId);
  }

  @Post('sessions/:id/start')
  startSession(@Param('id') id: string, @Body() body: { userId: string }) {
    this.sessions.startSession(id, body.userId);
    return this.sessions.projectView(id, body.userId);
  }

  @Post('sessions/:id/action')
  applyAction(
    @Param('id') id: string,
    @Body() body: { userId: string; actionId: string; payload: unknown },
  ) {
    return this.sessions.applyAction(id, body.userId, body.actionId, body.payload);
  }

  @Get('sessions/:id')
  getSession(@Param('id') id: string, @Query('viewerId') viewerId?: string) {
    return this.sessions.projectView(id, viewerId ?? null);
  }
}
