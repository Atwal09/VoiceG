import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';

interface Bucket {
  count: number;
  resetAtMs: number;
}

/**
 * Lightweight in-memory fixed-window rate limiter guard.
 * Swap backing store to Redis INCR + EXPIRE for multi-instance production deployments.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();
  private readonly limit = Number(process.env.RATE_LIMIT_MAX ?? 60);
  private readonly windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000);

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ ip?: string; path?: string; method?: string }>();
    const key = `${req.ip ?? 'unknown'}:${req.method ?? 'GET'}:${req.path ?? '/'}`;
    const now = Date.now();
    const existing = this.buckets.get(key);

    if (!existing || existing.resetAtMs <= now) {
      this.buckets.set(key, { count: 1, resetAtMs: now + this.windowMs });
      return true;
    }

    existing.count += 1;
    if (existing.count > this.limit) {
      throw new HttpException(
        { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
