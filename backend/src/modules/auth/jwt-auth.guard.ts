import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AppRole } from './roles.decorator';

export interface AuthTokenPayload {
  sub: string;
  role: AppRole;
  nickname: string;
  typ: 'access' | 'refresh';
  jti: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: AuthTokenPayload;
    }>();
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing Bearer token');
    }
    const token = header.slice('Bearer '.length).trim();
    try {
      const payload = this.jwt.verify<AuthTokenPayload>(token, {
        secret: process.env.JWT_ACCESS_SECRET ?? 'dev-only-change-me-access-secret',
      });
      if (payload.typ !== 'access') {
        throw new UnauthorizedException('Invalid token type');
      }
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
