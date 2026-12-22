# Hago vs SUGO Comparison

**Compared Artifacts:**
- **Hago:** `com.yy.hiyo` v`5.60.0` (14 DEX, 141,087 types, 36 arm64 `.so` libs, ~276 MB APKs)
- **SUGO:** `com.voicemaker.android` v`2.48.0.1` (9 DEX, 64,641 types, 29 arm64 `.so` libs, ~187 MB APKs) + v`2.55.0.1` native diff

---

## 1. Side-by-Side Technical Comparison

| Dimension | Hago (`com.yy.hiyo` 5.60.0) | SUGO (`com.voicemaker.android` 2.48.0.1) | Relevance to Our Client |
|---|---|---|---|
| **Codebase Scale** | Very large (14 DEX, 141k types) — bloated with 8+ ad networks | Moderate-large (9 DEX, 65k types) — cleaner feature modules | Build lean & modular from day one |
| **UI Framework** | XML Views + DataBinding/ViewBinding (no Compose) | XML Views + ViewBinding/DataBinding (no Compose) | **Greenfield advantage:** Use **Jetpack Compose** |
| **DI Framework** | Dagger 2.38.1 | **Hilt 2.50** | Adopt **Hilt** |
| **Networking** | OkHttp + Cronet + Protobuf v3 + WebSocket | **gRPC over OkHttp** + Retrofit + Protobuf | Use **REST (Retrofit/OkHttp) + Socket.IO** (simpler to maintain & debug than raw gRPC) |
| **Local Storage** | ObjectBox + Room 2.7.2 + DataStore | MMKV + LevelDB (dropped in 2.55) + DataStore | Use **Room + DataStore** (clean, official AndroidX) |
| **Voice/RTC SDK** | Proprietary YY **Thunder Live** (`libthunder.so`, 8.3 MB) | **ZEGO LiveRoom** (`libZegoLiveRoom.so`, 25.9 MB) | **ZEGO Express** (or Agora) — Thunder is proprietary/unavailable |
| **Background Audio** | `ChannelKeepAliveService` (FGS mic + playback + projection) | `PTStreamService` (FGS mic + playback; +projection in 2.55) | Required pattern for stable background voice |
| **Mic Seat Architecture** | Protobuf `lpf_liveinterconnect.proto` (`LivePositionInfo`, `OpLivePositionReq`) | `PTSeatView`, `PTSeatTemplateSelectActivity` (selectable templates) | Adopt server-authoritative seat map + template model |
| **Multiplayer Games** | **Cocos2d-x** (`libyyruntime.so`, 25.2 MB) — dynamic JS/Lua packages | **Native Kotlin/Android Ludo** (`com/biz/ludo/`, 1,738 classes) | Defer until client confirms game scope |
| **Gift Animations** | **SVGA** (`SVGAPlayer`) + GIF | **PAG (`libpag.so`)** + **Lottie** + `PathEffectView` | **PAG / Lottie** (or SVGA) — PAG is modern & supports dynamic slots |
| **Image Loading** | Glide + `libglide-webp.so` | Fresco **and** Glide (duplicated!) | Use **one** loader: **Coil 3** (Compose-native) |
| **Beauty / AR Filters** | OrangeFilter (`10.9 MB`) | SenseTime (`15.2 MB`) + ML Kit Face Detection | Skip unless video calls/filters are confirmed |
| **Wallet & Billing** | Google Play Billing + regional recharge lists | Google Play Billing + `JustPayManager` + coin-seller dialog | Server-authoritative ledger + Play/Apple IAP |
| **VIP / Noble / Family** | `svip`, `privilege`, `medal`, `family`, `fans_club` | `NobleActivity`, `EquipmentActivity`, `GuardActivity`, `com/biz/family` | Directly relevant to PDF §2.E |
| **Agency / Host / Withdrawals** | `anchorlevel` + `revenue` (full dashboard UNKNOWN) | Not native Activities (full dashboard UNKNOWN — likely web/H5) | **Must build independently** (web portal + backend) |
| **Arabic / RTL** | 14 langs, `drawable-ldrtl*`, 1 `layout-ldrtl` | 19–20 langs, explicit RTL Lottie/PAG assets (`*_rtl.json`, `*_ar.pag`) | Follow SUGO's approach: mirror animations & full Compose RTL |
| **Push** | FCM + HMS + OPPO + Xiaomi | FCM + HMS | Start with **FCM** (+ HMS only if Huawei region launch needed) |
| **Crash / APM** | KOOM + ByteHook + ShadowHook + APMInsight + Sword APM | Firebase Crashlytics + Bugly (→ `libxcrash` in 2.55) | **Firebase Crashlytics + Sentry** |
| **Security** | RiskControl SDK, `lpf_audit.proto`, Play Integrity, `libpglarmor.so` | `libmicoCrypto`, `libsec_cryptor`, `libsec_finger`, Liveness, Play Integrity | Play Integrity + TLS + server-side anti-fraud & audit logs |
| **Ad Mediation** | Heavy (8+ ad SDKs) | None observed | Do **not** include ad SDKs unless requested |

