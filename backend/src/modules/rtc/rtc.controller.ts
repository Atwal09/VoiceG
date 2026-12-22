import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { RtcRole, RtcTokenService } from './rtc-token.service';
import { PlatformStoreService } from '../platform/platform.store';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('rooms')
export class RtcController {
  constructor(
    private readonly rtcTokens: RtcTokenService,
    private readonly store: PlatformStoreService,
  ) {}

  @Post(':id/rtc-token')
  @UseGuards(JwtAuthGuard)
  issueRoomToken(
    @Param('id') roomId: string,
    @Body() body: { userId: string; role?: RtcRole },
  ) {
    const room = this.store.getRoom(roomId);
    const isSeated = room.seats.some((s) => s.occupantUserId === body.userId);
    // Server enforces role: only seated speakers receive `publisher` tokens!
    const effectiveRole: RtcRole = isSeated ? (body.role ?? 'publisher') : 'listener';
    return this.rtcTokens.issueToken({
      channelId: `room_${room.id}`,
      userId: body.userId,
      role: effectiveRole,
    });
  }
}
