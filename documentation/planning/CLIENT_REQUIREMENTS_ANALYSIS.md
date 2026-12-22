# Client Requirements Analysis

**Source Document:** Triple Minds — 9-page PDF attached to request (Pages 1–9, Sections 2.A–2.I and Section 3).  
**Note:** PDF begins at `2. Detailed Features & Functionalities`; Section 1 (Executive Summary/Overview) is not present. Original wording is preserved where important.

**Priority Scale:** `P0` = Core MVP (launch blocker) | `P1` = Full V1 Launch | `P2` = Post-Launch / Enhancement  
**Complexity Scale:** `Low` | `Medium` | `High` | `Very High`

---

## Master Requirements Catalog

### 1. Authentication & Registration (PDF §2.A.1)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| AUTH-01 | Registration through mobile number and OTP | P0 | User | Phone input, country code picker, OTP screen | SMS OTP dispatch/verify, rate limits, TTL | View phone status | SMS provider (Twilio/Verify/regional) | Medium | Supported countries? SMS provider budget? |
| AUTH-02 | Email registration and login | P0 | User | Email/password forms, verification prompt | Email verification, Argon2id/bcrypt hashing | Manage email status | Transactional email (SES/Resend) | Low | Mandatory email verification before login? |
| AUTH-03 | Social login integration | P1 | User | OAuth SDK buttons (Google, Apple, Facebook?) | ID token verification, account linking | View linked providers | Google/Apple/FB OAuth apps | Medium | Which social providers are mandatory? (Apple Sign-In required on iOS if social login exists) |
| AUTH-04 | Secure authentication & session management | P0 | User | Secure token storage (Keystore), auto-refresh | JWT access + rotating refresh tokens, Redis revocation | Force logout / revoke sessions | Redis, Keystore | Medium | Single-device vs multi-device session limit? |
| AUTH-05 | Forgot password and account recovery | P0 | User | Reset request + OTP/link + new password | Signed reset token/OTP, lockout protection | Assist recovery | SMS/Email provider | Low | — |

### 2. User Profiles & Social Networking (PDF §2.A.2, §2.A.3, §2.G.1)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| PROF-01 | Customizable profile picture and cover image | P0 | User | Picker, crop, compress, upload | Presigned S3 upload, CDN URLs, moderation hook | Review/remove images | S3 + CDN | Low | Max size / video avatars? |
| PROF-02 | Unique user ID | P0 | User | Display copyable public ID | Server-generated short numeric/unique ID | Search by ID | DB sequence | Low | Desired ID format (e.g., 7–8 digit numeric)? |
| PROF-03 | Username, nickname, age, gender fields | P0 | User | Profile edit form | Validation, uniqueness on username | Edit user info | — | Low | Minimum age restriction (13+/18+)? |
| PROF-04 | Country and language selection | P0 | User | Country picker + app locale switch | Store ISO country/locale | Filter by country | Localization | Low | — |
| PROF-05 | User bio and personal information | P0 | User | Edit bio | Text sanitization, profanity check | Edit/clear bio | — | Low | — |
| PROF-06 | VIP badge and membership status | P1 | User | Render badge/status on profile & room | Derive from active VIP subscription | Grant/revoke VIP | VIP module | Low | — |
| PROF-07 | User level and experience points (XP) | P1 | User | Level badge + progress bar | XP ledger from gifts/activity/recharge | Configure thresholds | Wallet/Gift | Medium | Exact XP formula per action? |
| PROF-08 | Received gifts and achievements | P1 | User | Gift wall & achievements grid | Aggregated counts + achievement rules | Manage achievements | Gift module | Medium | Initial list of achievements? |
| PROF-09 | Followers and following lists | P0 | User | Paginated follower/following screens | Cursor-paginated graph queries | View counts | Social graph | Low | — |
| PROF-10 | Online/offline status | P0 | User | Green dot / last seen | Redis heartbeat + presence TTL | Monitor active users | Redis, WebSocket | Medium | Privacy toggle to hide online status? |
| SOC-01 | Follow and unfollow users | P0 | User | Toggle button + optimistic UI | Idempotent follow/unfollow API | View relations | — | Low | — |
| SOC-02 | Send and receive friend requests | P1 | User | Request inbox, accept/reject | Friend request state machine | — | Notifications | Low | Auto-mutual follow = friend? |
| SOC-03 | User search and discovery | P0 | User | Search bar by ID/nickname/username | Indexed PostgreSQL / trigram search | Search users | PG `pg_trgm` | Low | — |
| SOC-04 | View other users' profiles | P0 | User | Profile screen + actions | Public profile projection (privacy/block aware) | View full profile | — | Low | — |
| SOC-05 | Share user profiles | P1 | User | Android share sheet + deep link | Deep-link resolver endpoint | — | App Links | Low | Domain name for deep links? |
| SOC-06 | Online users list & suggested users | P1 | User | Discovery tabs | Redis presence + recommendation query | — | Redis | Medium | Recommendation criteria (country, language, active)? |
| SOC-07 | Leaderboards (senders, receivers, hosts, agencies; weekly/monthly; popularity) | P1 | User | Ranked list tabs with podium | Redis sorted sets / materialized rollups | Reset/audit leaderboards | Redis, Gift, Agency | Medium | Timezone for weekly/monthly reset? |

