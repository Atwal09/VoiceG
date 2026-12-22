# In-Room Multiplayer Game System Architecture (V1)

**First-Release Scope (Exactly 6 Games):**
1. **Tic-Tac-Toe** (2 players, quick turn-based)
2. **Quiz Battle** (2–8 players, timed trivia)
3. **Word Guess** (2–6 players, secret-word guessing)
4. **Rock Paper Scissors** (2 players, best-of-N hidden commit)
5. **Chess** (2 players, standard FIDE rules & legal move validation)
6. **Ludo** (2–4 players, standard rules, server-authoritative dice)

**Hard Constraints:**
- Runs **inside existing group voice rooms** with **zero audio interruption**.
- Users can **join, spectate, minimize, or leave a game** without disconnecting from the voice room.
- **No Unity, Unreal Engine, or Cocos2d-x.** Built purely with **Kotlin + Jetpack Compose** (Android 2D `Canvas`/layout UI) and **NestJS + TypeScript + Socket.IO** (server-authoritative engine).

---

## 1. Lessons from Hago & SUGO (Applied Without Copying Code)

| Pattern | Source Reference | How We Apply It |
|---|---|---|
| **In-room game launch & return** | Hago (`VoiceRoomData`, `IRoomGameListCallback`, `voice_game_room.svga`) | Voice room hosts a **Game Drawer / Active Game Pill**. Opening a game expands a Compose overlay/sheet **inside the same `VoiceRoomScreen` lifecycle** while `VoiceRoomForegroundService` keeps ZEGO/Agora audio untouched. |
| **Native Kotlin Ludo** | SUGO (`com/biz/ludo/`, `res/raw/ludo_*.mp3`, 2v2/lobby/viewmodels) | Instead of embedding a heavy 25 MB Cocos2d-x runtime (Hago), build **lightweight native Compose 2D boards** (similar spirit to SUGO's native approach, much smaller & cleaner with Compose `Canvas` + minimal SFX). |
| **Independent audio focus** | SUGO (`PTStreamService`) | Optional subtle game SFX play via Android `SoundPool` at low volume (`USAGE_GAME` ducked under voice), with an instant **Mute Game SFX** toggle. |

---

## 2. Reusable Game-Session Plugin Architecture

To make adding a 7th, 8th, or 10th game trivial later, the backend and Android client share a strict **Game Plugin Contract**.

### Backend Contract (`backend/src/modules/games/engine/game-plugin.interface.ts`)

```text
GamePlugin<TState, TMove, TView>
├── gameType: 'tic_tac_toe' | 'quiz_battle' | 'word_guess' | 'rps' | 'chess' | 'ludo'
├── minPlayers: number
├── maxPlayers: number
├── defaultTurnTimeoutSec: number
├── initState(players, config): TState
├── validateAndApplyMove(state, playerId, move, serverCtx): MoveResult<TState>
├── handleTimeout(state, timedOutPlayerId, serverCtx): MoveResult<TState>
├── handlePlayerLeave(state, playerId): MoveResult<TState>
├── evaluateOutcome(state): GameOutcome | null   // winner(s), draw, scores, reason
└── projectViewForPlayer(state, viewerId): TView   // CRITICAL: hides secret data!
```

**Why `projectViewForPlayer()` is essential for anti-cheat:**
- **Word Guess:** Strips the secret word for guessers (shows blanks/revealed letters only).
- **Rock Paper Scissors:** Hides opponent's committed choice until both players submit (or round times out).
- **Quiz Battle:** Never sends the `correctOptionIndex` until the round timer closes.
- **Ludo:** Dice roll is generated **only on the server** using Node's `crypto.randomInt(1, 7)` (CSPRNG) — client only sends `roll_dice`.
- **Chess:** Server validates every move using a battle-tested TypeScript chess library (e.g., `chess.js`) — impossible to make illegal moves, spoof checks, or bypass promotion/en-passant/castling.

### Generic Session Lifecycle (Shared by All 6 Games)

```mermaid
stateDiagram-v2
    [*] --> LOBBY: Host/user creates game in room
    LOBBY --> INVITING: Invites sent (optional)
    LOBBY --> ACTIVE: Min players ready & host starts (or auto-start)
    ACTIVE --> ACTIVE: Validated move / turn / round / timeout
    ACTIVE --> PAUSED: Optional reconnect grace window (e.g. 20–30s)
    PAUSED --> ACTIVE: Player reconnects
    ACTIVE --> FINISHED: Win / Draw / Stalemate / Forfeit / Rounds done
    LOBBY --> CANCELLED: Creator cancels or room closes
    FINISHED --> LOBBY: Rematch (new session ID linked to previous)
    FINISHED --> [*]
```

### Android Shared Shell (`mobile-android/feature/feature-games/games-core/`)
- `GameSessionStateHolder`: subscribes to Socket.IO game events inside the active room scope.
- `GameLauncherBottomSheet`: grid of all 6 games with player-count badges and rules summary.
- `ActiveGameMiniBar`: floating collapsible pill inside the voice room showing live turn/score so players can minimize the game to check chat, send gifts, or manage mic seats **without leaving the match or voice**.
- `GameLobbyOverlay`: player slots, ready toggle, invite-from-room button, spectator count, start button.
- `GameResultDialog`: winner/draw banner, scores, rematch button, return-to-room button.
- `GameRendererRegistry`: maps `gameType` → lightweight Compose `@Composable` board/UI.

---

## 3. Specifications for Each of the 6 Games

### 1. Tic-Tac-Toe (`tic_tac_toe`)
- **Players:** 2 (spectators allowed) | **Turn timer:** 15 s (auto-forfeit or random fallback configurable)
- **Server state:** 9-cell array (`X`/`O`/empty), `currentTurn`, `turnDeadline`, `moveCount`.
- **Validation:** Cell empty, correct player's turn, session `ACTIVE`.
- **Outcome:** 3-in-a-row win, or draw at 9 moves.
- **UI:** Clean 3×3 Compose grid with subtle line draw animation; minimal memory.

### 2. Quiz Battle (`quiz_battle`)
- **Players:** 2–8 (simultaneous answer per round) | **Rounds:** e.g., 5–10 questions, 12–15 s each
- **Server state:** Selected question IDs (from localized PG `quiz_questions` — EN/AR), current round index, round deadline, per-player answers (hidden until reveal), cumulative scores.
- **Anti-cheat:** `correctOptionIndex` NEVER leaves the server until round ends. Duplicate answer rejected. Speed bonus computed strictly from server receipt timestamp.
- **Outcome:** Highest score wins; tie = draw (or tie-breaker).
- **UI:** Question card, 4 tappable answer buttons, linear countdown bar, compact live score strip.

### 3. Word Guess (`word_guess`)
- **Players:** 2–6 | **Modes:** Turn-based letter/word guess against server-picked word (from localized PG `word_bank` — EN/AR) **OR** round-based Wordle/hangman style.
- **Server state:** Secret target word (NEVER sent to clients while active), guessed letters/words, remaining attempts, hint level, scores.
- **Anti-cheat:** Server compares guesses and returns only masked state (`_ _ A _ E`) and letter feedback.
- **Outcome:** First to solve (or highest points across rounds) wins; all fail = reveal word & round draw.
- **UI:** Lightweight masked letter tiles, compact on-screen keyboard/input, attempts indicator, Arabic RTL word layout support.

### 4. Rock Paper Scissors (`rps`)
- **Players:** 2 | **Format:** Best of 3 or Best of 5 (first to 2 or 3 round wins)
- **Server state:** `round`, `choices: { p1?: R|P|S, p2?: R|P|S }` (masked in `projectViewForPlayer`!), `roundWins`, `roundDeadline` (10 s).
- **Anti-cheat:** Blind simultaneous commit — server reveals both choices simultaneously only after both players commit or timer expires.
- **Outcome:** Match winner once target wins reached.
- **UI:** 3 clean icon buttons (Rock/Paper/Scissors), masked "locked in" state, instant reveal banner + score dots.

### 5. Chess (`chess`)
- **Players:** 2 (1v1, White/Black assigned randomly or by creator preference; spectators allowed)
- **Rules Engine:** Standard FIDE chess via **`chess.js`** on the NestJS server — legal moves, castling (kingside/queenside), en passant, pawn promotion (Q/R/B/N chooser), check, checkmate, stalemate, threefold repetition, 50-move rule, insufficient material draw.
- **Server state:** `fen` string (compact ~50–80 bytes!), `pgn` move list, `turn`, `statusFlags (check, checkmate, stalemate, draw, drawReason)`, `capturedPieces`, optional per-player clock (`remainingMs` — e.g., Blitz 5m or turn timer 30–60s).
- **Anti-cheat:** Client sends `{ from, to, promotion? }`. Server validates legality with `chess.js`, rejects illegal moves with `INVALID_MOVE`, updates FEN, and broadcasts only the delta move + updated FEN + status flags.
- **UI:** Lightweight Compose `Canvas`/grid 8×8 board with crisp vector SVG/Compose piece drawables, tap-to-select + legal-move dot highlights, last-move highlight, red king highlight on **Check**, captured-pieces bar, promotion modal, resign / offer-draw buttons, checkmate/stalemate/draw result dialog, **board flips so player's color is at bottom**.
- **Voice-room integration:** Invitations to any room member, join/leave/resign without leaving voice, spectators can watch live.

### 6. Ludo (`ludo`)
- **Players:** 2–4 (Red, Green, Yellow, Blue; auto-mapped cleanly for 2, 3, or 4 players; spectators allowed)
- **Rules:** Standard Ludo — 4 tokens per player, roll `6` to exit base (and extra turn on `6` or capturing an opponent; configurable 3-consecutive-6s forfeit rule), safe star squares & home-column protection, exact roll required to enter finish triangle, capture sends opponent token back to base, **win condition:** first player to get all 4 tokens home (remaining players ranked or game ends immediately — configurable).
- **Server state:** `diceValue`, `diceRolled`, `hasBonusTurn`, `consecutiveSixes`, `players[seat].tokens[4]` (integer track positions: `-1` base, `0..51` main loop, `52..57` home lane, `58` finished), `validMovableTokenIds[]`, `turnIndex`, `turnDeadline`.
- **Anti-cheat:** Dice rolled **exclusively server-side** using `crypto.randomInt(1, 7)`. Server computes `validMovableTokenIds`; client sends `{ tokenId }`. Illegal token moves rejected. Turn timeout auto-rolls or auto-skips after grace period.
- **UI:** Clean, **simple 2D Compose `Canvas` Ludo board** (static vector grid + safe star icons + 4 home bases + flat circular tokens with simple linear step interpolation — **no heavy 3D/particle/PAG animations**). Small clickable 2D dice widget with subtle frame swap. Leave/minimize keeps player in voice room.

---

## 4. Network & Memory Efficiency
- **Tiny payloads:** Chess move ≈ 120 bytes; Ludo move ≈ 180 bytes; TTT/RPS/Quiz/Word ≈ 100–250 bytes.
- **Single Socket.IO connection:** Games reuse the **existing room Socket.IO connection** (just event names/room channel `game:{sessionId}`) — zero extra TCP/TLS handshakes!
- **Active game state in Redis:** Live state lives in Redis (`game:state:{sessionId}` with TTL) for sub-10 ms move latency; **final moves, sessions, and results** are persisted to PostgreSQL for history, stats, and leaderboards.
- **No heavy assets:** Pure vector Compose shapes + tiny SVG chess pieces + optional `<50 KB` compressed SFX clips. Estimated incremental APK size for all 6 games combined: **< 2–3 MB**.
