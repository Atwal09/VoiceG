import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthTokenPayload, JwtAuthGuard } from './jwt-auth.guard';
import { RateLimitGuard } from '../../common/rate-limit.guard';

@Controller('auth')
@UseGuards(RateLimitGuard)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() body: { email: string; password: string; nickname: string }) {
    return this.auth.registerEmail(body);
  }

  @Post('login')
  login(@Body() body: { email: string; password: string }) {
    return this.auth.loginEmail(body);
  }

  @Post('otp/request')
  requestOtp(@Body() body: { phone: string }) {
    return this.auth.requestOtp(body.phone);
  }

  @Post('otp/verify')
  verifyOtp(@Body() body: { phone: string; code: string; nickname?: string }) {
    return this.auth.verifyOtp(body.phone, body.code, body.nickname);
  }

  @Post('refresh')
  refresh(@Body() body: { refreshToken: string }) {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  logout(@Body() body: { refreshToken: string }) {
    return this.auth.logout(body.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: { user: AuthTokenPayload }) {
    return { user: req.user };
  }
}
