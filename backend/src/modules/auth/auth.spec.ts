import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { RolesGuard } from './roles.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';

describe('AuthService & RBAC Security', () => {
  const jwt = new JwtService();
  let auth: AuthService;

  beforeEach(() => {
    auth = new AuthService(jwt);
  });

  test('registers user with hashed password, logs in, and rejects bad password', async () => {
    const reg = await auth.registerEmail({
      email: 'player@test.local',
      password: 'StrongPassword123!',
      nickname: 'Player One',
    });
    expect(reg.accessToken).toBeDefined();
    expect(reg.refreshToken).toBeDefined();

    const login = await auth.loginEmail({
      email: 'player@test.local',
      password: 'StrongPassword123!',
    });
    expect(login.user.email).toBe('player@test.local');

    await expect(
      auth.loginEmail({ email: 'player@test.local', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  test('rotates refresh token and rejects replayed/revoked refresh token', async () => {
    const reg = await auth.registerEmail({
      email: 'rotate@test.local',
      password: 'StrongPassword123!',
      nickname: 'Rotate User',
    });
    const next = auth.refresh(reg.refreshToken);
    expect(next.refreshToken).toBeDefined();
    expect(next.refreshToken).not.toBe(reg.refreshToken);

    // Replaying the old refresh token MUST fail
    expect(() => auth.refresh(reg.refreshToken)).toThrow(UnauthorizedException);

    // Logging out revokes the new token too
    auth.logout(next.refreshToken);
    expect(() => auth.refresh(next.refreshToken)).toThrow(UnauthorizedException);
  });

  test('OTP flow issues code, rejects wrong code, and succeeds with valid code', async () => {
    const req = await auth.requestOtp('+971501234567');
    expect(req.sent).toBe(true);
    expect(req.devOtp).toHaveLength(6);

    await expect(auth.verifyOtp('+971501234567', '000000')).rejects.toThrow(
      UnauthorizedException,
    );

    const ok = await auth.verifyOtp('+971501234567', req.devOtp!, 'Sara');
    expect(ok.user.nickname).toBe('Sara');
    expect(ok.accessToken).toBeDefined();
  });

  test('RolesGuard blocks standard users from admin-only endpoints', () => {
    const reflector = {
      getAllAndOverride: () => ['super_admin'],
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    const ctxForUser = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => ({ user: { role: 'user' } }) }),
    } as unknown as ExecutionContext;
    expect(() => guard.canActivate(ctxForUser)).toThrow(ForbiddenException);

    const ctxForAdmin = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => ({ user: { role: 'super_admin' } }) }),
    } as unknown as ExecutionContext;
    expect(guard.canActivate(ctxForAdmin)).toBe(true);
  });
});
