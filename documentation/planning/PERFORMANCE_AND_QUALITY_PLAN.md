# Performance and Quality Plan

Our primary goal is a **smooth, stable, production-quality** platform — especially on mid-range Android devices and variable mobile networks common in MENA and South Asia. No unverified performance numbers are promised; every target below has a concrete measurement method.

---

## 1. Android Client Performance & Stability

| Area | Engineering Practice | Risk | Verification / Test Plan |
|---|---|---|---|
| **Startup Time** | Minimal `Application.onCreate()` (defer non-critical SDKs); Baseline Profiles (`profileinstaller`); zero ad-mediation SDKs. | Slow cold start from heavy SDK init (as seen in Hago). | Android Studio Macrobenchmark (cold/warm start on low/mid/high tier devices). |
| **Navigation & Animations** | Jetpack Compose with `@Immutable` UI models, `key` on `LazyColumn`/`LazyGrid`, throttled speaking-wave updates (200–300 ms) isolated to leaf composables. | Frame drops during 20+ speaker rooms + gift storms. | Systrace / Perfetto + Compose recomposition counts + `dumpsys gfxinfo`. |
| **Gift Animations & RAM** | **PAG (`libpag`) + Lottie**, priority queue with max pending cap & skip option on gift storms, LRU disk cache, release `PAGView` surfaces on detach. | OOM crashes from overlapping full-screen animations. | LeakCanary + Android Memory Profiler during 5-min continuous gift-storm test. |
| **Image Loading** | **Single loader (Coil 3)**, WebP/AVIF thumbnails via CDN sizing params, memory & disk caching. | Excessive heap & bandwidth (SUGO loads both Glide & Fresco). | Network Profiler + Memory Profiler scrolling 500-room list. |
| **Battery Consumption** | Audio-only RTC streams in rooms, stop sound-level polling & animations when app is backgrounded (`Lifecycle.State`), batch analytics events. | Thermal throttling & battery drain during 1-hour room sessions. | Android Battery Historian during 60-min foreground + 30-min background voice test. |
| **Background Audio** | Dedicated `ForegroundService` (`microphone` + `mediaPlayback`), proper `AudioFocus` handling (phone calls, Bluetooth headsets, speaker toggle). | OS killing voice session when minimized on Xiaomi/Huawei/Samsung. | OEM battery-killer device matrix test (lock screen, incoming GSM call, BT toggle). |
| **Network Recovery** | Exponential backoff for Socket.IO, `room:sync(lastStateVersion)` on reconnect, heartbeat TTL cleanup, offline banner & cached room/DM shell. | Ghost seats, stuck UI after Wi-Fi ↔ 4G switch. | Airplane-mode toggle, Network Link Conditioner packet-loss/latency simulation. |

---

## 2. Backend, Database & Infrastructure Quality

| Area | Engineering Practice | Risk | Verification / Test Plan |
|---|---|---|---|
| **API Efficiency** | Cursor pagination on all lists/chats/ledgers, projection DTOs (no over-fetching), Gzip/Brotli, HTTP ETag/Cache-Control on gift & category catalogs. | Slow room discovery / heavy payloads. | k6 load tests measuring p50/p95/p99 latency & payload size. |
| **Database Indexing** | Composite indexes on `(room_id, seat_index)`, `(conversation_id, created_at DESC)`, `(wallet_user_id, created_at DESC)`, `pg_trgm` GIN index on nickname/username. | Full-table scans slowing all queries under load. | `EXPLAIN ANALYZE` on every core query + slow-query logging (`>100 ms`). |
| **Redis Usage** | TTLs on all presence/heartbeat keys, sorted sets for leaderboards, Socket.IO Redis adapter for horizontal scaling, BullMQ for heavy/async jobs. | Memory exhaustion or stale keys. | Redis memory alerting + keyspace audit. |
| **Concurrency & Ledger** | PG transactions with `SELECT ... FOR UPDATE` + `CHECK (balance >= 0)` + unique `idempotency_key` + nightly reconciliation job. | Double-spend or duplicate gift charges during race conditions. | Automated parallel stress test (50 simultaneous debits on one wallet). |
| **Observability** | Structured JSON logs (requestId, userId, roomId), Sentry for backend/admin exceptions, Firebase Crashlytics + ANR tracking for Android. | Blind production outages. | Simulated exception alerts & uptime healthchecks (`/health/ready`). |
| **Security** | TLS everywhere, short-lived JWTs + rotating refresh tokens, Argon2id passwords, strict CORS, rate limits (OTP, login, gift send, reports), Play Integrity API, RBAC + immutable audit logs. | OTP abuse, fake receipts, privilege escalation, fraud. | OWASP API Security Top 10 checklist + receipt replay test + RBAC matrix tests. |