---

## 2. Feature Matrix

| Category | Hago | SUGO | Both | Insufficient Evidence | Client Needs It? |
|---|---|---|---|---|---|
| Phone/OTP & Social Login | Yes | Yes | **Yes** | — | **Yes (P0/P1)** |
| User Profiles, Level, Medals | Yes | Yes | **Yes** | — | **Yes (P0/P1)** |
| 1:1 DM & Friend Graph | Yes | Yes | **Yes** | — | **Yes (P0/P1)** |
| Live Voice Rooms & Mic Queue | Yes | Yes | **Yes** | Exact 20+ seat max | **Yes (P0 — min 20 seats)** |
| Room Moderation (Mute/Kick/Ban/Admin) | Yes | Yes | **Yes** | — | **Yes (P0)** |
| Cross-Room PK | Yes | Yes | **Yes** | — | Optional (not in PDF) |
| 1:1 Video/Audio Calls | Partial (secretcall) | Yes | **Yes** | — | **Unclear (not in PDF)** |
| Dynamic Multi-Game Engine (Cocos2d-x) | **Yes** | No | — | — | **Unclear (not in PDF)** |
| Native Ludo Module | No (dynamic) | **Yes** | — | — | **Unclear (not in PDF)** |
| Animated Gifts & Entry Effects | SVGA | PAG + Lottie | **Yes** | — | **Yes (P0/P1)** |
| Virtual Coins & IAP Recharge | Yes | Yes | **Yes** | Backend ledger | **Yes (P0)** |
| VIP / Noble / Frames | Yes | Yes | **Yes** | — | **Yes (P1)** |
| Agency / Agent / Host / Withdrawals | Partial | Partial | — | **Yes (backend/web)** | **Yes (P1 — full spec in PDF)** |
| Arabic RTL Support | Yes | Yes (stronger assets) | **Yes** | — | **Yes (P0)** |
| Web Super Admin Panel | N/A | N/A | — | **Yes (server-side)** | **Yes (P0/P1)** |

---

## 3. Worth Adopting vs Avoiding

**Worth Investigating / Adopting:**
1. **SUGO's modular voice room separation** (`PTStreamService` foreground audio lifecycle + `PTRoomActivity` + `PTSeatTemplate` dynamic seat layouts + seat-anchored speaking/emoji effects).
2. **Hago's heartbeat protocol design** (`lpf_heartbeat.proto` separating channel-listener heartbeat vs active-publisher heartbeat + `backgroundFlag`).
3. **SUGO's PAG + Lottie animation approach** (tiny asset sizes, GPU rendering, dynamic image slots, explicit RTL animation variants).
4. **SUGO's focused dependency footprint** (no ad-mediation bloat, no Cocos2d-x unless multi-game is actually required).

**Avoid Copying:**
1. **Duplicated libraries** (Hago uses ObjectBox + Room; SUGO uses Fresco + Glide). Pick **one** per concern.
2. **Heavy legacy View/DataBinding boilerplate** — use Jetpack Compose for greenfield UI speed & native RTL.
3. **Ad mediation SDKs** (Pangle, IronSource, MBridge, etc.) — hurt startup, APK size, memory, and battery.
4. **Proprietary/closed SDKs** (Thunder Live, SenseTime, OrangeFilter, YY RiskControl). Use commercially supported global SDKs (ZEGO/Agora, Firebase, Sentry).
