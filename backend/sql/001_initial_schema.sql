-- Social Gaming & Live Voice Chat Platform — Production PostgreSQL 16 Schema
-- Matches DATABASE_DESIGN_PROPOSAL.md (Payments deferred; ledger & idempotency enforced)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id BIGINT UNIQUE GENERATED ALWAYS AS IDENTITY (START WITH 100001),
  phone_e164 TEXT UNIQUE,
  email TEXT UNIQUE,
  password_hash TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  nickname TEXT NOT NULL,
  avatar_url TEXT,
  cover_url TEXT,
  bio TEXT DEFAULT '',
  gender TEXT,
  country_code CHAR(2) NOT NULL DEFAULT 'AE',
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ar')),
  xp BIGINT NOT NULL DEFAULT 0,
  level INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_profiles_nickname_trgm ON user_profiles USING gin (nickname gin_trgm_ops);

CREATE TABLE wallets (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  coin_balance BIGINT NOT NULL DEFAULT 0 CHECK (coin_balance >= 0),
  earning_balance BIGINT NOT NULL DEFAULT 0 CHECK (earning_balance >= 0),
  reserved_earning_balance BIGINT NOT NULL DEFAULT 0 CHECK (reserved_earning_balance >= 0),
  version INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE wallet_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_user_id UUID NOT NULL REFERENCES wallets(user_id),
  bucket TEXT NOT NULL CHECK (bucket IN ('coins', 'earnings', 'reserved_earnings')),
  delta BIGINT NOT NULL,
  balance_after BIGINT NOT NULL,
  entry_type TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_ledger_user_created ON wallet_ledger (wallet_user_id, created_at DESC);

CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Chat',
  cover_url TEXT,
  bg_url TEXT,
  is_private BOOLEAN NOT NULL DEFAULT false,
  password_hash TEXT,
  max_seats INT NOT NULL DEFAULT 20 CHECK (max_seats >= 20),
  rtc_channel_id TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE room_seats (
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  seat_index INT NOT NULL,
  occupant_user_id UUID REFERENCES users(id),
  is_locked BOOLEAN NOT NULL DEFAULT false,
  is_muted_by_host BOOLEAN NOT NULL DEFAULT false,
  is_self_muted BOOLEAN NOT NULL DEFAULT false,
  state_version BIGINT NOT NULL DEFAULT 1,
  PRIMARY KEY (room_id, seat_index)
);

CREATE TABLE gifts (
  id TEXT PRIMARY KEY,
  name_i18n JSONB NOT NULL,
  category TEXT NOT NULL,
  price_coins BIGINT NOT NULL CHECK (price_coins > 0),
  animation_type TEXT NOT NULL CHECK (animation_type IN ('pag', 'lottie', 'mp4', 'static')),
  animation_url TEXT,
  sfx_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE games (
  id TEXT PRIMARY KEY,
  game_type TEXT UNIQUE NOT NULL CHECK (game_type IN ('tic_tac_toe','quiz_battle','word_guess','rps','chess','ludo')),
  name_i18n JSONB NOT NULL,
  min_players INT NOT NULL,
  max_players INT NOT NULL,
  default_config JSONB NOT NULL DEFAULT '{}',
  is_enabled BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  game_type TEXT NOT NULL REFERENCES games(game_type),
  created_by UUID NOT NULL REFERENCES users(id),
  status TEXT NOT NULL CHECK (status IN ('lobby','active','paused','finished','cancelled')),
  current_seq INT NOT NULL DEFAULT 0,
  config JSONB NOT NULL DEFAULT '{}',
  state_snapshot JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ
);

CREATE TABLE game_moves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  seq INT NOT NULL,
  player_id UUID NOT NULL REFERENCES users(id),
  action_id TEXT NOT NULL UNIQUE,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_game_moves_session_seq ON game_moves (session_id, seq);

CREATE TABLE game_results (
  session_id UUID PRIMARY KEY REFERENCES game_sessions(id) ON DELETE CASCADE,
  winner_user_ids UUID[] NOT NULL DEFAULT '{}',
  is_draw BOOLEAN NOT NULL DEFAULT false,
  reason TEXT NOT NULL,
  scores JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL DEFAULT 'general',
  locale TEXT NOT NULL CHECK (locale IN ('en', 'ar')),
  question_text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_index SMALLINT NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE word_bank (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  locale TEXT NOT NULL CHECK (locale IN ('en', 'ar')),
  word TEXT NOT NULL,
  hint TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES users(id),
  target_type TEXT NOT NULL CHECK (target_type IN ('user','room','message')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  diff JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
