# Proposed System Architecture

A **modular monolith backend** (NestJS) paired with a dedicated **background worker process** (BullMQ) — giving clean domain boundaries now without microservice overhead until scale warrants splitting.

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        AND["Android App<br/>Kotlin + Compose + Hilt"]
        ADM["Super Admin & Agency Portal<br/>Next.js + shadcn/ui"]
    end

    subgraph Edge["Edge / Real-Time"]
        CDN["CDN + S3/R2<br/>Avatars, Room Bgs, PAG/Lottie Gifts"]
        RTC["ZEGO Express RTC<br/>(or Agora Audio Cloud)"]
    end

    subgraph Backend["NestJS Modular Backend (Docker / Coolify)"]
        API["REST API Gateway<br/>Auth / RBAC / Validation"]
        WS["Socket.IO Gateway<br/>Rooms, Seats, Chat, Gifts, DM"]
        WRK["BullMQ Worker Process<br/>Push, Expiry, Rollups, Reconciliation"]
        subgraph Modules["Domain Modules"]
            M1["Auth & Sessions"]
            M2["Users & Social"]
            M3["Voice Rooms & Seats"]
            M4["Messaging (DM)"]
            M5["Gifts & Effects"]
            M6["Wallet & Ledger"]
            M7["Payments (IAP)"]
            M8["VIP & Entitlements"]
            M9["Agency / Agent / Host"]
            M10["Moderation & Audit"]
            M11["Game Session Engine (V1)<br/>TTT, Quiz, Word, RPS, Chess, Ludo"]
        end
    end

    subgraph Data["Data Layer"]
        PG[("PostgreSQL 16<br/>Source of Truth & Ledger")]
        RD[("Redis 7<br/>Presence, Seats, ZSET, PubSub, Queues")]
    end

    subgraph Ext["External Services"]
        FCM["Firebase Cloud Messaging"]
        IAP["Google Play / App Store APIs"]
        SMS["SMS OTP & Email Provider"]
        OBS["Sentry & Crashlytics"]
    end

    AND <-->|HTTPS REST| API
    AND <-->|WSS Socket.IO| WS
    AND <-->|UDP/Audio Streams| RTC
    AND -->|Presigned Upload / GET| CDN
    ADM <-->|HTTPS REST| API

    API --> Modules
    WS --> Modules
    WRK --> Modules
    Modules --> PG
    Modules --> RD
    WS <-->|Redis Adapter| RD
    Modules --> RTC
    Modules --> IAP
    Modules --> SMS
    WRK --> FCM
    Backend --> OBS
