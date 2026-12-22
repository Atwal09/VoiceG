# SUGO Technical Analysis

**Primary Reference Artifact:** `E:\GameAndVoice\sugo\sugovoicemaker\` (extracted `com.voicemaker.android` v`2.48.0.1`, versionCode `316`) + `config.arm64_v8a.apk` (29 `.so` libs).  
**Secondary Artifact:** `E:\GameAndVoice\hago\app\src\main\` (misplaced partial export of **SUGO v`2.55.0.1`**, versionCode `331`, `minSdk 29`, `targetSdk 36`, 30 `.so` libs).

---

## 1. Evidence Classification Legend
- **CONFIRMED:** Direct evidence in `AndroidManifest.xml`, 9 DEX files (64,641 type descriptors), `META-INF/*.version`, `assets/`, `res/`, or native `.so` binaries.
- **LIKELY:** Strong architectural indicator from naming/structure without decompiled method bodies.
- **UNKNOWN:** Insufficient evidence in the client APK (e.g., server-side implementation).

---

## 2. Core Architecture & Technology Stack

| Area | Finding | Evidence | Confidence |
|---|---|---|---|
| Scale & Modularity | Cleaner, more focused codebase than Hago: **9 DEX files**, **64,641 type descriptors**. Feature modules split cleanly: `com/voicemaker` (10,752), `com/biz` (9,798 — `audio` 4,058, `ludo` 1,738, `user` 898, `feed` 399, `family` 327, `msg` 312, `auth` 308, `setting` 303), `libx` (1,513+). | `classes.dex`–`classes9.dex` | CONFIRMED |
| Entry Points | `com.voicemaker.splash.SplashActivity` → `com.voicemaker.main.MainActivity`. | `AndroidManifest.xml` | CONFIRMED |
| UI Framework | Android Views + **ViewBinding (`8.10.1`) / DataBinding (`4.2.1`)**, **RecyclerView (`1.3.2`)**, **ViewPager2 (`1.1.0-beta02`)**, **Material (`1.11.0`)**, **CameraX (`1.5.0-beta01`)**. **No Jetpack Compose.** | `META-INF/*.version` | CONFIRMED |
| DI & Concurrency | **Dagger Hilt (`2.50`)** + **Kotlin Coroutines (`1.7.3`)** + **kotlinx.serialization** (296 classes). | `META-INF/*.version`, DEX | CONFIRMED |
| Local Persistence | **MMKV** (`libmmkv.so`), **LevelDB** (`libleveldbjni.so` in v2.48; removed in v2.55), **Jetpack DataStore Preferences (`1.0.0`)**. No Room database detected. | `.so`, `META-INF`, DEX | CONFIRMED |
| Networking & RPC | **gRPC over OkHttp** (`io/grpc`, 748 classes; `libx_okhttp_grpc_release`), **Retrofit**, **Protobuf** (`com/voicemaker/protobuf`, 4,995 classes; `proto/party`, 1,201; `proto/social_game`, 421). | `META-INF`, DEX | CONFIRMED |
| Image Loading | **Dual stack:** **Fresco** (`com/facebook/imagepipeline`, `libimagepipeline.so`, `libstatic-webp.so`, `libgifimage.so`, used for room seats & rounded avatars) **AND** **Glide** (432 classes). | DEX, `.so` | CONFIRMED |
| Video & Beauty | **Media3 / ExoPlayer** (2,247 classes), **SenseTime AR/Beauty** (`libst_mobile.so`, 15.22 MB; `libstmobile_jni.so`), **ML Kit Face Detection** (`libface_detector_v2_jni.so`, 8.52 MB), `com/voicemaker/chat/video/beauty` (239 classes). | DEX, `.so` | CONFIRMED |
| Customer Support | **Sobot SDK** (`com/sobot/*`, 2,491 classes; `libsobot.so`). | DEX, `.so` | CONFIRMED |

---

## 3. Live Voice Rooms, Seats & Moderation (Highest Relevance to Client)

- **Voice/RTC SDK:** **ZEGO LiveRoom SDK** (`libZegoLiveRoom.so` **25.87 MB**, `com/zego/*` **645 classes**: `zegoliveroom`, `zegoavkit2/mixstream`, `automixstream`, `soundlevel`, `frequencyspectrum`, `audioprocessing`, `networkprobe`, `networktrace`). **CONFIRMED**
- **Audio Lifecycle & Foreground Service:**
  - `com.biz.audio.core.stream.PTStreamService` with `FOREGROUND_SERVICE_MICROPHONE` and `FOREGROUND_SERVICE_MEDIA_PLAYBACK` (v2.55 adds `FOREGROUND_SERVICE_MEDIA_PROJECTION`). **CONFIRMED**
  - `com.biz.audio.core.ui.PTRoomActivity` — main voice/party room host activity. **CONFIRMED**
- **Mic Seats & Templates:**
  - `PTSeatView`, `PTSeatSingleView`, `PTSeatVideoView`, `PTSeatSingleVideoView`, `PTSeatType`, `PTSeatOpType`. **CONFIRMED**
  - `PTSeatTemplateSelectActivity` and `PTSeatTemplateAdapter` — **selectable seat layout templates** (server/client-driven seat counts). **CONFIRMED**
  - `PTSeatEffectAnimView`, `PTSeatEmotionView` — animated emoji/speaking effects anchored directly to seat coordinates. **CONFIRMED**
- **Room Hosts & Moderation:**
  - `AdminOpView`, `PTDialogAdminOp`, `AdminOpCallResult`, `RemoveAdminEvent`. **CONFIRMED**
  - `BlackKickListFragment`, `BlackKickAdapter`, `BlackoutActivity`. **CONFIRMED**
  - `SettingRoomActivity`, `UploadBgActivity`, `UploadGifBgActivity`, `AudioEventDetailActivity`, `CreateEventActivity`. **CONFIRMED**
  - Cross-room PK (`com/biz/audio/crossroompk/ui`, 140 classes), Room PK (`com/biz/audio/pk/ui`, 48), Lucky Bag (`luckybag/ui`, 46), Local/Live Music player (`LiveMusicActivity`, `LiveLocalMusicActivity`). **CONFIRMED**
- **Exact seat limit (20+?):** **UNKNOWN** without inspecting runtime seat template configs from the backend, though `PTSeatTemplateSelectActivity` confirms dynamic seat layouts are supported cleanly.

---

## 4. Gift Animations, Full-Screen Effects & Performance

- **Primary Animation Format:** **Tencent libpag (`.pag`)** (`libpag.so` 3.38 MB, `libffavc.so` 1.16 MB, `PagFileUtils`) — heavily used for gifts, room entry effects, level badges, PK progress, and dynamic image-slot replacement (`replacePagImageWithLocalPagFile`). **CONFIRMED**
- **Secondary Animation Format:** **Lottie** (`com/airbnb/lottie/*`, 224 classes) for UI icons, ripples, tab sliders, and RTL arrows (`arrow_to_allmic_rtl.json`, `close_to_arrow_rtl.json`). **CONFIRMED**
- **Gift Subsystems:** `com/biz/audio/giftpanel/gifts` (160), `giftpanel/ui` (91), `gift/luckygift` (45), `EffectAnimPlay`, `EffectAnimView`, `PathEffectView` (flying gift trail animations between seats), `assets/luckyGift/` (11 files), `assets/redPacket/` (4 files), `pag_audio_room_cp_enter_*.pag`. **CONFIRMED**
- **Why PAG + Lottie works well:** PAG renders After Effects compositions with native GPU acceleration and tiny file sizes (~10–250 KB per asset in `assets/`), plus supports dynamic avatar/name injection inside animations. **CONFIRMED** (runtime FPS: **UNKNOWN** without profiling).

---

## 5. Native Ludo Implementation (Unlike Hago!)

A major difference vs Hago: SUGO ships a **native Kotlin/Android Ludo module** directly inside the APK (`com/biz/ludo/`, **1,738 classes** + 15 MP3 sound effects in `res/raw/ludo_*.mp3`):
- `BizLudoManager`, `LudoManager`
- `Ludo2V2Teamup*Fragment` (2v2 team-up matchmaking & invites)
- `com/biz/ludo/game/{fragment,viewmodel,dialog,view,popup,net,logic}`
- `LudoBagActivity`, `shop/dialog`, `giftpanel/gifts` (in-game gifting)
- `proto/social_game` (421 classes). **CONFIRMED**

---

## 6. Wallet, Coins, VIP (Noble), Family & Messaging

- **Wallet & Recharge:** `com/biz/coin/ui/RechargeActivity`, `JustPayManager`, `OfflineRechargeViewModel`, `RechargeDiscountDialog`, `SVIPUpgradeTipDialog`, Google Play Billing (`billing-ktx`), `QuickSellerRechargeDialogActivity` (coin seller/agent recharge pattern!). **CONFIRMED**
- **VIP / Noble:** `com/voicemaker/main/noble/NobleActivity`, `CharmLevelUpActivity`, `EquipmentActivity` (frames/mounts/bubbles), `com/biz/guard/GuardActivity`, `hero_medal_pag.pag`. **CONFIRMED**
- **Family (Guild-like Social Group):** `com/biz/family/` (327 classes — `FamilyCreateActivity`, `FamilyHomeActivity`, `FamilyMemberListActivity`, `FamilySquareActivity`, `FamilyWarCombatInfoEvent`). **CONFIRMED**
- **Messaging & Calls:** `com/voicemaker/chat/` (2,245 classes) — 1:1 DM, group chat (`group/v2`), anonymous matching, official messages, 1:1 Audio/Video calls (`AudioActivity`, `VideoActivity`, `av_call_ring.mp3`, `av_call_hangup.mp3`). **CONFIRMED**
- **Formal Agency / Agent / Host Commission Dashboard:** Not evidenced as dedicated native Activities — **UNKNOWN** (in these platforms, agency/agent/host dashboards and withdrawals are almost always WebView/H5 or standalone web portals).

---

## 7. Security, Crash Reporting, Localization & v2.48 → v2.55 Evolution

- **Localization & RTL:** 19–20 languages including `ar`; explicit RTL-mirrored Lottie & PAG assets (`arrow_to_allmic_rtl.json`, `pt_clear_screen_guide_ar.pag`), `drawable-ldrtl*`, `layout-ldrtl-v17`. **CONFIRMED**
- **Security & Integrity:** `libmicoCrypto.so`, `libsec_cryptor.so`, `libsec_finger.so` (device fingerprinting), `LivenessResultActivity` (face liveness verification), `FakeAvatarAlertActivity`, `AlertDialogAvatarNotSafeActivity`, Play Integrity. **CONFIRMED**
- **Push:** FCM + Huawei HMS (`agconnect-core.properties`). **CONFIRMED**
- **Key Evolution Observed (SUGO v2.48 → v2.55):**
  1. `minSdkVersion` raised from `23` → `29` (drops Android 6–9); `targetSdkVersion` `35` → `36`.
  2. Replaced `libBugly_Native.so` + `libleveldbjni.so` with **`libxcrash.so` + `libzstd-jni-1.5.7-16.so`** (lighter crash dumper + fast zstd compression for logs/assets).
  3. Added `FOREGROUND_SERVICE_MEDIA_PROJECTION` permission.
  4. Slightly updated `libZegoLiveRoom.so` (25.87 MB → 25.88 MB) and `libpag.so` (3.37 MB → 3.38 MB).
