import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module';
import { PlatformController } from './platform.controller';
import { PlatformStoreService } from './platform.store';
import { RoomsGateway } from './rooms.gateway';

@Module({
  imports: [GamesModule],
  controllers: [PlatformController],
  providers: [PlatformStoreService, RoomsGateway],
  exports: [PlatformStoreService],
})
export class PlatformModule {}
