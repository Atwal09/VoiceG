import { randomInt, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AppRole } from './roles.decorator';
import { AuthTokenPayload } from './jwt-auth.guard';
import { SmsProvider } from '../../infra/providers';

interface AuthAccount {
  id: string;
  email?: string;
  phone?: string;
  nickname: string;
  passwordHash: string;
  role: AppRole;
  createdAt: string;
}

interface OtpChallenge {
  codeHash: string;
  expiresAtMs: number;
  attempts: number;
}

@Injectable()
export class AuthService {
  private readonly accounts = new Map<string, AuthAccount>();
  private readonly revokedRefreshJtis = new Set<string>();
  private readonly otpChallenges = new Map<string, OtpChallenge>();

  private readonly accessSecret =
    process.env.JWT_ACCESS_SECRET ?? 'dev-only-change-me-access-secret';
  private readonly refreshSecret =
    process.env.JWT_REFRESH_SECRET ?? 'dev-only-change-me-refresh-secret';

  constructor(
    private readonly jwt: JwtService,
    private readonly sms?: SmsProvider,
  ) {}

  async registerEmail(input: {
    email: string;
    password: string;
    nickname: string;
    role?: AppRole;
  }) {
    const email = input.email.trim().toLowerCase();
    if (!email.includes('@')) throw new BadRequestException('Invalid email');
    if (input.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }
    for (const acc of this.accounts.values()) {
      if (acc.email === email) throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const account: AuthAccount = {
      id: randomUUID(),
      email,
      nickname: input.nickname.trim() || email.split('@')[0],
      passwordHash,
      role: input.role ?? 'user',
      createdAt: new Date().toISOString(),
    };
    this.accounts.set(account.id, account);
    return this.issueTokens(account);
  }

  async loginEmail(input: { email: string; password: string }) {
    const email = input.email.trim().toLowerCase();
    const account = [...this.accounts.values()].find((a) => a.email === email);
    if (!account) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const valid = await bcrypt.compare(input.password, account.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issueTokens(account);
  }

  async requestOtp(phone: string) {
    const normalized = phone.trim();
    if (normalized.length < 8) throw new BadRequestException('Invalid phone number');
    const code = String(randomInt(100000, 999999));
    const codeHash = await bcrypt.hash(code, 8);
    this.otpChallenges.set(normalized, {
      codeHash,
      expiresAtMs: Date.now() + 5 * 60_000,
      attempts: 0,
    });
    const delivery = this.sms
      ? await this.sms.sendOtp(normalized, code)
      : { provider: 'unconfigured', delivered: false };
    return {
      sent: true,
      delivered: delivery.delivered,
      provider: delivery.provider,
      expiresInSec: 300,
      ...(process.env.NODE_ENV !== 'production' ? { devOtp: code } : {}),
    };
  }

  async verifyOtp(phone: string, code: string, nickname?: string) {
    const normalized = phone.trim();
    const challenge = this.otpChallenges.get(normalized);
    if (!challenge || challenge.expiresAtMs < Date.now()) {
      throw new UnauthorizedException('OTP expired or not found');
    }
    challenge.attempts += 1;
    if (challenge.attempts > 5) {
      this.otpChallenges.delete(normalized);
      throw new UnauthorizedException('Too many invalid OTP attempts');
    }
    const match = await bcrypt.compare(code.trim(), challenge.codeHash);
    if (!match) throw new UnauthorizedException('Invalid OTP code');

    this.otpChallenges.delete(normalized);
    let account = [...this.accounts.values()].find((a) => a.phone === normalized);
    if (!account) {
      account = {
        id: randomUUID(),
        phone: normalized,
        nickname: nickname?.trim() || `User-${normalized.slice(-4)}`,
        passwordHash: '',
        role: 'user',
        createdAt: new Date().toISOString(),
      };
      this.accounts.set(account.id, account);
    }
    return this.issueTokens(account);
  }

  refresh(refreshToken: string) {
    let payload: AuthTokenPayload;
    try {
      payload = this.jwt.verify<AuthTokenPayload>(refreshToken, {
        secret: this.refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (payload.typ !== 'refresh' || this.revokedRefreshJtis.has(payload.jti)) {
      throw new UnauthorizedException('Refresh token has been revoked');
    }
    const account = this.accounts.get(payload.sub);
    if (!account) throw new UnauthorizedException('Account no longer exists');

    // Rotate refresh token: revoke previous jti immediately
    this.revokedRefreshJtis.add(payload.jti);
    return this.issueTokens(account);
  }

  logout(refreshToken: string) {
    try {
      const payload = this.jwt.verify<AuthTokenPayload>(refreshToken, {
        secret: this.refreshSecret,
      });
      this.revokedRefreshJtis.add(payload.jti);
    } catch {
      // Already expired/invalid — treat as logged out
    }
    return { loggedOut: true };
  }

  private issueTokens(account: AuthAccount) {
    const accessPayload: AuthTokenPayload = {
      sub: account.id,
      role: account.role,
      nickname: account.nickname,
      typ: 'access',
      jti: randomUUID(),
    };
    const refreshPayload: AuthTokenPayload = {
      ...accessPayload,
      typ: 'refresh',
      jti: randomUUID(),
    };
    return {
      accessToken: this.jwt.sign(accessPayload, {
        secret: this.accessSecret,
        expiresIn: '15m',
      }),
      refreshToken: this.jwt.sign(refreshPayload, {
        secret: this.refreshSecret,
        expiresIn: '30d',
      }),
      user: {
        id: account.id,
        email: account.email,
        phone: account.phone,
        nickname: account.nickname,
        role: account.role,
      },
    };
  }
}
