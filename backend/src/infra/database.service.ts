import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: Pool | null = null;

  constructor() {
    const url = process.env.DATABASE_URL;
    if (url && process.env.ENABLE_POSTGRES === 'true') {
      this.pool = new Pool({ connectionString: url, max: 20 });
      this.logger.log('PostgreSQL pool initialized');
    } else {
      this.logger.warn(
        'PostgreSQL pool inactive (set ENABLE_POSTGRES=true and DATABASE_URL to enable)',
      );
    }
  }

  isEnabled(): boolean {
    return this.pool !== null;
  }

  async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>> {
    if (!this.pool) {
      throw new Error('PostgreSQL pool is not enabled');
    }
    return this.pool.query<T>(text, params);
  }

  /**
   * Executes callback inside an ACID PostgreSQL transaction (for wallets, gifts,
   * commissions, withdrawals). Automatically rolls back on any thrown error.
   */
  async withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    if (!this.pool) {
      throw new Error('PostgreSQL pool is not enabled');
    }
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async healthCheck(): Promise<{ enabled: boolean; ok: boolean }> {
    if (!this.pool) return { enabled: false, ok: true };
    try {
      await this.pool.query('SELECT 1');
      return { enabled: true, ok: true };
    } catch {
      return { enabled: true, ok: false };
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) await this.pool.end();
  }
}
