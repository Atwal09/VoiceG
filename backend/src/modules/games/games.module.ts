import { Module, OnModuleInit } from '@nestjs/common';
import { GamesController } from './games.controller';
import { GamesGateway } from './games.gateway';
import { GameRegistryService } from './engine/game-registry.service';
import { GameSessionService } from './engine/game-session.service';
import { TicTacToePlugin } from './plugins/tic-tac-toe.plugin';
import { RpsPlugin } from './plugins/rps.plugin';
import { QuizBattlePlugin } from './plugins/quiz-battle.plugin';
import { WordGuessPlugin } from './plugins/word-guess.plugin';
import { ChessPlugin } from './plugins/chess.plugin';
import { LudoPlugin } from './plugins/ludo.plugin';

@Module({
  controllers: [GamesController],
  providers: [GameRegistryService, GameSessionService, GamesGateway],
  exports: [GameRegistryService, GameSessionService],
})
export class GamesModule implements OnModuleInit {
  constructor(private readonly registry: GameRegistryService) {}

  onModuleInit(): void {
    this.registry.register(new TicTacToePlugin());
    this.registry.register(new QuizBattlePlugin());
    this.registry.register(new WordGuessPlugin());
    this.registry.register(new RpsPlugin());
    this.registry.register(new ChessPlugin());
    this.registry.register(new LudoPlugin());
  }
}