### 3. Friends & Messaging (PDF §2.A.3, §2.G.1)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| MSG-01 | Personal messaging (1:1 DM) | P0 | User | Conversation list, real-time chat UI, read state | Persist messages in PG, deliver via Socket.IO + FCM fallback | Investigate reported msgs | Socket.IO, FCM, S3 | Medium | Voice notes / images / gifts inside DM? |
| MSG-02 | Block and report users | P0 | User | Block/unblock & report modal | Enforcement in DM, search, room invites | Moderation queue | Moderation | Low | — |

### 4. Public & Private Voice Rooms (PDF §2.B.1, §2.B.3)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| ROOM-01 | Create public and private voice rooms | P0 | User/Host | Creation form, type toggle | Room record, RTC channel ID, limits | Create/edit/remove rooms | RTC SDK (ZEGO/Agora) | Medium | Can every user create a room or only verified/hosts? |
| ROOM-02 | Custom room names and descriptions | P0 | Owner | Edit room info screen | Validation + profanity check | Edit room info | — | Low | — |
| ROOM-03 | Room profile picture and background | P0 | Owner | Upload cover & select/upload bg | Presigned S3 upload + preset catalog | Manage preset backgrounds | S3 + CDN | Low | GIF/animated backgrounds allowed? |
| ROOM-04 | Room categories and tags | P0 | Owner/Admin | Category selector & chips | Category/tag taxonomy tables | Manage room categories | CMS | Low | Initial category list? |
| ROOM-05 | Password-protected rooms | P0 | Owner | Room lock toggle + PIN prompt | Salted hash password verification | Override/inspect | — | Low | PIN length? |
| ROOM-06 | Room discovery, recommendations & search | P0 | User | Discovery feed + search by name/category | Ranked listing (active listeners, locale) | Feature/pin rooms | Redis | Medium | — |
| ROOM-07 | Live text chat within rooms | P0 | User | Scrolling chat overlay + input | Broadcast via Socket.IO; optional ring buffer | View logs on report | Socket.IO | Medium | Persist full room chat or ephemeral? |
| ROOM-08 | Room-level announcements | P0 | Owner/Mod | Pinned banner/notice | Persist & broadcast notice event | Send global notice | Socket.IO | Low | — |
| ROOM-09 | User entry and exit notifications | P0 | User | Compact system lines in chat | Presence events via Socket.IO | — | Socket.IO | Low | Suppress at high room occupancy? |
| ROOM-10 | Special room entry animations | P1 | VIP/User | Overlay animation on join | Emit entry-effect payload on join | Assign effects | PAG/Lottie assets | Medium | — |
| ROOM-11 | Room popularity & activity indicators | P0 | User | Listener count, heat/energy badge | Redis counters + periodic sync | Monitor activity | Redis | Low | Formula for room heat/popularity? |
| ROOM-12 | Room invitation and sharing | P1 | User | Invite friends modal + share link | Invite notification + deep link | — | FCM, App Links | Low | — |

