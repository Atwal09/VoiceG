# API and WebSocket Event Plan

Unified contract plan for the **NestJS REST API** (`/api/v1/*`) and **Socket.IO Real-Time Gateway** (single WSS connection per authenticated mobile client, multiplexed across rooms, chat, gifts, and all 6 games).

---

## 1. REST API Groups (`/api/v1`)

| Module | Key Endpoints | Purpose |
|---|---|---|
| **Auth** | `POST /auth/otp/request`, `POST /auth/otp/verify`, `POST /auth/register/email`, `POST /auth/login/email`, `POST /auth/oauth/:provider`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/password/forgot`, `POST /auth/password/reset` | OTP, email, OAuth, rotating refresh tokens, recovery |
| **Users & Social** | `GET /users/me`, `PATCH /users/me`, `POST /users/me/upload-url`, `GET /users/:id`, `GET /users/search?q=`, `POST /users/:id/follow`, `DELETE /users/:id/follow`, `POST /friends/request`, `POST /friends/:reqId/respond`, `POST /users/:id/block`, `GET /leaderboards/:type?period=` | Profiles, public ID, presigned S3 upload, social graph, leaderboards |
| **Messaging** | `GET /conversations`, `GET /conversations/:id/messages?cursor=`, `POST /conversations/:id/messages`, `POST /conversations/:id/read` | Persistent 1:1 DM history & read state |
| **Voice Rooms** | `GET /rooms?category=&q=&cursor=`, `POST /rooms`, `GET /rooms/:id`, `PATCH /rooms/:id`, `DELETE /rooms/:id`, `POST /rooms/:id/join`, `POST /rooms/:id/leave`, `POST /rooms/:id/heartbeat`, `POST /rooms/:id/moderators`, `POST /rooms/:id/bans`, `GET /room-categories` | Discovery, lifecycle, RTC token issuance, moderation |
| **Games (V1 — 6 Games)** | `GET /games` (catalog of 6 games + rules/player counts), `GET /rooms/:roomId/games/active`, `POST /rooms/:roomId/games` (create lobby), `GET /games/sessions/:sessionId`, `GET /games/sessions/:sessionId/moves` (history/replay), `GET /users/:id/game-stats`, `GET /leaderboards/games/:gameType` | Game catalog, session creation, stats & replay history |
| **Gifts & Wallet** | `GET /gifts`, `POST /gifts/send` (**`Idempotency-Key` header**), `GET /gifts/history`, `GET /wallet`, `GET /wallet/ledger?cursor=`, `GET /coin-packages` | Atomic gifting, balance, append-only ledger |
| **Payments (IAP)** | `POST /payments/orders`, `POST /payments/verify/google`, `POST /payments/verify/apple`, `POST /payments/webhooks/google-rtdn`, `POST /payments/webhooks/apple` | Server-verified purchases & refunds |
| **VIP** | `GET /vip/levels`, `POST /vip/purchase`, `GET /vip/me` | VIP tiers, purchase, active entitlements |
| **Agency / Host** | `POST /agencies/apply`, `GET /agency/dashboard`, `GET /agency/hosts`, `POST /agency/agents`, `GET /host/dashboard`, `GET /host/earnings`, `POST /withdrawals`, `GET /withdrawals` | Agency onboarding, hierarchy, activity, commissions, payouts |
| **Moderation & Notif** | `POST /reports`, `GET /notifications`, `POST /notifications/read`, `POST /devices/fcm-token` | User reports, inbox, push tokens |
| **Admin (RBAC)** | `/admin/auth/*`, `/admin/analytics/overview`, `/admin/users/*`, `/admin/rooms/*`, `/admin/games/*` (+ quiz/word banks!), `/admin/gifts/*`, `/admin/finance/*`, `/admin/vip/*`, `/admin/agencies/*`, `/admin/withdrawals/*`, `/admin/reports/*`, `/admin/cms/*`, `/admin/translations/*`, `/admin/roles/*`, `/admin/audit-logs` | Super Admin & role-scoped Agency Portal APIs |

---

## 2. Socket.IO Real-Time Event Plan (Single Multiplexed Connection)

### A. Connection & Presence
- **Client → Server:** `auth:handshake` (JWT on connection), `presence:ping`
- **Server → Client:** `auth:ok`, `error:event { code, message, refId }`, `user:online_changed`

### B. Voice Room & 20+ Mic Seats
- **Client → Server:**
  - `room:join { roomId }` / `room:leave { roomId }` / `room:sync { roomId, lastStateVersion }`
  - `room:heartbeat { roomId, isPublishing, isBackground }`
  - `room:chat_send { roomId, text }`
  - `seat:request { roomId, preferredIndex? }` / `seat:cancel_request { roomId }`
  - `seat:approve { roomId, userId, seatIndex }` / `seat:reject { roomId, userId }`
  - `seat:leave { roomId, seatIndex }`
  - `seat:lock { roomId, seatIndex, locked }`
  - `seat:mute_host { roomId, seatIndex, muted }` / `seat:mute_self { roomId, seatIndex, muted }`
  - `seat:kick { roomId, seatIndex }`
  - `room:mod_action { roomId, targetUserId, action: 'mute_text'|'kick'|'ban' }`
- **Server → Client:**
  - `room:snapshot { room, seats[20+], membersCount, activeGame?, stateVersion }`
  - `room:member_joined` / `room:member_left` / `room:notice_updated`
  - `room:chat_message`
  - `seat:updated { seatIndex, occupant?, isLocked, isMutedByHost, isSelfMuted, stateVersion }`
  - `seat:request_queue_updated { requests[] }`
  - `rtc:token_refresh { token, role: 'listener'|'publisher', expiresAt }`
  - `gift:sent { txId, sender, receiver, gift, quantity, comboCount, effectTier }`
  - `dm:message` / `dm:read`

### C. Reusable Multiplayer Game Events (Shared Across All 6 Games)

- **Client → Server:**
  - `game:create { roomId, gameType, config }` → creates lobby inside the voice room
  - `game:invite { sessionId, targetUserIds[] }` → invites selected users in the room
  - `game:join { sessionId, asSpectator? }` → join lobby or spectate (does NOT touch voice room)
  - `game:leave { sessionId }` → leave lobby/match cleanly (does NOT disconnect voice)
  - `game:ready { sessionId, ready: boolean }`
  - `game:start { sessionId }` → host starts once `minPlayers` met
  - **`game:action { sessionId, actionId, payload }`** → generic validated move/action endpoint (idempotent via `actionId`!)
  - `game:draw_offer { sessionId }` / `game:draw_respond { sessionId, accept }` *(Chess)*
  - `game:resign { sessionId }` *(Chess, Tic-Tac-Toe, RPS, Ludo)*
  - `game:rematch { sessionId }`
  - `game:sync { sessionId, lastSeq }` → recover exact state after network blip

- **Server → Client:**
  - `room:active_game_updated { roomId, activeGameSummary | null }` *(updates mini-bar for everyone in the voice room)*
  - `game:invited { sessionId, gameType, inviter, roomId }`
  - `game:lobby_updated { sessionId, gameType, players[], spectatorsCount, config, status }`
  - `game:started { sessionId, gameType, view, seq, serverTime }` *(per-player `projectViewForPlayer` payload!)*
  - `game:state_updated { sessionId, seq, view, lastActionSummary, turnUserId?, turnDeadline?, serverTime }`
  - `game:action_rejected { sessionId, actionId, code, message }` *(e.g. `ILLEGAL_MOVE`, `NOT_YOUR_TURN`, `ALREADY_ANSWERED`)*
  - `game:draw_offered { sessionId, byUserId }` *(Chess)*
  - `game:finished { sessionId, gameType, outcome: { winners[], losers[], isDraw, reason, scores{} }, rematchAvailable }`
  - `game:cancelled { sessionId, reason }`

### D. `game:action` Payloads per Game (Compact JSON)

| Game | `payload` Shape (Client → Server) | Key Server-Computed Output in `view` |
|---|---|---|
| **Tic-Tac-Toe** | `{ cellIndex: 0..8 }` | `board[9]`, `turnUserId`, `winningLine?` |
| **Quiz Battle** | `{ roundIndex, optionIndex: 0..3 }` | `question { text, options[4] }`, `roundDeadline`, `reveal? { correctIndex, scores }` |
| **Word Guess** | `{ type: 'letter'|'word', value: string }` | `maskedWord`, `guessedLetters[]`, `attemptsLeft`, `scores` |
| **Rock Paper Scissors** | `{ roundIndex, choice: 'rock'|'paper'|'scissors' }` | `round`, `committedUserIds[]` (hidden!), `reveal? { choices, roundWinner }` |
| **Chess** | `{ from: 'e2', to: 'e4', promotion?: 'q'|'r'|'b'|'n' }` | `fen`, `lastMove`, `inCheck`, `isCheckmate`, `isStalemate`, `isDraw`, `drawReason?`, `captured`, `clocksMs?` |
| **Ludo** | `{ type: 'roll' }` OR `{ type: 'move', tokenId: 0..3 }` | `diceValue`, `validMovableTokenIds[]`, `players[].tokens[4]`, `turnUserId`, `rankings[]` |

---

## 3. Standard Error Codes
`UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMITED`, `ROOM_FULL`, `ROOM_BANNED`, `SEAT_TAKEN`, `INSUFFICIENT_COINS`, `IDEMPOTENT_REPLAY`, `GAME_FULL`, `GAME_NOT_ACTIVE`, `NOT_YOUR_TURN`, `ILLEGAL_MOVE`, `INVALID_ACTION`, `STALE_SEQUENCE`.
