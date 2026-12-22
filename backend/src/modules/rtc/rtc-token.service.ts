import { createHmac, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';

export type RtcRole = 'listener' | 'publisher';

export interface RtcTokenResponse {
  provider: 'zego' | 'agora' | 'dev_mock';
  channelId: string;
  userId: string;
  role: RtcRole;
  token: string;
  expiresAt: string;
  appId: string;
}

/**
 * Server-side RTC token signing service.
 * Keeps ZEGO_SERVER_SECRET / AGORA_APP_CERTIFICATE strictly on the backend.
 * Upgrades users from `listener` -> `publisher` when approved onto a mic seat.
 */
@Injectable()
export class RtcTokenService {
  issueToken(input: {
    channelId: string;
    userId: string;
    role: RtcRole;
    ttlSec?: number;
  }): RtcTokenResponse {
    const ttlSec = Math.max(60, Math.min(86_400, input.ttlSec ?? 3600));
    const expiresAtMs = Date.now() + ttlSec * 1000;
    const appId = process.env.ZEGO_APP_ID || '0';
    const secret = process.env.ZEGO_SERVER_SECRET;
    const provider =
      process.env.RTC_PROVIDER === 'agora'
        ? 'agora'
        : secret
          ? 'zego'
          : 'dev_mock';

    const payload = {
      appId,
      channelId: input.channelId,
      userId: input.userId,
      role: input.role,
      nonce: randomBytes(8).toString('hex'),
      exp: Math.floor(expiresAtMs / 1000),
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const signingKey = secret || 'dev-only-rtc-signing-key';
    const signature = createHmac('sha256', signingKey).update(encoded).digest('base64url');

    return {
      provider,
      channelId: input.channelId,
      userId: input.userId,
      role: input.role,
      token: `${encoded}.${signature}`,
      expiresAt: new Date(expiresAtMs).toISOString(),
      appId,
    };
  }

  verifySignedToken(token: string): { valid: boolean; role?: RtcRole; channelId?: string } {
    const parts = token.split('.');
    if (parts.length !== 2) return { valid: false };
    const [encoded, providedSig] = parts;
    const signingKey = process.env.ZEGO_SERVER_SECRET || 'dev-only-rtc-signing-key';
    const expectedSig = createHmac('sha256', signingKey).update(encoded).digest('base64url');
    if (providedSig !== expectedSig) return { valid: false };
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
        role: RtcRole;
        channelId: string;
        exp: number;
      };
      if (parsed.exp < Math.floor(Date.now() / 1000)) return { valid: false };
      return { valid: true, role: parsed.role, channelId: parsed.channelId };
    } catch {
      return { valid: false };
    }
  }
}