### 5. Microphone Seats & Room Moderation (PDF §2.B.2, §2.B.4)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| MIC-01 | Minimum 20 microphone positions per room | P0 | All | Responsive 20+ seat grid + speaking waves | Server-authoritative seat map (0..N-1) | Configure max seats | ZEGO/Agora audio mixing & seat sync | High | Exact max seat layouts (e.g., 20, 24, 30)? Video seats needed? |
| MIC-02 | Request permission to join microphone | P0 | Listener | Raise-hand / request queue UI | Queue persisted in Redis + WS events | — | Socket.IO, Redis | Medium | — |
| MIC-03 | Owner/mod approve or reject mic requests | P0 | Owner/Mod | Request list with accept/reject | Atomic seat claim + RTC publish token/flag | — | Socket.IO, Redis | Medium | — |
| MIC-04 | Host mute/unmute participants | P0 | Owner/Mod | Seat action menu | Server state update + RTC mute signal | — | RTC SDK | Medium | Soft mute (participant can unmute) vs force mute? |
| MIC-05 | Host remove users from microphones | P0 | Owner/Mod | Kick-from-seat action | Free seat, revoke publish permission | — | RTC SDK | Medium | — |
| MIC-06 | Microphone locking and unlocking | P0 | Owner/Mod | Lock icon per seat | Persist seat lock state | — | Redis, PG | Low | — |
| MIC-07 | Multiple active speakers simultaneously | P0 | Speakers | Multi-speaker sound-level rings | RTC supports N simultaneous publishers | — | RTC SDK | High | Max *simultaneous* unmuted speakers (e.g., all 20)? |
| MIC-08 | Individual microphone controls | P0 | Speaker | Local mic toggle, speaker toggle, volume | Local audio routing + foreground service | — | Android AudioFocus | Medium | Background listening while app minimized? |
| MIC-09 | Speaker and listener management | P0 | Owner/Mod | Audience list split by role | Paginated presence sets | — | Redis | Low | — |
| RMOD-01 | Room owner privileges & moderator assignment | P0 | Owner | Assign/remove moderators & co-hosts | Role table per room | Manage owners/mods | RBAC | Low | Max moderators per room? |
| RMOD-02 | Admin-controlled room permissions | P1 | Admin | Reflect permission overrides | Room policy flags | Configure policies | Admin panel | Low | — |
| RMOD-03 | User mute (text), kick and ban in room | P0 | Owner/Mod | Action modal with duration | Temp/perm room ban list | Override/inspect | Redis, PG | Medium | Default ban durations? |

### 6. Voice & Video Calls (PDF Scope Note)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| CALL-01 | 1:1 Voice / Video calls (NOT explicitly listed in PDF §2.A–§2.I, **note gap**) | TBD | User | Call screen if required | Signaling + RTC room token | Call logs if required | RTC SDK | High | Confirm if 1:1 voice/video calls are in scope or voice rooms only. |

