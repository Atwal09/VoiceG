# Hago Technical Analysis

**Reference Artifact:** `E:\GameAndVoice\hago\base.apk` (`com.yy.hiyo` v`5.60.0`, versionCode `52755`) + `split_config.arm64_v8a.apk` (36 `.so` libraries)  
**Important Note:** The JADX export folder `E:\GameAndVoice\hago\app\src\main\` does **not** contain Hago code (it contains an incomplete SUGO v2.55.0.1 export). All findings below come directly from Hago's `base.apk` binary manifest, 14 DEX files (141,087 type descriptors), 13 `.proto` files, `META-INF/*.version`, `assets/`, and native `.so` libraries. Backend implementation is **never** present in the APK.

---

## 1. Evidence Classification Legend
- **CONFIRMED:** Direct evidence found in APK entries, DEX type descriptors, `.proto` schemas, `AndroidManifest.xml`, `META-INF`, or native `.so` binaries.
- **LIKELY:** Strong architectural indicator from naming/structure, but method bodies were not decompiled.
- **UNKNOWN:** Insufficient evidence in the client APK (e.g., server-side logic or obfuscated internals).

---

## 2. Core Architecture & Technology Stack

| Area | Finding | Evidence | Confidence |
|---|---|---|---|
| Scale & Modularity | Massive legacy multi-module app: **14 DEX files**, **141,087 type descriptors**; primary namespaces `com/yy/hiyo` (43,332), `net/ihago` (12,319), `com/yy/appbase` (2,979), `com/yy/game` (2,440), `com/yy/im` (2,106). | `classes.dex`–`classes14.dex` | CONFIRMED |
| Entry Point | `com.yy.hiyo.MainActivity`, `FloatWindowActivity`, `BbsPostIntentActivity`. | `AndroidManifest.xml` | CONFIRMED |
| UI Framework | Traditional Android Views + **DataBinding/ViewBinding** (`8.6.1`), **RecyclerView** (`1.2.1`), **ViewPager2** (`1.0.0`), **Material** (`1.6.0`), **ConstraintLayout**. **No Jetpack Compose.** | `META-INF/*.version`, `databinding/*` | CONFIRMED |
| DI & Concurrency | **Dagger** (`2.38.1`, no Hilt) + **Kotlin Coroutines** (`1.10.1`). | `META-INF/*.version` | CONFIRMED |
| Local Persistence | Dual DB stack: **ObjectBox** (`io/objectbox/BoxStore`, `libobjectbox-jni.so`, e.g., `VoiceRoomHistoryDbBean`, `RechargeDbBean`) **plus** **Room** (`2.7.2`, SQLite `2.5.1`) and **DataStore** (`1.0.0`). | `META-INF/*.version`, `.so`, DEX | CONFIRMED |
| Networking & RPC | **OkHttp** (`okhttp-logging-interceptor`), **Cronet** (`libcronet.93.0.4533.0.so`), **Protobuf v3** (`lpf_*.proto` and `net/ihago/*` generated RPC models), WebSocket backup dispatcher (`HostDispatcherFactory$websocketBackupService$2`). | `.so`, `.proto`, DEX | CONFIRMED |
| Image Loading | **Glide** (`com/bumptech/glide`, 559 classes) + `libglide-webp.so`. | DEX, `.so` | CONFIRMED |
| Media & Video | **Media3 / ExoPlayer** (2,402 classes), **FFmpeg NEON** (`libffmpeg-neon.so`), `libtransvod.so`, `libyydec265.so` (H.265), `liborangefilterjni.so` (10.8 MB beauty/AR filters), `libvenusjni.so`. | DEX, `.so` | CONFIRMED |
| Crash & APM | **KOOM** (Kwai OOM dumper: `libkoom-fast-dump.so`, `libkoom-strip-dump.so`), **ByteHook / ShadowHook**, **APMInsight**, `libyycrashreport.so`, `libnativeanr.so`, Duowan Sword APM (`sword_apm_config.json`, `HeapAnalysisService`). | `.so`, `assets/`, Manifest | CONFIRMED |

---

## 3. Voice Communication & Live Rooms

- **RTC Engine:** Proprietary/YY ecosystem **Thunder Live SDK** (`com/thunder/livesdk/*`, 409 classes; `libthunder.so`, 8.28 MB) + `libycmedia.so` (4.76 MB) + `libaudiodenoise.so` (0.99 MB). **CONFIRMED**
- **Keep-Alive Service:** `com.yy.hiyo.channel.module.main.enter.ChannelKeepAliveService`, `MovieScreenLiveGuardService`, `CaptureScreenService`, `ForegroundLiveService`. Foreground service permissions include `MICROPHONE`, `MEDIA_PLAYBACK`, and `MEDIA_PROJECTION`. **CONFIRMED**
- **Room & Seat Protocol (`lpf_*.proto`):**
  - `lpf_channel.proto` (293 lines): channel heartbeat (10s interval), enter/exit broadcasts, edit channel, passwords (`EditChannelPasswordReq`), channel managers/roles (`ChannelRole`), mute/disable text, kick (`KickUserReq`), invites. **CONFIRMED**
  - `lpf_liveinterconnect.proto` (376 lines): same-channel and cross-channel mic-linking (`LivePositionInfo`, `PositionStatus`), apply/queue (`ApplyConnectReq`, `GetApplyConnectListReq`), invite/batch-invite, operate mic position (`OpLivePositionReq`). **CONFIRMED**
  - `lpf_liveroomtemplate.proto` / `lpf_liveroomtemplate_v2.proto`: room template layouts and live room metadata. **CONFIRMED**
  - `lpf_heartbeat.proto`: distinguishes heartbeat type `1` (channel) vs `2` (streaming/publishing) and `backgroundFlag`. **CONFIRMED**
- **Room Subsystems:** `com/yy/hiyo/channel/plugins` (5,178 classes), `component` (4,425), `module` (2,368), `net/ihago/room/srv/micup`, `micqueue`, `roompk`, `teamBattle`, `auction`, `paidshow`, `themeroom`, `amongus`. **CONFIRMED**
- **Exact seat limit (20+?):** **UNKNOWN** from client APK alone — templates are server-driven (`lpf_liveroomtemplate_v2.proto`).

---

## 4. Multiplayer Games & Ludo Integration

- **Game Engine:** Embedded **Cocos2d-x** (`org/cocos2dx/lib/*`, 464 classes: JS `186`, Lua `140`, common `101`) with huge native runtime **`libyyruntime.so` (25.19 MB)** and JS bridges (`assets/runtime_shared/builtin/jsb.js`, `jsb_webworker.js`). **CONFIRMED**
- **Game Modules (`com/yy/game/` — 2,440 classes):** `pkgame` (630), `teamgame` (374), `simplegame` (184), `module/gameroom` (86), `argame` (67), `matchgame` (46), `streakwin` (34), `webgame` (34), `cloudgame` (27). **CONFIRMED**
- **Game Launch Framework:** `com/yy/hiyo/game/framework/engine/cocos/GameProcessStartUp` and `GameMetaBoltHandler` indicate games run dynamically (potentially in a dedicated runtime/process) rather than hardcoded Java activities. **LIKELY**
- **Ludo Evidence:** Ludo is integrated as a dynamic runtime game package, not hardcoded board Java classes. Only 10 top-level classes directly contain `ludo`: `LudoGroupVH`, `ItemChannelLudoGroupBinding`, `LudoBarrage`, `LudoGamePropExtend`, `GetGameStatics4LudoisleReq/Res`, `GetLudoGameInfoReq/Res`. **CONFIRMED**
- **Voice + Game Interaction:** `com/yy/hiyo/game/base/VoiceRoomData`, `IRoomGameListCallback`, `net/ihago/room/srv/teamupmatch`, and `assets/voice_game_room.svga` show voice rooms can host/launch game sessions alongside audio. **CONFIRMED** (exact audio ducking/state sync internals: **UNKNOWN**).

---

## 5. Gifts, Animations, Wallet, VIP & Family

- **Animation Formats:** Heavily relies on **SVGA** (`com/opensource/svgaplayer/*`, e.g., `room_gift_entrance.svga`, `voice_game_room.svga`, `wallet_hand_draw_guide.svga`, `ktv_effect.zip`) + `libpl_droidsonroids_gif.so`. No `libpag.so` detected in arm64 split. **CONFIRMED**
- **Gifts & Effects:** `com/yy/hiyo/diy/gift/*`, `com/yy/hiyo/tools/revenue/giftwall/anim/GiftAnimationView`, `LuckyGiftBoxEffectConfig`, `net/ihago/money/api/giftwall` (85), `giftpanel` (53). **CONFIRMED**
- **Wallet & Recharge:** `net/ihago/money/` (3,918 classes), `com/yy/hiyo/wallet/prop` (1,315), `com/yy/hiyo/wallet/base` (364), `com/yy/hiyo/tools/revenue` (843), `com/android/billingclient` (Google Play Billing), region-specific recharge configs (`assets/recharge/recharge_list-{ae,br,id,in,sg,us}.txt`). **CONFIRMED**
- **VIP / Privileges / Family:** `net/ihago/money/api/svip` (65), `privilege` (155), `medal` (115), `dressup` (199), `theme3d` (90), `paylevel` (58), `anchorlevel` (64), `family` (340), `fans_club` (86), `couples` (271). **CONFIRMED**
- **Agency/Host Withdrawal UI:** `anchorlevel` and `tools/revenue` confirm creator/host economy exists. Formal multi-tier Agency → Agent → Host withdrawal workflow: **UNKNOWN** (likely web/H5 backend portals).

---

## 6. Auth, Push, Localization & Security

- **Authentication:** Phone OTP (`OtpCodeReceiver`, `OtpErrorReceiver`), Google (`androidx/credentials`), Facebook, LINE, Snap, VK, Zalo (`ZaloLoginController`). **CONFIRMED**
- **Push Notifications:** Multi-vendor push: **FCM** (`PushFirebaseMessagingService`), **Huawei HMS**, **OPPO**, **Xiaomi MiPush** (`com/yy/pushsvc/*`). **CONFIRMED**
- **Localization & RTL:** 14 languages including `ar` (Arabic) and `ur` (Urdu); `res/drawable-ldrtl*` (91 entries), `drawable-ar*` (6), `layout-ldrtl-v17` (1). **CONFIRMED**
- **Security & Risk Control:** `com/platform/riskcontrol/sdk/core/*` (`ChallengeHelper`, `RiskVerifyLayout`, `H5Activity`), `assets/yy_risk_web_validation.html`, `lpf_audit.proto` (audio/video/text/IM audit channels), `libpglarmor.so`, `libnms.so`, Play Integrity (`integrity.properties`). **CONFIRMED**
- **Ad Mediation (Not needed for our client unless requested):** Heavy ad stack (ByteDance/Pangle, IronSource/LevelPlay, MBridge, TradPlus, Fyber, InMobi, Vungle, AdMob). **CONFIRMED**