---

## 4. Multiplayer Games Performance, Anti-Cheat & Testing Strategy (V1 — 6 Games)

| Game / Concern | Performance / Anti-Cheat Requirement | Automated & Manual Test Plan |
|---|---|---|
| **Voice + Game Continuity** | Zero audio glitch or RTC disconnect when launching, minimizing (`ActiveGameMiniBar`), spectating, or leaving any game. | Run 15-min voice session while joining/leaving all 6 games repeatedly; verify zero `onRoomStateChanged` disconnects. |
| **Chess (`chess`)** | Pure Compose vector board (<1 MB RAM), FEN payload (~80 B). Legal moves, castling, en passant, promotion, check, checkmate, stalemate, 3-fold, 50-move, insufficient material enforced strictly by `chess.js`. | Unit tests for all special rules + Scholar's Mate, Fool's Mate, stalemate, draw offer, illegal move spoofing rejection. |
| **Ludo (`ludo`)** | Simple 2D Compose `Canvas` (no heavy animations). Dice rolled **only** server-side (`crypto.randomInt(1,7)`). Capture, safe squares, bonus turn on 6, exact finish enforced server-side. | Unit tests for 2P/3P/4P board mapping, safe-square immunity, capture return-to-base, exact-roll finish, spoofed dice rejection. |
| **Quiz / Word / RPS / TTT** | `projectViewForPlayer()` hides correct quiz answers, secret word, and opponent RPS choice until allowed. `actionId` prevents duplicate submissions. | Integration tests inspecting raw Socket.IO payloads to confirm secret fields are NEVER leaked before reveal. |
| **Turn Timeouts & Reconnect** | Server-side timer scheduler triggers auto-skip/forfeit; `game:sync(lastSeq)` restores exact state after Wi-Fi/4G drop. | Airplane-mode toggle mid-turn in Chess & Ludo; verify clean resync without leaving the voice room. |
| **Load & Memory** | 100 concurrent active game sessions inside 20 voice rooms using Redis state; verify Compose game overlays add minimal heap and leak zero views on close. | k6 WebSocket game-action burst test + LeakCanary on repeated open/close of Chess & Ludo overlays. |

---

## 3. Recommended Load & Device Testing Matrix

- **Load Testing (`testing/` via k6):**
  1. 1,000 concurrent Socket.IO connections across 20 active voice rooms (20+ speakers per room simulation).
  2. Burst gift storm: 100 gifts/sec inside one room verifying zero double-charges & smooth WS broadcast.
  3. 500 concurrent OTP/login/discovery requests verifying rate limits and DB pool health.
- **Device Compatibility Matrix:**
  - Budget Android 10–12 (3–4 GB RAM, MediaTek/Snapdragon 6xx) — **minimum smooth target**
  - Mid-range Android 13–14 (6–8 GB RAM — Samsung A-series, Xiaomi Redmi/POCO)
  - Flagship Android 15–16 (RTL Arabic locale + Dark Mode + Bluetooth headset)
  - Note: Confirm minimum `minSdkVersion` with client (recommended: **`minSdk 26` / Android 8.0** to balance modern APIs and MENA device reach; SUGO v2.55 moved up to `29`).