### 7. Multiplayer Games (Updated V1 Scope — User-Requested Addition)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| GAME-01 | Reusable in-room game-session engine (runs inside voice rooms; uninterrupted voice; join/leave/minimize/spectate/invite; Socket.IO sync; no Unity/Unreal/Cocos) | P0 | All | `games-core` overlay, launcher sheet, lobby, mini-bar, result dialog | `GamePlugin` registry, Redis live state, PG history, turn timers, `projectViewForPlayer` | Enable/disable games, timers, match logs | Voice Room, Socket.IO, Redis | High | Casual only or optional coin entry fees? |
| GAME-02 | Tic-Tac-Toe (2P, turn-based, 3×3 Compose grid) | P0 | User | Lightweight 3×3 grid UI | Move validation, win/draw check | Toggle/stats | GAME-01 | Low | — |
| GAME-03 | Quiz Battle (2–8P, timed rounds, server-graded answers) | P0 | User | Question card, 4 options, timer, live scores | Hide `correctIndex` until reveal, speed scoring | Quiz question bank CRUD (EN/AR) | GAME-01 | Medium | Initial question count & categories? |
| GAME-04 | Word Guess (2–6P, secret word masked server-side) | P0 | User | Masked tiles, RTL-safe keyboard/input | Mask word, validate letter/word guesses | Word bank CRUD (EN/AR) | GAME-01 | Medium | Wordle-style vs hangman-style preference? |
| GAME-05 | Rock Paper Scissors (2P, best-of-N hidden commit) | P0 | User | R/P/S picker, hidden locked state, reveal | Simultaneous blind commit & reveal | Toggle/stats | GAME-01 | Low | Best of 3 or 5 default? |
| GAME-06 | Chess (1v1, standard FIDE rules, legal move validation, check/checkmate/stalemate/draw, invitations, results, lightweight board) | P0 | User | Compose 8×8 `Canvas` board, flipped view, legal dots, check highlight, promotion modal, resign/draw | `chess.js` authoritative validation, FEN/PGN state, draw rules, clocks | Match logs/stats | GAME-01 | High | Default clock (e.g., 5m blitz vs 60s/turn)? |
| GAME-07 | Ludo (2–4P, standard rules, dice, turns, safe positions, winning, server-synced, simple 2D graphics) | P0 | User | Simple 2D Compose `Canvas` board, flat tokens, 2D dice widget | Server CSPRNG dice (`crypto.randomInt`), track/safe/capture/exact-finish validation | Match logs/stats | GAME-01 | High | 3-consecutive-6s forfeit rule on/off? |

### 8. Gifts & Animations (PDF §2.C.1–§2.C.3)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| GIFT-01 | Multiple gift categories (premium, exclusive, seasonal, event-based) | P0 | All | Categorized gift picker sheet | Gift catalog API with category filter | CRUD categories & gifts | CDN | Low | — |
| GIFT-02 | Animated 2D and 3D gifts | P0 | All | Render 2D/3D (PAG/Lottie/MP4-alpha/SVGA) | Serve asset URL + checksum + version | Upload gift animation files | S3/CDN, animation SDK | High | Format standard (PAG/Lottie/SVGA/WebP)? |
| GIFT-03 | Full-screen gift animations & high-value effects | P1 | All | Priority animation queue overlay | Emit effect metadata + tier | Configure effect tiers | Animation SDK | High | Queue cap / skip behavior during gift storms? |
| GIFT-04 | Gift sound effects | P1 | All | SoundPool/ExoPlayer synced playback | Asset URL in gift metadata | Upload audio | — | Low | Mute gift SFX independently of voice? |
| GIFT-05 | Send gifts to individual users & in live voice rooms (combo support) | P0 | User | Receiver selector, quantity/combo button | Atomic debit sender + credit receiver/commission | Monitor gift txns | Wallet ledger, Socket.IO | High | Combo multiplier / multi-recipient send? |
| GIFT-06 | Customized profile frames, VIP frames, entrance effects | P1 | User | Render frames around avatars | Equip/inventory state | Assign/upload frames | CDN | Medium | — |
| GIFT-07 | Gift transaction history & leaderboards | P0 | User | History list + sender/receiver rankings | Indexed ledger queries + Redis ZSET | Full audit view | PG, Redis | Medium | — |

