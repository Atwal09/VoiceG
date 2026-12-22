# Project Structure Proposal

Recommended monorepo layout for our greenfield platform — clean, modular, and strictly separated from the `hago/` and `sugo/` reference folders.

> **Current Status:** Only the empty root directory `E:\GameAndVoice\SocialGamingPlatform\` and `documentation\planning\` have been created. No source code, Gradle files, `package.json`, database migrations, or config files exist yet.

---

## Proposed Directory Tree

```text
E:\GameAndVoice\SocialGamingPlatform\
├── mobile-android/                  # Kotlin + Jetpack Compose Android app
│   ├── app/                         # Application shell, Hilt root, NavHost, MainActivity
│   ├── core/
│   │   ├── core-common/             # Coroutines, Result types, date/currency utils
│   │   ├── core-network/            # Retrofit, OkHttp, auth interceptor, Socket.IO client
│   │   ├── core-database/           # Room DB, DAOs, DataStore preferences
│   │   ├── core-designsystem/       # Material 3 theme, Arabic/English typography, RTL helpers
│   │   ├── core-media/              # Coil 3 config, PAG & Lottie players, SoundPool
│   │   └── core-rtc/                # VoiceEngine interface + ZEGO Express adapter + FGS audio service
│   └── feature/
│       ├── feature-auth/            # OTP, email, OAuth, recovery, onboarding language selector
│       ├── feature-profile/         # Profile, edit, level/XP, gift wall, achievements
│       ├── feature-social/          # Discovery, search, follow, friends, leaderboards
│       ├── feature-chat/            # 1:1 DM, conversation list, block/report
│       ├── feature-voiceroom/       # Discovery, creation, 20+ mic seat grid, live chat, moderation
│       ├── feature-gifts/           # Gift sheet, combo UI, full-screen PAG queue, frames
│       ├── feature-wallet/          # Balance, recharge packages, Play Billing, ledger history
│       ├── feature-vip/             # VIP store, perks, active status, expiry banner
│       ├── feature-agency/          # Optional in-app Host/Agency summary views
│       ├── feature-notifications/   # Notification center + FCM deep-link router
│       └── feature-games/           # Reusable V1 in-room game UIs (Pure Compose 2D — NO Unity/Cocos)
│           ├── games-core/          # Launcher sheet, lobby, mini-bar, result dialog, registry
│           ├── game-tictactoe/      # 3x3 Compose grid
│           ├── game-quizbattle/     # Timed trivia UI
│           ├── game-wordguess/      # Masked tiles & RTL-safe input
│           ├── game-rps/            # Best-of-N hidden commit UI
│           ├── game-chess/          # Lightweight 8x8 Compose Canvas board + promotion dialog
│           └── game-ludo/           # Simple 2D Compose Canvas Ludo board + flat tokens + dice
│
├── backend/                         # NestJS + TypeScript modular monolith
│   ├── src/
│   │   ├── config/                  # Env validation, typed config
│   │   ├── common/                  # Guards, RBAC decorators, idempotency, i18n, error filters
│   │   ├── infra/                   # Prisma/Drizzle DB module, Redis, S3/R2, FCM, SMS, RTC tokens
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── social/
│   │   │   ├── rooms/               # Includes seat state machine & heartbeat handler
│   │   │   ├── messaging/
│   │   │   ├── games/               # Authoritative reusable game-session engine
│   │   │   │   ├── engine/          # GamePlugin interface, registry, timer scheduler, Redis state
│   │   │   │   └── plugins/         # tic-tac-toe, quiz-battle, word-guess, rps, chess (chess.js), ludo
│   │   │   ├── gifts/
│   │   │   ├── wallet/              # Ledger & atomic balance engine
│   │   │   ├── payments/            # Play Billing / App Store verification & webhooks
│   │   │   ├── vip/
│   │   │   ├── agency/              # Agencies, agents, hosts, commissions, withdrawals
│   │   │   ├── moderation/          # Reports, bans, audit logs
│   │   │   ├── notifications/
│   │   │   ├── cms/                 # Banners, announcements, categories, translations
│   │   │   ├── analytics/
│   │   │   └── admin/               # Admin-only RBAC controllers
│   │   ├── realtime/                # Socket.IO gateway & Redis adapter
│   │   └── workers/                 # BullMQ processors (push, expiry, rollups, reconciliation)
│   └── test/                        # Unit, integration & concurrency tests
│
├── admin-panel/                     # Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
│   └── src/
│       ├── app/
│       │   ├── (super-admin)/       # Dashboard, users, rooms, gifts, finance, VIP, agencies, CMS, RBAC
│       │   └── (agency-portal)/     # Role-scoped portal for Agency Owners & Agents
│       ├── components/              # Data tables, Recharts widgets, uploaders, RTL layout shell
│       └── lib/                     # Typed API client, auth session, i18n (EN/AR)
│
├── infrastructure/                  # Dockerfiles, compose files, Coolify configs, backup scripts
├── documentation/
│   └── planning/                    # These 14 planning & architecture reports
└── testing/                         # Load-test scripts (k6), E2E scenarios, device QA matrix
```

---

## Why This Structure Works
- **Strict isolation:** `hago/` and `sugo/` stay untouched outside the project root as read-only reference material.
- **Modular Android:** `core-rtc` wraps ZEGO Express behind a clean interface; `feature-*` modules prevent the monolith bloat seen in Hago (14 DEX files).
- **Single web codebase:** Serving both Super Admin and the Agency/Agent portal from `admin-panel/` with strict RBAC cuts maintenance in half.
- **Shared language:** TypeScript across `backend/` and `admin-panel/` enables consistent DTOs and validation schemas.