```

---

## 2. How Critical Flows Work

### A. 20+ Microphone Positions & Room State Synchronization
1. **Source of truth:** Room metadata & seat configuration live in **PostgreSQL** (`rooms`, `room_seats`). Fast live occupancy, mic request queue, speaking status, and socket mapping live in **Redis** hashes/lists with TTL.
2. **Joining a room:**
   - Client calls `POST /rooms/:id/join` (validates password hash if private, ban status, capacity).
   - Server issues a short-lived **ZEGO/Agora RTC token** (listener-only or publisher role depending on seat) + current room snapshot (all 20+ seats, locked/muted states, owner/mods, pinned notice).
   - Client joins Socket.IO room `room:{id}` and initializes `VoiceRoomForegroundService` (Android `FOREGROUND_SERVICE_MICROPHONE` / `MEDIA_PLAYBACK`).
3. **Requesting & taking a mic seat:**
   - Listener sends `seat:request` → pushed to Redis queue → broadcast to owner/mods.
   - Owner/mod sends `seat:approve(userId, seatIndex)` → backend executes **atomic Redis lock/check + DB update** ensuring no two users claim the same seat.
   - Server emits `seat:updated` (with monotonic `stateVersion` so clients discard stale events) and upgrades the user's RTC publish permission/token.
4. **Simultaneous speakers:** ZEGO Express handles mixing/decoding up to 20+ concurrent audio streams; sound-level callbacks run locally at a throttled cadence (~200–300 ms) so Compose only recomposes the small speaking-ring leaf node.
5. **Reconnection:**
   - On network drop, Socket.IO reconnects with exponential backoff and sends `room:sync(lastStateVersion)`.
   - Server sends delta or fresh snapshot.
   - Heartbeat (every 10–15 s, inspired by Hago's `lpf_heartbeat.proto` separating listener vs publisher + `backgroundFlag`) expires ghost seats automatically if a client disconnects abruptly without leaving.

### B. Gift Sending, Wallet Deductions & Transaction Consistency
1. Client sends `POST /gifts/send` with an **Idempotency-Key** header (`clientTxnId`), `giftId`, `receiverId`, `roomId?`, `quantity`.
2. Backend opens a **PostgreSQL transaction**:
   - Checks `idempotency_key` (if already processed, returns cached result — prevents double-charging on retries!).
   - Locks sender wallet row (`SELECT ... FOR UPDATE`), verifies `coin_balance >= totalCost`.
   - Inserts immutable double-entry rows into `wallet_ledger` (sender `-totalCost`, receiver/host earnings `+hostShare`, agency `+agencyShare`, agent `+agentShare`, platform `+platformShare`).
   - Records `gift_transactions` row.
   - Commits atomically.
3. **After commit:** Updates Redis leaderboards (`ZINCRBY` for weekly/monthly senders, receivers, hosts, agencies), increments XP, and broadcasts `gift:sent` over Socket.IO so all room clients trigger the PAG/Lottie animation + sound effect.

### C. Payments & IAP Reconciliation
1. Client completes Google Play Billing purchase → sends `purchaseToken` + `orderId` to `POST /payments/verify/google`.
2. Backend verifies directly with Google Play Developer API (never trusts client status!), checks unique constraint on `provider_txn_id`, credits coins inside a PG ledger transaction, and acknowledges the purchase.
3. **Webhook fallback (RTDN / App Store Server Notifications):** BullMQ handles pending payments, refunds, and chargebacks cleanly.

### D. Host Earnings, Agency Commissions & Withdrawals
- Every eligible gift inside or outside a room records exact commission splits using the **versioned commission policy** active at transaction time (stored directly on the ledger/earning row so historical reports never mutate when admins edit %).
- Host activity tracker aggregates valid voice-room publisher time from heartbeat intervals into daily host summaries via BullMQ.
- Withdrawals move funds atomically from `available_earnings` → `reserved_earnings` on request, and either finalize (`paid`) or release back (`rejected`) on Admin action.

### F. In-Room Multiplayer Games (V1 — 6 Authoritative Games)
- **Full specification:** See `GAME_SYSTEM_ARCHITECTURE.md` and `API_AND_WEBSOCKET_PLAN.md`.
- **Voice continuity:** Games render as a **Compose overlay + collapsible mini-bar** inside `VoiceRoomScreen`. `VoiceRoomForegroundService` (ZEGO/Agora audio) never restarts when joining, minimizing, or leaving a game.
- **Single socket, plugin engine:** All 6 games (`tic_tac_toe`, `quiz_battle`, `word_guess`, `rps`, `chess`, `ludo`) reuse the existing room Socket.IO connection via `game:*` events routed through a NestJS `GamePlugin` registry (`initState`, `validateAndApplyMove`, `handleTimeout`, `handlePlayerLeave`, `evaluateOutcome`, `projectViewForPlayer`).
- **Anti-cheat by construction:** Server generates Ludo dice (`crypto.randomInt`), validates Chess moves via `chess.js`, hides secret words (Word Guess) & opponent choices (RPS) & answers (Quiz Battle) inside `projectViewForPlayer()`.
- **State split:** Live game state stays in **Redis** (`game:state:{sessionId}` with TTL) for low latency; final sessions, moves, and results persist to **PostgreSQL** (`game_sessions`, `game_moves`, `game_results`, `user_game_stats`).
- **Admin control:** Admins can toggle games on/off, adjust default timers, and manage EN/AR Quiz Question Banks and Word Banks from the Next.js Super Admin panel.

### G. Admin Permissions (RBAC)
- Separate `admin_users` table (never shares standard user tokens!).
- Role → Permission mapping (e.g., `SUPER_ADMIN`, `FINANCE`, `MODERATOR`, `SUPPORT`, `AGENCY_MANAGER`, plus scoped `AGENCY_OWNER` portal role).
- Every mutating admin action (balance adjustment, ban, commission change, withdrawal approval) writes an **immutable `audit_logs` record** with actor ID, IP, before/after JSON diff, and timestamp.
