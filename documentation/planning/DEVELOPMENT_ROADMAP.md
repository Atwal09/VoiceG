# Development Roadmap

Phased, risk-reduced roadmap designed to reach a stable, testable voice-room core early and layer monetization, agency, and admin capabilities cleanly. Estimates assume a focused engineering team (1–2 Android, 1–2 Backend, 1 Frontend/Admin, QA/PM) and **do not start until explicit client approval**.

---

## Phase 0 — Decisions, Design & Foundation (1–2 weeks)
- Resolve `OPEN_QUESTIONS_FOR_CLIENT.md` (games scope, iOS timing, ZEGO vs Agora contract, commission math, payment gateways).
- Confirm brand identity, Arabic/English UI/UX wireframes (RTL-first), and gift animation pipeline (PAG/Lottie).
- Provision dev/staging environments (Docker + Coolify, PostgreSQL 16, Redis 7, S3/R2, FCM, Sentry, ZEGO/Agora sandbox).
- Initialize clean monorepo skeleton (`mobile-android/`, `backend/`, `admin-panel/`, `infrastructure/`).

## Phase 1 — Core Identity, Social & Messaging MVP (3–4 weeks)
- **Backend:** Auth (OTP + Email + JWT/refresh + Redis revocation + recovery), Profiles (unique public ID, avatars via presigned S3), Social graph (follow, block, search), 1:1 DM (PG + Socket.IO + FCM offline push), Localization (`en`/`ar`).
- **Android:** Compose design system + RTL theme, Onboarding/Auth, Profile edit & view, Discovery/search, 1:1 Messaging, FCM deep links.
- **Admin:** RBAC auth shell, User Management (search, edit, suspend/ban, review reports).

## Phase 2 — Live Voice Rooms & 20+ Mic Seat Engine (4–5 weeks)
- **Backend:** Rooms CRUD (public/private/password/categories), Redis + PG 20+ seat state machine, mic request queue, atomic seat approve/lock/mute/kick, heartbeat & ghost-seat cleanup, ZEGO/Agora token service, room bans & moderators, live room text chat & announcements.
- **Android:** `core-rtc` module + `VoiceRoomForegroundService` (background audio + AudioFocus), Room discovery, Room creation, Responsive 20+ mic seat grid with speaking rings, mic queue/mod action sheets, live chat overlay, room reconnection & sync.
- **Admin:** Voice Room Management (list, monitor, edit, close, restrict users).
- **Exit Gate:** Real-device stress test (20+ speakers, network drops, incoming GSM call, background audio).

## Phase 3 — Gifts, Animations, Wallet & IAP Recharge (4–5 weeks)
- **Backend:** Gift catalog & categories, **double-entry immutable `wallet_ledger`**, atomic idempotent `/gifts/send` (with combo support), coin packages, **Google Play Billing verification + RTDN webhooks**, refunds/reconciliation job, Redis leaderboards, XP/level engine.
- **Android:** Gift sheet, PAG/Lottie animation player & priority queue, gift SFX toggle, Wallet balance & ledger history, Google Play Billing checkout, profile frames & entry effects, Leaderboards.
- **Admin:** Gift Management (upload animations/SFX, pricing, tiers), Coin & Financial Management (packages, transactions, refunds, audited adjustments), Dashboard KPIs (Recharts).

## Phase 4 — In-Room Multiplayer Games Engine & 6 V1 Games (5–6 weeks)
- **Backend (`modules/games/`):** Reusable `GamePlugin` interface, lobby/invite/spectate/rematch state machine, Redis live state + PG `game_sessions`/`game_moves`/`game_results`/`user_game_stats`, turn-timeout scheduler, idempotent `game:action`.
- **6 Authoritative Plugins:**
  1. **Tic-Tac-Toe** & **Rock Paper Scissors** (week 1 — validate plugin engine end-to-end)
  2. **Quiz Battle** & **Word Guess** (+ Admin EN/AR question & word bank CRUD) (week 2)
  3. **Chess** (`chess.js`, FEN/PGN, clocks, draw offers, promotion) (weeks 3–4)
  4. **Ludo** (2–4P, server CSPRNG dice, safe squares, capture, exact finish) (weeks 4–5)
- **Android (`feature-games/`):** `games-core` launcher/lobby/mini-bar/result dialog + 6 pure Compose 2D boards inside `VoiceRoomScreen` (zero audio interruption).
- **Exit Gate:** Anti-cheat payload audit + simultaneous voice + game stability tests on budget devices.

## Phase 5 — VIP Memberships, Agency, Agent, Host & Withdrawals (4–5 weeks)
- **Backend:** VIP tiers/durations/entitlements/expiry BullMQ job, Agency onboarding & approval, Agent & Host hierarchy, valid-hour activity tracker, **versioned commission engine**, Withdrawal request/reserve/approve/reject/paid flow, monthly report rollups.
- **Admin + Agency Portal:** VIP Management, Agency & Host Management, Withdrawal approval queue, Role-scoped **Agency Owner / Agent portal** inside `admin-panel/`, CMS & Translation manager, full Audit Logs & Analytics dashboards.
- **Android:** VIP store & perks rendering, Host/Agency summary screen (if requested in-app), withdrawal request UI (if requested in-app).

## Phase 6 — Hardening, Load Testing & Launch (2–4 weeks)
- Optional V2 scoping (only if client confirms): 1:1 Voice/Video calls, iOS client, additional games via plugin interface.
- k6 load testing (1,000+ concurrent sockets, 100 active games, gift storm concurrency), security audit (OWASP API Top 10, receipt replay, RBAC), OEM battery-killer & Arabic RTL QA pass.
- Production deployment, backup/restore drill, Crashlytics & Sentry alert tuning, Play Store release.

---

**Total Estimated Timeline (Full PDF Scope + 6 V1 Games, excluding optional 1:1 Video/iOS):** ~**23–31 weeks** (Core Voice + Gifts + Wallet MVP reachable around week **12–16**; all 6 games playable inside voice rooms around week **17–22**).
