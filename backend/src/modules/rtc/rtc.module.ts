import { Module } from '@nestjs/common';
import { PlatformModule } from '../platform/platform.module';
import { RtcController } from './rtc.controller';
import { RtcTokenService } from './rtc-token.service';

@Module({
  imports: [PlatformModule],
  controllers: [RtcController],
  providers: [RtcTokenService],
  exports: [RtcTokenService],
})
export class RtcModule {}
