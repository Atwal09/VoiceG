# Go-Live API Keys & Credentials Checklist

The entire platform structure (`backend/`, `admin-panel/`, `mobile-android/`, `infrastructure/`) builds and runs **locally with zero external API keys**. When you are ready to go live, paste your real credentials in **one place** below.

---

## 1. Backend (`backend/.env`)

| Variable | Service | Purpose | Required For |
|---|---|---|---|
| `ENABLE_POSTGRES=true` & `DATABASE_URL` | PostgreSQL 16 | Persistent users, rooms, wallets, ledger, games | Production |
| `ENABLE_REDIS=true` & `REDIS_URL` | Redis 7 | Presence, seats, leaderboards, Socket.IO scaling | Production |
| `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` | Auth | Random 64-char secrets for JWT signing | Production |
| `ZEGO_APP_ID` & `ZEGO_SERVER_SECRET` | ZEGO Express (or Agora) | Real 20+ speaker live voice audio & token signing | Live Voice |
| `SMS_PROVIDER_API_KEY` | Twilio / regional SMS | Real mobile OTP delivery (`NODE_ENV=production` hides `devOtp`) | Phone Login |
| `SMTP_URL` / `RESEND_API_KEY` | Email | Email verification & password reset | Email Auth |
| `FCM_SERVICE_ACCOUNT_JSON` | Firebase | Push notifications (DM, gifts, invites, VIP expiry) | Push |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `CDN_BASE_URL` | Cloudflare R2 / AWS S3 | Avatars, room backgrounds, PAG/Lottie gift assets | Media |
| `SENTRY_DSN` | Sentry | Backend & Admin exception monitoring | Observability |
| `PAYMENTS_ENABLED=true`, `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Google Play Billing | Real coin purchases, RTDN webhooks, refunds *(Final Phase)* | Monetization |

## 2. Admin Panel (`admin-panel/.env.local`)
| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Production backend URL (e.g., `https://api.yourdomain.com/api/v1`) |

## 3. Android App (`mobile-android/`)
| Item | Location | Purpose |
|---|---|---|
| `google-services.json` | `mobile-android/app/` | FCM Push & Firebase Crashlytics |
| Release Keystore (`*.jks`) | CI / local (gitignored) | Signed Play Store AAB builds |
| `API_BASE_URL` / `WS_URL` | `app/build.gradle.kts` | Production HTTPS/WSS backend URLs |
| ZEGO Express AAR | `app/build.gradle.kts` + `ZegoVoiceEngineAdapter.kt` | Real live voice SDK binary |

---

## 4. Database Initialization (Once PostgreSQL is Running)
```bash
docker compose -f infrastructure/docker-compose.yml up -d
psql "$DATABASE_URL" -f backend/sql/001_initial_schema.sql
```
