import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { InfraModule } from './infra/infra.module';
import { AuthModule } from './modules/auth/auth.module';
import { GamesModule } from './modules/games/games.module';
import { PlatformModule } from './modules/platform/platform.module';
import { RtcModule } from './modules/rtc/rtc.module';
import { SocialModule } from './modules/social/social.module';
import { AgencyModule } from './modules/agency/agency.module';
import { CmsModule } from './modules/cms/cms.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    InfraModule,
    AuthModule,
    GamesModule,
    PlatformModule,
    RtcModule,
    SocialModule,
    AgencyModule,
    CmsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
