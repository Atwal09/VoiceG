# Database Design Proposal

**Primary Store:** PostgreSQL 16 (single source of truth for all durable, relational, and financial data)  
**Ephemeral Store:** Redis 7 (presence, room heartbeats, mic queues, leaderboards, rate limits, Socket.IO pub/sub, BullMQ)  
**Status:** Conceptual proposal only — **no migrations or SQL files created yet**.

---

## 1. Initial Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--|| USER_PROFILES : has
    USERS ||--o{ SESSIONS : holds
    USERS ||--o{ FOLLOWS : follows
    USERS ||--o{ FRIENDSHIPS : friends
    USERS ||--o{ MESSAGES : sends
    USERS ||--|| WALLETS : owns
    WALLETS ||--o{ WALLET_LEDGER : records
    USERS ||--o{ PAYMENT_ORDERS : places
    USERS ||--o{ VIP_SUBSCRIPTIONS : subscribes
    VIP_LEVELS ||--o{ VIP_SUBSCRIPTIONS : defines

    USERS ||--o{ ROOMS : owns
    ROOM_CATEGORIES ||--o{ ROOMS : categorizes
    ROOMS ||--o{ ROOM_SEATS : contains
    ROOMS ||--o{ ROOM_MEMBERS : hosts
    ROOMS ||--o{ ROOM_BANS : enforces

    GIFT_CATEGORIES ||--o{ GIFTS : groups
    GIFTS ||--o{ GIFT_TRANSACTIONS : sent_as
    USERS ||--o{ GIFT_TRANSACTIONS : sends_receives

    AGENCIES ||--o{ AGENTS : employs
    AGENCIES ||--o{ HOSTS : manages
    AGENTS ||--o{ HOSTS : recruits
    USERS ||--o| HOSTS : becomes
    HOSTS ||--o{ HOST_EARNINGS : earns
    AGENCIES ||--o{ COMMISSIONS : receives
    AGENTS ||--o{ COMMISSIONS : receives
    HOSTS ||--o{ WITHDRAWAL_REQUESTS : requests

    USERS ||--o{ REPORTS : files
    ADMIN_USERS ||--o{ MODERATION_ACTIONS : executes
    ADMIN_USERS }o--|| ADMIN_ROLES : assigned
    ADMIN_USERS ||--o{ AUDIT_LOGS : generates
    USERS ||--o{ NOTIFICATIONS : receives

    GAMES ||--o{ GAME_SESSIONS : spawns
    ROOMS ||--o{ GAME_SESSIONS : hosts
    GAME_SESSIONS ||--o{ GAME_SESSION_PLAYERS : seats
    USERS ||--o{ GAME_SESSION_PLAYERS : plays
    GAME_SESSIONS ||--o{ GAME_MOVES : logs
    GAME_SESSIONS ||--o| GAME_RESULTS : concludes
    USERS ||--o{ USER_GAME_STATS : aggregates
```

---

## 2. Core Table Groups & Key Design Decisions

### Identity, Profiles & Social
- `users`: `id (UUID PK)`, `public_id (BIGINT UNIQUE — short copyable ID)`, `phone_e164 UNIQUE`, `email UNIQUE`, `password_hash`, `status (active|suspended|banned)`, `role_flags`, `created_at`.
- `user_profiles`: `user_id (PK/FK)`, `username UNIQUE`, `nickname`, `avatar_url`, `cover_url`, `bio`, `age/birth_date`, `gender`, `country_code`, `locale (en|ar)`, `xp`, `level`, `active_frame_id`, `active_entry_effect_id`.
- `user_auth_providers`: links Google/Apple/Facebook OAuth identities cleanly to one `user_id`.
- `sessions`: `id`, `user_id`, `refresh_token_hash`, `device_id`, `platform`, `ip`, `revoked_at`, `expires_at`.
- `follows` / `friendships` / `user_blocks`: composite PKs with `created_at`, `status` (pending/accepted/rejected).
- `messages`: `id`, `conversation_id`, `sender_id`, `body`, `media_url`, `msg_type`, `read_at`, `created_at` (indexed by `(conversation_id, created_at DESC)`).

### Voice Rooms & Mic Seats
- `room_categories`: localized JSONB names (`{"en": "...", "ar": "..."}`), sort order, `is_active`.
- `rooms`: `id`, `owner_id`, `category_id`, `name`, `description`, `cover_url`, `bg_url`, `visibility (public|private)`, `password_hash`, `max_seats (default 20+)`, `rtc_channel_id UNIQUE`, `status`, `popularity_score`.
- `room_seats`: `(room_id, seat_index)` PK, `occupant_user_id`, `is_locked`, `is_muted_by_host`, `is_self_muted`, `state_version`, `updated_at`.
- `room_members`: `(room_id, user_id)`, `role (owner|moderator|speaker|listener)`, `is_text_muted`, `joined_at`.
- `room_bans`: `room_id`, `user_id`, `banned_by`, `reason`, `expires_at`.

### Gifts, Wallet & Payments (**Financial Core — Server-Authoritative**)
- `gift_categories` & `gifts`: localized names, `price_coins (BIGINT)`, `animation_type (pag|lottie|mp4|static)`, `animation_url`, `sfx_url`, `tier (standard|premium|exclusive|vip|seasonal)`, `is_active`.
- `gift_transactions`: `id`, `idempotency_key UNIQUE`, `sender_id`, `receiver_id`, `room_id NULL`, `gift_id`, `quantity`, `unit_price_coins`, `total_coins`, `created_at`.
- `wallets`: `user_id (PK)`, `coin_balance (BIGINT CHECK >= 0)`, `earning_balance (BIGINT CHECK >= 0)`, `reserved_earning_balance (BIGINT CHECK >= 0)`, `version (INT optimistic lock fallback)`, `updated_at`.
- `wallet_ledger` (**append-only, NEVER UPDATE/DELETE**): `id`, `wallet_user_id`, `bucket (coins|earnings|reserved_earnings)`, `delta (BIGINT)`, `balance_after (BIGINT)`, `entry_type (recharge|gift_send|gift_receive|vip_purchase|commission|withdraw_reserve|withdraw_paid|withdraw_refund|admin_adjust)`, `reference_type`, `reference_id`, `idempotency_key UNIQUE`, `metadata (JSONB)`, `created_at`.
- `coin_packages`: `id`, `sku_google`, `sku_apple`, `coins`, `bonus_coins`, `price_usd_cents`, `promo_label`, `is_active`.
- `payment_orders`: `id`, `user_id`, `package_id`, `provider (google_play|apple_iap|web)`, `provider_txn_id UNIQUE`, `status (pending|verified|credited|failed|refunded)`, `amount_cents`, `currency`, `raw_receipt_ref`, `created_at`.

### VIP, Agency, Agent, Host & Withdrawals
- `vip_levels`: `id`, `tier_rank`, `name_i18n`, `duration_days`, `price_coins`, `privileges (JSONB)`, `badge_url`, `frame_url`, `entry_effect_url`.
- `vip_subscriptions`: `id`, `user_id`, `vip_level_id`, `starts_at`, `expires_at`, `status`.
- `agencies`: `id`, `owner_user_id`, `name`, `code UNIQUE`, `status (pending|approved|rejected|suspended)`, `commission_rate_bps (basis points — avoids float errors!)`, `monthly_target`.
- `agents`: `id`, `agency_id`, `user_id`, `commission_rate_bps`, `status`.
- `hosts`: `id`, `user_id UNIQUE`, `agency_id`, `agent_id NULL`, `verification_status`, `commission_rate_bps`, `monthly_target`, `joined_at`.
- `host_activity_logs`: `id`, `host_id`, `room_id`, `started_at`, `ended_at`, `valid_seconds` (aggregated daily for salary/target reports).
- `commission_policies`: versioned rules (`scope`, `target_id`, `rate_bps`, `effective_from`).
- `commissions`: `id`, `source_gift_txn_id`, `beneficiary_type (host|agent|agency|platform)`, `beneficiary_id`, `rate_bps_snapshot`, `amount_earnings`, `created_at`.
- `withdrawal_requests`: `id`, `requester_type (host|agency|agent)`, `requester_id`, `amount_earnings`, `payout_method`, `payout_details_encrypted`, `status (pending|approved|paid|rejected)`, `reviewed_by`, `reviewed_at`, `note`.

### In-Room Multiplayer Games (V1 — 6 Games)
- `games`: `id`, `game_type UNIQUE (tic_tac_toe|quiz_battle|word_guess|rps|chess|ludo)`, `name_i18n (JSONB)`, `min_players`, `max_players`, `default_config (JSONB)`, `is_enabled`, `sort_order`.
- `game_sessions`: `id (UUID PK)`, `room_id (FK -> rooms)`, `game_type`, `created_by (FK -> users)`, `status (lobby|active|paused|finished|cancelled)`, `config (JSONB)`, `current_seq (INT)`, `state_snapshot (JSONB — persisted on finish/checkpoints)`, `rematch_of_session_id NULL`, `started_at`, `ended_at`, `created_at`.
- `game_session_players`: `(session_id, user_id)` PK, `seat_color_or_slot`, `is_spectator`, `is_ready`, `score`, `final_rank`, `status (joined|playing|left|forfeited)`.
- `game_moves`: `id`, `session_id (FK)`, `seq (INT)`, `player_id (FK)`, `action_id UNIQUE (idempotency)`, `move_type`, `payload (JSONB)`, `created_at` (indexed by `(session_id, seq)` — powers Chess PGN replay & audit).
- `game_results`: `session_id (PK/FK)`, `winner_user_ids (UUID[])`, `is_draw`, `reason (checkmate|stalemate|draw_agreement|threefold|fifty_move|insufficient_material|normal_win|timeout|forfeit|rounds_completed)`, `summary (JSONB)`, `created_at`.
- `user_game_stats`: `(user_id, game_type)` PK, `matches_played`, `wins`, `losses`, `draws`, `total_score`, `rating (nullable INT — optional ELO for Chess)`, `updated_at`.
- `quiz_questions`: `id`, `category`, `difficulty`, `locale (en|ar)`, `question_text`, `options (JSONB[4])`, `correct_index (SMALLINT)`, `is_active`.
- `word_bank`: `id`, `category`, `difficulty`, `locale (en|ar)`, `word (normalized)`, `hint_i18n`, `is_active`.

### Moderation, Notifications, Admin & Audit
- `reports`: `id`, `reporter_id`, `target_type (user|room|message|profile)`, `target_id`, `reason`, `evidence_urls (JSONB)`, `status`, `assigned_admin_id`.
- `moderation_actions`: `id`, `admin_id`, `target_type`, `target_id`, `action (warn|mute|kick|suspend|ban|unban)`, `reason`, `expires_at`, `created_at`.
- `notifications`: `id`, `user_id`, `type`, `title_i18n`, `body_i18n`, `deep_link`, `read_at`, `created_at`.
- `admin_roles`, `admin_permissions`, `admin_users`, `audit_logs` (**append-only**).
- `cms_banners`, `cms_announcements`, `app_configs`, `translations (key, locale, value)`.

---

## 3. Financial Integrity Rules
1. **No floating-point money:** Store coins/earnings as `BIGINT` minor units and commission percentages as **basis points (`INT`, e.g. `1500` = `15.00%`)**.
2. **Idempotency everywhere:** Every recharge, gift send, withdrawal, and admin adjustment requires a unique `idempotency_key`.
3. **Immutable ledger:** Corrections always create a **reversing/adjusting ledger entry**, never mutating past rows.
4. **Reconciliation job:** Nightly BullMQ job verifies `wallets.coin_balance == SUM(wallet_ledger.delta)` for active wallets and alerts Sentry on any drift.
