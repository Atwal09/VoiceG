# Open Questions for Client

Before starting development, the following unclear requirements, scope gaps, and business rules require explicit client confirmation.

---

## 1. Critical Scope Decisions (High Impact on Architecture & Timeline)

1. **Missing PDF Section 1:** The provided 9-page PDF begins at `2. Detailed Features & Functionalities`. Please share Section 1 (Executive Summary, target markets, launch timeline, expected user scale, and platform list).
2. **V1 Games Policy (6 Games Confirmed in Scope):** Tic-Tac-Toe, Quiz Battle, Word Guess, Rock Paper Scissors, Chess, and Ludo are now **confirmed for V1**. Remaining game details to confirm:
   - Are games **free/casual** only at launch, or should any support **optional coin entry fees / prize pools**?
   - Default **Quiz Battle** round count & initial EN/AR question bank source?
   - **Word Guess** style preference (Wordle-like vs Hangman-like) & EN/AR word bank source?
   - Default **Chess** time control (e.g., 5-min blitz clock vs 30–60s per move) and optional ELO rating?
   - **Ludo** variant details (3-consecutive-6s forfeit rule on/off; 4-player match ends at 1st winner or ranks 1st–3rd)?
3. **iOS App Timeline:** The PDF mentions "Apple App Store and Google Play" IAP, yet this workspace only covers Android. Should iOS (SwiftUI/KMP/Flutter) be planned for V1 or Phase 2? *(Note: if iOS is required alongside Android from day one, we should re-evaluate Kotlin/Compose vs KMP/Flutter before starting.)*
4. **1:1 Voice & Video Calls:** Neither section `2.A` nor `2.B` explicitly lists private 1:1 audio/video calls (unlike SUGO). Are 1:1 calls required?

---

## 2. Voice Room & Media Rules

5. **Exact Seat Limits & Video Seats:** PDF specifies "minimum 20 microphone positions per room." What is the exact max (20, 24, 30)? How many speakers can be unmuted simultaneously? Are **video seats** needed, or audio-only?
6. **Who Can Create Rooms:** Any registered user, or only verified users/hosts/level-threshold users? Max rooms per user?
7. **Room Chat Retention & Background Audio:** Should live room text chat be ephemeral (last 50 messages) or archived for moderation? Must users stay connected to voice while using other apps (background audio)?
8. **Gift Animation Format:** Who will produce the 2D/3D gift animations? Standardizing on **PAG** (recommended, used by SUGO) or **Lottie** requires designer workflow alignment early.

---

## 3. Financial, Payment & Monetization Rules

9. **Dual Currency Model:** Do users spend **Coins** and hosts earn a separate withdrawable currency (**Diamonds / Beans**), or one unified balance?
10. **IAP vs External/Local Gateways:** Google Play / Apple IAP charge 15–30% commission on virtual coins. Do you also want **web recharge / local MENA gateways** (e.g., Stripe, Tap, Moyasar, PayTabs, Mada) or **offline coin sellers**?
11. **Exact Revenue Split Formula:** What % of a gift's value goes to Platform, Host, Agent, and Agency? Are percentages flat or tiered by monthly targets?
12. **Withdrawal Rules & KYC:** Which payout methods (bank transfer, PayPal, Wise, USDT, local wallets)? Minimum withdrawal amount? Is ID/liveness **KYC** required before a host can withdraw?
13. **VIP Model:** Are VIP memberships **auto-renewing store subscriptions** or **one-time purchases using Coins**? How many tiers and durations?

---

## 4. Agency, Agent & Host Ecosystem

14. **Where Should Dashboards Live?** Should Agency Owners and Agents use the **web portal** (recommended, inside our Next.js app), **inside the Android app**, or both?
15. **Host Activity Rules:** What counts as a "valid host day / valid hour" for targets and commissions (e.g., minimum continuous minutes on mic as speaker)?
16. **Hierarchy Rules:** Can a host belong to only one agency/agent at a time? How are host transfers handled?

---

## 5. Auth, Localization, Security & Operations

17. **Social Login & OTP Countries:** Which social logins are mandatory (Google, Apple, Facebook)? Which countries must SMS OTP cover (impacts SMS provider choice & cost)?
18. **Age Limit & Compliance:** Minimum user age (13+/18+)? Any regional compliance requirements (GDPR, Saudi PDPL, content moderation laws)?
19. **Admin Roles:** Confirm exact staff roles needed (`Super Admin`, `Finance`, `Moderator`, `Support`, `Agency Manager`, etc.).
20. **Launch Languages & Branding:** Arabic & English at launch — any other languages (Urdu, Hindi, Turkish, French)? Brand name, domain (for deep links/emails), and target launch date?
21. **Expected Concurrent Users (Year 1):** Rough estimate of launch MAU and peak simultaneous users in voice rooms (needed to size VPS, Redis, PG, and negotiate ZEGO/Agora pricing).
