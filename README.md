# Social Gaming & Live Voice Chat Platform

Android-first live voice chat platform featuring **20+ microphone seat rooms**, virtual gifts & animations, social messaging, VIP/Agency/Host management, Web Super Admin Panel, and **6 built-in authoritative multiplayer games** running inside live voice rooms with uninterrupted audio:

1. **Tic-Tac-Toe** (2P)
2. **Quiz Battle** (2–8P)
3. **Word Guess** (2–6P)
4. **Rock Paper Scissors** (2P)
5. **Chess** (1v1, standard FIDE rules via `chess.js`)
6. **Ludo** (2–4P, standard rules, server-side CSPRNG dice, simple 2D UI)

> **Phase 0 Scope Note:** Android-first (iOS planned after Android V1). Real payment gateways (Google Play Billing / Apple IAP / local gateways / live payouts) are intentionally **deferred to the final phase**; wallet and gift flows use a server-authoritative ledger with dev/admin-grantable test coins and a pluggable `PaymentProvider` interface.

## Repository Structure

```text
SocialGamingPlatform/
├── backend/              # NestJS + TypeScript + Socket.IO + Reusable Game Engine
├── mobile-android/       # Kotlin + Jetpack Compose + Hilt + ZEGO/Agora stub + 6 Game Modules
├── admin-panel/          # Next.js + TypeScript + Tailwind CSS + shadcn/ui + Agency Portal
├── infrastructure/       # Docker Compose (PostgreSQL 16 + Redis 7) & env templates
├── documentation/        # All 17 architecture, requirements & planning reports
└── testing/              # Load tests & QA checklists (to be expanded per phase)
```

## Quick Start (Once dependencies are installed)

1. **Infrastructure (PostgreSQL + Redis):**
   ```bash
   cp infrastructure/.env.example infrastructure/.env
   docker compose -f infrastructure/docker-compose.yml up -d
   ```
2. **Backend (NestJS API + Socket.IO):**
   ```bash
   cd backend
   cp .env.example .env
   pnpm install
   pnpm run start:dev
   ```
3. **Admin Panel (Next.js):**
   ```bash
   cd admin-panel
   pnpm install
   pnpm run dev
   ```
4. **Android App:** Open `mobile-android/` in Android Studio (JDK 17+, Android SDK 35).

## Documentation
See [documentation/planning/FINAL_TECHNICAL_RECOMMENDATION.md](documentation/planning/FINAL_TECHNICAL_RECOMMENDATION.md) for the full index of all 17 planning documents.
