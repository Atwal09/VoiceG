# Workspace Inventory

**Workspace Path:** `E:\GameAndVoice`  
**Inspection Date:** 2026-12-22  
**Mode:** Read-only discovery (no original files modified, moved, renamed, or deleted)

---

## 1. Critical Discovery: Misplaced JADX Export

Before reviewing individual files, note a major structural anomaly discovered during inspection:

| Location | Expected App | Actual App Identified | Package Name | Version / Build | Status |
|---|---|---|---|---|---|
| `E:\GameAndVoice\hago\base.apk` (+ splits) | Hago | **Hago** (`Hago- Party, Chat & Games`) | `com.yy.hiyo` | `5.60.0` (versionCode `52755`) | Complete split APKs (`base` + `arm64-v8a` + `armeabi-v7a`) |
| `E:\GameAndVoice\hago\app\src\main\` | Hago JADX export | **SUGO** (wrong app exported here!) | `com.voicemaker.android` | `2.55.0.1` (versionCode `331`) | Incomplete JADX export — only 2 `.java` files (`R.java`, `DebugProbesKt.java`), 0 app source classes |
| `E:\GameAndVoice\sugo\com.voicemaker.android.apk` (+ splits) | SUGO | **SUGO** | `com.voicemaker.android` | `2.48.0.1` (versionCode `316`) | Complete split APKs (`base` + `arm64-v8a` + `xxhdpi`) |
| `E:\GameAndVoice\sugo\sugovoicemaker\` | SUGO extracted APK | **SUGO** | `com.voicemaker.android` | `2.48.0.1` (versionCode `316`) | Raw unzipped base APK (`classes.dex`–`classes9.dex`, `res/`, `assets/`, `AndroidManifest.xml`) |

**Impact on Analysis:**
- Because the JADX Java export under `hago\app\src\main\java\` contains only 2 files and belongs to SUGO v2.55.0.1, **all deep reverse-engineering evidence for Hago (`com.yy.hiyo` v5.60.0) and SUGO (`com.voicemaker.android` v2.48.0.1)** in these reports was extracted directly (read-only) from:
  - Hago's `base.apk` (14 DEX files, 141,087 type descriptors, 13 `.proto` schemas, binary `AndroidManifest.xml`, `META-INF/*.version`, `assets/`, `res/`), plus `split_config.arm64_v8a.apk` (36 `.so` native libraries).
  - SUGO v2.48.0.1's extracted `sugovoicemaker\` (9 DEX files, 64,641 type descriptors, binary `AndroidManifest.xml`, `META-INF/*.version`, `assets/`, `res/`), plus `config.arm64_v8a.apk` (29 `.so` native libraries).
  - SUGO v2.55.0.1's `hago\app\src\main\` metadata and 30 `.so` native libraries (compared against v2.48.0.1).
- Method bodies and line-by-line business logic could not be inspected without full decompilation (`jadx` is not installed on this machine). Backend source code is never present in client APKs.

---

## 2. Directory & File Inventory

| Path | Type | File Count | Size (MB) | Notes |
|---|---:|---:|---:|---|
| `E:\GameAndVoice\hago\base.apk` | File | 1 | 217.38 | Hago v5.60.0 base APK (14,276 zip entries; 14 DEX files; 13,785 `res/`; 133 `assets/`) |
| `E:\GameAndVoice\hago\split_config.arm64_v8a.apk` | File | 1 | 30.69 | Hago arm64-v8a split (36 `.so` native libs) |
| `E:\GameAndVoice\hago\split_config.armeabi_v7a.apk` | File | 1 | 27.77 | Hago armeabi-v7a split |
| `E:\GameAndVoice\hago\app` | Dir | 150 | 61.62 | Misplaced SUGO v2.55.0.1 partial JADX export (`manifest.json`, 2 `.java` files, `config.arm64_v8a.apk` with 30 `.so` libs, `res/`) |
| `E:\GameAndVoice\hago\.gradle` | Dir | 15 | 0.07 | Gradle cache artifacts (`9.2.0`, `9.7.1`) |
| `E:\GameAndVoice\hago\build` | Dir | 1 | 0.13 | Empty/report build output |
| `E:\GameAndVoice\hago\META-INF` | Dir | 3 | <0.01 | APKMirror signature files (`APKMIRRO.RSA`, `APKMIRRO.SF`, `MANIFEST.MF`) |
| `E:\GameAndVoice\hago\info.json` | File | 1 | <0.01 | APKMirror metadata for `com.yy.hiyo` v5.60.0 |
| `E:\GameAndVoice\hago\build.gradle` | File | 1 | <0.01 | JADX-generated root Gradle (AGP `8.10.1`) |
| `E:\GameAndVoice\hago\settings.gradle` | File | 1 | <0.01 | `rootProject.name = 'UNKNOWN'`, `include 'app'` |
| `E:\GameAndVoice\hago\icon.png` | File | 1 | 0.02 | Hago launcher icon |
| `E:\GameAndVoice\hago\APKM_installer.url` | File | 1 | <0.01 | APKMirror installer shortcut |
| `E:\GameAndVoice\sugo\com.voicemaker.android.apk` | File | 1 | 124.55 | SUGO v2.48.0.1 base APK |
| `E:\GameAndVoice\sugo\config.arm64_v8a.apk` | File | 1 | 62.44 | SUGO v2.48.0.1 arm64-v8a split (29 `.so` native libs) |
| `E:\GameAndVoice\sugo\config.xxhdpi.apk` | File | 1 | 0.47 | SUGO v2.48.0.1 xxhdpi density split |
| `E:\GameAndVoice\sugo\manifest.json` | File | 1 | <0.01 | XAPK v2 manifest for `com.voicemaker.android` v2.48.0.1 |
| `E:\GameAndVoice\sugo\sugovoicemaker` | Dir | 7,950 | 130.92 | Extracted SUGO v2.48.0.1 APK (`classes.dex`–`classes9.dex`, `AndroidManifest.xml`, `resources.arsc`, `res/`, `assets/`, `META-INF/`) |

**Total Workspace Footprint:** ~656 MB across both reference folders.

---

## 3. Client Requirements Document

No PDF/DOCX requirements file was stored directly inside `E:\GameAndVoice\`. The client requirements document was **provided directly in the conversation** as a 9-page PDF titled **Triple Minds — Consulting | Development | Marketing**:
- Starts at Section **2. Detailed Features & Functionalities** (Sections A–I: User Registration & Profile Management, Live Voice Chat Rooms, Virtual Gifts & Animation System, Coins/Wallet & Recharge System, VIP Membership System, Agency & Agent Management System, Social Networking & Engagement, Language & Localization, Security/Moderation & Anti-Fraud).
- Continues to Section **3. Web-Based Super Admin Panel** (Dashboard & Analytics, User Management, Voice Room Management, Gift Management, Coin & Financial Management, VIP Management, Agency & Host Management, CMS & General Settings).
- **Missing front matter:** Page 1 starts at Section `2.`, indicating Section `1.` (likely Executive Summary, Project Overview, Scope, or Objectives) was omitted from the provided PDF excerpt. Flagged in `OPEN_QUESTIONS_FOR_CLIENT.md`.

---

## 4. APK Metadata Comparison

| Field | Hago (`base.apk`) | SUGO v2.48.0.1 (`sugo/`) | SUGO v2.55.0.1 (`hago/app/src/main/`) |
|---|---|---|---|
| Package Name | `com.yy.hiyo` | `com.voicemaker.android` | `com.voicemaker.android` |
| Version Name | `5.60.0` | `2.48.0.1` | `2.55.0.1` |
| Version Code | `52755` | `316` | `331` |
| `minSdkVersion` | `23` (Android 6.0) | `23` (Android 6.0) | `29` (Android 10) |
| `targetSdkVersion` | Unknown (not in `info.json`) | `35` (Android 15) | `36` (Android 16) |
| Languages | `ar, en, es, hi, in, ja, ko, ms, pt, ru, th, tr, ur, vi` | `ar, az, de, en, es, fr, god, hi, in, ja, lo, ms, pt, th, tr, vi, zh, zh-CN, zh-TW` | `ar, az, de, en, es, fr, hi, in, ja, kk, lo, ms, pk, pt, th, tr, uz, vi, zh, zh-TW` |
| Architectures | `arm64-v8a`, `armeabi-v7a` | `arm64-v8a` | `arm64-v8a` |
| DEX File Count | 14 (`classes.dex`–`classes14.dex`, ~179 MB uncompressed) | 9 (`classes.dex`–`classes9.dex`, ~61 MB uncompressed) | Not present in export |
| Total Type Descriptors | 141,087 | 64,641 | Not available |
| Native `.so` Count (arm64) | 36 | 29 | 30 |

---

## 5. Completeness & Limitations

- **Decompilation completeness:** `hago\app\src\main\java\` has only 2 files (`R.java`, `DebugProbesKt.java`). No Java/Kotlin business logic files are decompiled for either app.
- **Obfuscation:** Both apps apply R8/ProGuard obfuscation (short class names like `a`, `b`, `c` inside packages), though package hierarchies, ViewModels, Activities, Services, Protobuf messages, and native `.so` names remain clearly readable.
- **Inspection tools available:** Python 3.14 and Java are installed; `jadx`, `aapt`, `aapt2`, and `dexdump` are not installed.
- **New project directory created:** `E:\GameAndVoice\SocialGamingPlatform\documentation\planning\` (empty project root with only planning markdown files — no source code, Gradle files, `package.json`, schemas, or configs).