### 9. Virtual Coins & Wallet (PDF §2.D.1, §2.D.3)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| WAL-01 | Individual user coin balance | P0 | User | Wallet badge & screen | Server-authoritative balance + ledger | Adjust balance (audited) | PG transactions | High | Separate "coins" (spending) and "diamonds/beans" (earnings)? |
| WAL-02 | Wallet, gift spending & received coin history | P0 | User | Filtered paginated ledger UI | Append-only ledger API | Export/inspect | PG | Medium | — |
| WAL-03 | Transaction status tracking | P0 | User | Pending/success/failed/refunded badges | State machine | Reconcile | Payment webhooks | Medium | — |
| WAL-04 | User-to-host reward accounting & configurable platform commission | P0 | System | Show host earnings | Atomic split engine (platform % / agency % / agent % / host %) | Configure % rules | Agency module | High | Exact revenue split formula & rounding rules? |

### 10. VIP Memberships (PDF §2.E.1–§2.E.3)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| VIP-01 | Multiple VIP levels & durations | P1 | User | VIP store / tier comparison | Tier & duration catalog | CRUD VIP levels & pricing | Wallet/IAP | Medium | Number of tiers & durations (weekly/monthly/yearly)? |
| VIP-02 | VIP badges, frames, entry animations, exclusive gifts & room privileges | P1 | VIP | Render perks across app | Entitlement checks server-side | Assign privileges | Gift/Room | Medium | Exact privileges per tier? |
| VIP-03 | VIP level progression & expiry notifications | P1 | VIP | Expiry countdown | Cron/BullMQ expiry job + FCM | Manage subscriptions | BullMQ, FCM | Low | Auto-renewing subscription vs one-time coin purchase? |

### 11. Recharge & Payment Systems (PDF §2.D.2, §2.D.3)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| PAY-01 | Multiple recharge coin packages + bonus coins + promos | P0 | User | Package grid with bonus badges | Package catalog API | CRUD packages & promos | — | Low | Currency support (USD, SAR, AED, INR, etc.)? |
| PAY-02 | Google Play Billing & Apple App Store IAP | P0 | User | Play Billing Library v7+ | Server-side receipt verification (RTDN / App Store Server API) | View payment records | Google Play Console, App Store | Very High | Note: 15–30% store fee applies to digital goods. |
| PAY-03 | Failed/pending txn management, refund & reconciliation | P0 | System/Admin | Retry/support state | Idempotent order state machine + webhook reconciliation | Process refunds/adjustments | Play RTDN webhooks | High | Support external web recharge / local gateways too (e.g., Stripe, Moyasar, Tap)? |

### 12. Agency Management (PDF §2.F.1, §2.F.5)

| ID | Requirement | Priority | Role | Mobile/Web | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| AGN-01 | Agency registration, application & super admin approval | P1 | Agency/Admin | Application form / web portal | Onboarding workflow state machine | Approve/reject agencies | — | Medium | Is Agency dashboard mobile-in-app, web portal, or both? |
| AGN-02 | Agency profile, owner dashboard, host recruitment & targets | P1 | Agency Owner | KPI cards (hosts, active/inactive, earnings, commission, targets) | Aggregation queries + target tracking | Monitor all agencies | Earnings module | High | — |
| AGN-03 | Monthly performance & host-wise activity reports | P1 | Agency Owner | Filterable reports & CSV export | Scheduled rollups | Global reports | BullMQ | Medium | — |

### 13. Agent & Host Management (PDF §2.F.2, §2.F.3)

| ID | Requirement | Priority | Role | Mobile/Web | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| AGT-01 | Create/manage agents & assign hosts to agents | P1 | Agency/Admin | Agent roster & assignment UI | Hierarchy table (Agency → Agent → Host) | CRUD agents | Agency module | Medium | Can one host belong to only one agency/agent? |
| AGT-02 | Agent performance, recruitment & commission tracking | P1 | Agent/Agency | Agent dashboard | Commission rollups | Audit | Earnings | Medium | — |
| HST-01 | Host registration, verification & agency assignment | P1 | Host/Admin | Verification form (KYC?) | Host state & verification flow | Approve/assign hosts | S3 | Medium | Is ID/liveness KYC required for hosts? |
| HST-02 | Host activity tracking & voice-room participation records | P1 | Host/Agency | Valid hours/days view | Session duration tracker from room heartbeat | Review logs | Room presence | High | Minimum valid live-day/hour rules for salary? |
| HST-03 | Host earning reports, gift tracking & targets | P1 | Host | Earnings screen | Aggregations | Configure targets | Wallet/Gift | Medium | — |

