import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from './infra/database.service';
import { RedisService } from './infra/redis.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  async check() {
    const [postgres, redis] = await Promise.all([
      this.db.healthCheck(),
      this.redis.healthCheck(),
    ]);
    return {
      status: postgres.ok && redis.ok ? 'ok' : 'degraded',
      service: 'social-gaming-backend',
      paymentsEnabled: process.env.PAYMENTS_ENABLED === 'true',
      postgres,
      redis,
      timestamp: new Date().toISOString(),
    };
  }
}
