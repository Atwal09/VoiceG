import { Injectable, BadRequestException } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { RedisService } from './redis.service';

/**
 * Production PostgreSQL + Redis repository layer.
 * Uses ACID transactions with `SELECT ... FOR UPDATE` row locking for all
 * wallet, gift, and commission mutations, matching `backend/sql/001_initial_schema.sql`.
 */
@Injectable()
export class PostgresRepositoryService {
  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  isActive(): boolean {
    return this.db.isEnabled();
  }

  async createUserWithWallet(input: {
    email?: string;
    phoneE164?: string;
    passwordHash?: string;
    nickname: string;
    locale?: 'en' | 'ar';
    starterCoins?: number;
  }) {
    return this.db.withTransaction(async (client) => {
      const uRes = await client.query<{ id: string; public_id: string }>(
        `INSERT INTO users (email, phone_e164, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, public_id`,
        [input.email ?? null, input.phoneE164 ?? null, input.passwordHash ?? null],
      );
      const userId = uRes.rows[0].id;
      await client.query(
        `INSERT INTO user_profiles (user_id, nickname, locale)
         VALUES ($1, $2, $3)`,
        [userId, input.nickname, input.locale ?? 'en'],
      );
      await client.query(
        `INSERT INTO wallets (user_id, coin_balance, earning_balance)
         VALUES ($1, $2, 0)`,
        [userId, input.starterCoins ?? 500],
      );
      return { userId, publicId: Number(uRes.rows[0].public_id) };
    });
  }

  /**
   * Atomic double-entry gift transaction with row-level lock & idempotency guard.
   */
  async executeGiftTransfer(input: {
    senderId: string;
    receiverId: string;
    totalCoins: number;
    hostShareCoins: number;
    referenceId: string;
    idempotencyKey: string;
  }): Promise<{ replayed: boolean; senderBalance: number; receiverEarnings: number }> {
    return this.db.withTransaction(async (client) => {
      const existing = await client.query(
        `SELECT 1 FROM wallet_ledger WHERE idempotency_key = $1`,
        [`${input.idempotencyKey}:send`],
      );
      if (existing.rowCount && existing.rowCount > 0) {
        const sBal = await client.query<{ coin_balance: string }>(
          `SELECT coin_balance FROM wallets WHERE user_id = $1`,
          [input.senderId],
        );
        const rBal = await client.query<{ earning_balance: string }>(
          `SELECT earning_balance FROM wallets WHERE user_id = $1`,
          [input.receiverId],
        );
        return {
          replayed: true,
          senderBalance: Number(sBal.rows[0]?.coin_balance ?? 0),
          receiverEarnings: Number(rBal.rows[0]?.earning_balance ?? 0),
        };
      }

      // Lock rows in deterministic UUID order to prevent deadlocks
      const ordered = [input.senderId, input.receiverId].sort();
      await client.query(
        `SELECT user_id FROM wallets WHERE user_id = ANY($1::uuid[]) ORDER BY user_id FOR UPDATE`,
        [ordered],
      );

      const senderRes = await client.query<{ coin_balance: string }>(
        `SELECT coin_balance FROM wallets WHERE user_id = $1`,
        [input.senderId],
      );
      const currentCoins = Number(senderRes.rows[0]?.coin_balance ?? 0);
      if (currentCoins < input.totalCoins) {
        throw new BadRequestException('Insufficient coin balance');
      }

      const updatedSender = await client.query<{ coin_balance: string }>(
        `UPDATE wallets
         SET coin_balance = coin_balance - $2, version = version + 1, updated_at = now()
         WHERE user_id = $1
         RETURNING coin_balance`,
        [input.senderId, input.totalCoins],
      );
      const updatedReceiver = await client.query<{ earning_balance: string }>(
        `UPDATE wallets
         SET earning_balance = earning_balance + $2, version = version + 1, updated_at = now()
         WHERE user_id = $1
         RETURNING earning_balance`,
        [input.receiverId, input.hostShareCoins],
      );

      const senderBalance = Number(updatedSender.rows[0].coin_balance);
      const receiverEarnings = Number(updatedReceiver.rows[0].earning_balance);

      await client.query(
        `INSERT INTO wallet_ledger (wallet_user_id, bucket, delta, balance_after, entry_type, reference_id, idempotency_key)
         VALUES ($1, 'coins', $2, $3, 'gift_send', $4, $5),
                ($6, 'earnings', $7, $8, 'gift_receive', $4, $9)`,
        [
          input.senderId, -input.totalCoins, senderBalance, input.referenceId, `${input.idempotencyKey}:send`,
          input.receiverId, input.hostShareCoins, receiverEarnings, `${input.idempotencyKey}:recv`,
        ],
      );

      return { replayed: false, senderBalance, receiverEarnings };
    });
  }

  async persistRoom(input: {
    id: string;
    ownerId: string;
    name: string;
    description: string;
    category: string;
    isPrivate: boolean;
    maxSeats: number;
  }) {
    await this.db.withTransaction(async (client) => {
      await client.query(
        `INSERT INTO rooms (id, owner_id, name, description, category, is_private, max_seats, rtc_channel_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING`,
        [
          input.id,
          input.ownerId,
          input.name,
          input.description,
          input.category,
          input.isPrivate,
          input.maxSeats,
          `room_${input.id}`,
        ],
      );
      for (let i = 0; i < input.maxSeats; i++) {
        await client.query(
          `INSERT INTO room_seats (room_id, seat_index, occupant_user_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (room_id, seat_index) DO NOTHING`,
          [input.id, i, i === 0 ? input.ownerId : null],
        );
      }
    });
  }

  async cacheGameState(sessionId: string, state: unknown, ttlSec = 7200) {
    const client = this.redis.getClient();
    if (!client) return;
    await client.set(`game:state:${sessionId}`, JSON.stringify(state), 'EX', ttlSec);
  }

  async getCachedGameState<T>(sessionId: string): Promise<T | null> {
    const client = this.redis.getClient();
    if (!client) return null;
    const raw = await client.get(`game:state:${sessionId}`);
    return raw ? (JSON.parse(raw) as T) : null;
  }

  async persistGameMove(input: {
    sessionId: string;
    seq: number;
    playerId: string;
    actionId: string;
    payload: unknown;
  }) {
    if (!this.db.isEnabled()) return;
    await this.db.query(
      `INSERT INTO game_moves (session_id, seq, player_id, action_id, payload)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       ON CONFLICT (action_id) DO NOTHING`,
      [input.sessionId, input.seq, input.playerId, input.actionId, JSON.stringify(input.payload)],
    );
  }
}