### 14. Earnings, Commissions & Withdrawals (PDF §2.F.4)

| ID | Requirement | Priority | Role | Mobile/Web | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| EARN-01 | Configurable commission % (agency/agent/host) | P1 | Admin | Read-only rate view | Versioned commission rule engine | Configure rates | Financial ledger | High | Flat % or tiered target-based %? |
| EARN-02 | Withdrawal requests, verification, approval & rejection | P1 | Host/Agency/Admin | Request form (amount, payout method) | Reserve balance → payout state machine | Approve/reject/mark paid | Anti-fraud, KYC | High | Payout methods (bank, PayPal, Wise, crypto, local)? Min withdrawal? |

### 15. User Reporting & Moderation (PDF §2.I.1, §2.I.3)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| MOD-01 | User, content, profile & room reporting | P0 | User | Report sheet with reason + screenshot | Report ticket creation | Review/investigate queue | S3 | Medium | — |
| MOD-02 | User suspension, account banning & moderation history | P0 | Admin | Banned screen + appeal hint | Token revocation + ban enforcement | Ban/unban + audit log | Auth, Audit | Medium | Auto-moderation / profanity filter lists? |

### 16. Notifications (PDF §2.G.2)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| NOTF-01 | Push notifications (follower, friend req, gift, room invite, VIP expiry, system announcements) | P0 | All | Notification center + FCM handler + deep links | BullMQ dispatch queue + FCM | Send broadcast notifications | Firebase Cloud Messaging | Medium | In-app notification inbox retention period? |

### 17. Admin Panel (PDF §3)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| ADM-01 | Web-based Super Admin Panel covering Dashboard, Users, Rooms, Gifts, Coins/Finance, VIP, Agency/Host, CMS, Languages, Roles & Permissions | P0/P1 | Admin/Ops | N/A | Dedicated RBAC-protected admin APIs + audit logs | Full Next.js web app | RBAC, Audit Log | Very High | Required admin roles (Super Admin, Finance, Moderator, Support, Ops)? |

### 18. Analytics & Reporting (PDF §3 Dashboard & Analytics)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| ANL-01 | DAU/MAU, total users, active rooms, agencies/agents/hosts, coin sales, gifts, VIP, revenue & commissions | P1 | Admin | N/A | Rollup jobs + analytics endpoints | Recharts dashboards + export | BullMQ, PG | Medium | Real-time vs hourly/daily rollups? |

### 19. Security & Anti-Fraud (PDF §2.I.2)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| SEC-01 | Payment verification, duplicate txn prevention (idempotency), coin validation, withdrawal verification, suspicious activity monitoring, RBAC, audit logs | P0 | System/Admin | TLS, Play Integrity (recommended), Keystore | Idempotency keys, PG serializable/row-locked ledger, rate limits, immutable audit logs | Review alerts & logs | Redis, PG, Sentry | High | Device binding / anti-emulator policy? |

### 20. Localization & Arabic/English Support (PDF §2.H)

| ID | Requirement | Priority | Role | Mobile | Backend | Admin | Dependencies | Complexity | Open Questions |
|---|---|---|---|---|---|---|---|---|---|
| L10N-01 | Full Arabic & English with complete Arabic RTL layouts, navigation, typography, localized notifications, onboarding selector & admin translation management | P0 | All | Compose native RTL (`LocalLayoutDirection`), `strings.xml` + dynamic bundle, Arabic font | Accept-Language header, localized FCM templates | Translation CMS | — | Medium | Any additional launch languages (Urdu, Turkish, Hindi, French)? |
