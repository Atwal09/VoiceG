import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;

  constructor() {
    const url = process.env.REDIS_URL;
    if (url && process.env.ENABLE_REDIS === 'true') {
      this.client = new Redis(url, { maxRetriesPerRequest: 3, lazyConnect: true });
      this.client.on('error', (err) => this.logger.error(`Redis error: ${err.message}`));
      this.logger.log('Redis client initialized');
    } else {
      this.logger.warn('Redis inactive (set ENABLE_REDIS=true and REDIS_URL to enable)');
    }
  }

  isEnabled(): boolean {
    return this.client !== null;
  }

  getClient(): Redis | null {
    return this.client;
  }

  async healthCheck(): Promise<{ enabled: boolean; ok: boolean }> {
    if (!this.client) return { enabled: false, ok: true };
    try {
      const pong = await this.client.ping();
      return { enabled: true, ok: pong === 'PONG' };
    } catch {
      return { enabled: true, ok: false };
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.quit();
    }
  }
}
