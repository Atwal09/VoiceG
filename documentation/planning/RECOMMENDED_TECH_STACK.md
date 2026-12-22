# Recommended Technology Stack

Selection criteria: smooth Android performance, fast startup, low memory/battery usage, stable audio, low real-time latency, scalability, smallest sensible stack, maintainability, SDK quality, debugging ease, and infrastructure cost.

---

## 1. Selected Stack Summary (Lean, Production-Grade)

| Layer | Recommended Choice | Rejected / Deferred Alternative |
|---|---|---|
| **Android Language & UI** | **Kotlin + Jetpack Compose + Material 3** | XML Views/DataBinding (legacy boilerplate, slower RTL iteration) |
| **Android DI & State** | **Hilt + Coroutines + StateFlow** | Dagger 2 raw (verbose), Koin (runtime-only safety) |
| **Android Local Storage** | **Room + Jetpack DataStore (Preferences)** | ObjectBox/LevelDB (extra native `.so`, overkill alongside Room) |
| **Android Networking** | **Retrofit + OkHttp + kotlinx.serialization + Socket.IO client** | gRPC/Protobuf (heavier tooling/debugging for REST + web admin sharing) |
| **Android Media & Anim** | **Coil 3** (images) + **Lottie** + **libpag** (gifts/full-screen) + **Media3/SoundPool** | Dual Glide+Fresco (wasted RAM), SVGA-only (older ecosystem) |
| **Voice / Real-Time Audio** | **ZEGO Express Audio/RTC SDK** | Agora (viable runner-up), Raw WebRTC/LiveKit self-hosted (high ops burden for 20+ speaker rooms) |
| **Backend** | **Node.js (LTS) + NestJS + TypeScript** | Go/Java Spring (slower iteration when sharing TS types with Next.js admin) |
| **Real-Time Gateway** | **Socket.IO (NestJS Gateway) + Redis Adapter** | Raw `ws` (no rooms/acks/reconnection helpers built in) |
| **Primary Database** | **PostgreSQL 16** (with `pg_trgm` for search) | MongoDB (weak multi-row ACID guarantees for wallets/commissions) |
| **Cache, Presence & Queue** | **Redis 7 + BullMQ** | RabbitMQ/Kafka (unnecessary operational complexity at launch) |
| **Storage & CDN** | **S3-compatible (Cloudflare R2 or AWS S3) + CDN** | Local VPS disk (doesn't scale, loses assets on redeploy) |
| **Admin Panel** | **Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Recharts** | Custom Vite SPA / Retool (less cohesive RBAC + Arabic RTL control) |
| **Deployment** | **Docker + Coolify** (single/multi-node VPS initially) | Kubernetes (premature complexity before product-market fit) |
| **Push & Observability** | **FCM + Firebase Crashlytics + Sentry (backend/admin)** | Multi-vendor push at launch (add Huawei HMS only if region requires) |

*(PostGIS is **not** needed right now — country/region filtering doesn't require geospatial indexing.)*

---

## 2. Detailed Justification per Selected Technology

### Android: Kotlin + Jetpack Compose + Material 3
- **Why suitable / Problem solved:** Declarative UI eliminates XML/DataBinding bloat seen in both Hago & SUGO; **first-class RTL (`LocalLayoutDirection`)** drastically simplifies full Arabic/English support.
- **Where used:** Entire Android app (onboarding, discovery, profiles, DM, voice room 20+ seat grid, gift sheets, wallet, VIP, agency views).
- **Limitations:** Requires careful state stability (`@Immutable`, `remember`, `derivedStateOf`) in live rooms with 20+ animated seats so speaking rings don't trigger full-screen recompositions.
- **Simpler alternative:** XML Views — familiar to legacy devs, but much slower to build and maintain for dynamic RTL + Compose-era Android.

### Voice SDK Comparison (Critical Architectural Decision)

| Criterion | **ZEGO Express SDK** (Recommended) | **Agora Voice SDK** | **Self-Hosted LiveKit (WebRTC)** |
|---|---|---|---|
| **20+ Simultaneous Speakers** | Strong native multi-stream & room audio optimization; proven in SUGO (`libZegoLiveRoom.so`) | Excellent global reliability & 20+ host rooms | Possible, but requires tuning SFU CPU/bandwidth + TURN servers |
| **MENA / Arabic Region Latency** | Very strong Middle East/Asia POPs | Very strong global POPs | Depends on where you deploy VPS nodes |
| **Cost** | Competitive audio-only per-minute pricing (often lower than Agora at scale) | Slightly higher list pricing at scale, generous free tier | Lowest raw bandwidth cost, highest DevOps/engineering cost |
| **Sound Level & Active Speaker** | Built-in sound-level callbacks | Built-in volume indication | Built-in via WebRTC audio levels |
| **Vendor Lock-in** | Abstract behind `RtcEngineProvider` interface | Same | Lowest lock-in |

**Recommendation:** Select **ZEGO Express** as primary candidate (with **Agora** as fallback after pricing/MENA trial verification). Always wrap the SDK behind an internal `VoiceEngine` interface on Android and `RtcTokenService` on the backend so switching vendors later stays contained.

### Backend: NestJS + TypeScript
- **Why suitable:** Modular architecture (Auth, Users, Rooms, Wallet, Gifts, VIP, Agency, Moderation, Admin) maps directly to our domain boundaries; TypeScript enables sharing DTO/event contracts with the Next.js admin panel; built-in DI, Guards (RBAC), Pipes (validation), and WebSocket Gateways.
- **Limitations:** Single-threaded event loop — CPU-heavy tasks (report CSV generation, video/image transcoding) must run in BullMQ worker processes, never in request handlers.
- **Alternative:** Express/Fastify — lighter, but forces you to reinvent structure, DI, and WS integration.

### Database: PostgreSQL 16 + Redis 7 + BullMQ
- **Why PostgreSQL:** ACID transactions, row-level locking (`SELECT ... FOR UPDATE`), `CHECK` constraints (`balance >= 0`), and `NUMERIC`/`BIGINT` precision make it non-negotiable for **wallets, double-entry ledgers, commissions, and withdrawals**.
- **Why Redis + BullMQ:** Ephemeral room presence, 20+ mic seat fast state/queues, online status TTLs, leaderboards (`ZSET`), Socket.IO multi-instance pub/sub adapter, rate limiting, and background jobs (VIP expiry, FCM push, daily analytics rollups, payment reconciliation).
- **Limitations:** Redis is volatile cache/state; PostgreSQL remains the **single source of truth** for anything financial, moderation, or persistent.

### Admin Panel: Next.js + TypeScript + Tailwind + shadcn/ui + Recharts
- **Why suitable:** Fast, clean, accessible tables/modals/filters for dense admin workflows (users, rooms, gifts, transactions, agencies, withdrawals, RBAC, CMS) plus crisp KPI charts via Recharts and native RTL support via Tailwind `dir="rtl"`.
- **Bonus:** Can also serve the **Agency Owner / Agent Web Portal** (role-scoped route group) from the same codebase, avoiding a second web app!

### Infrastructure: Docker + Coolify + S3/R2 + CDN
- **Why suitable:** Dramatically lowers launch ops cost and complexity vs AWS EKS/Kubernetes. Zero-downtime container deploys, managed TLS, easy PostgreSQL/Redis backups, and R2 eliminates egress fees on gift animations (`.pag`/`.json`) and avatars.
- **Scaling path:** Cleanly migrate Docker images to managed ECS/Kubernetes/Cloud SQL later if traffic demands it.
