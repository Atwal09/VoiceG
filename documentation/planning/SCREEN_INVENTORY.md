# Screen Inventory (Android + Web Admin & Agency Portal)

All Android screens use **Kotlin + Jetpack Compose + Material 3** with **native Arabic (RTL) and English (LTR)** layout support. All 6 multiplayer games render **inside the active Voice Room shell** without interrupting voice audio.

---

## 1. Android Application Screens

### A. Onboarding & Authentication (`feature-auth`)
1. Splash / Session Bootstrap Screen
2. Language Selection Screen (Arabic RTL / English LTR)
3. Welcome / Login Method Hub (Phone OTP, Email, Social Login)
4. Phone Number Input + Country Code Picker
5. OTP Verification Screen (countdown + resend)
6. Email Register & Login Screens
7. Forgot Password & Reset Screen
8. Initial Profile Setup (nickname, age, gender, country, avatar)

### B. Main Shell & Discovery (`app`, `feature-social`)
9. Home / Voice Room Discovery Feed (categories, tags, active listeners, live game indicator badge)
10. Search Screen (rooms by name/category + users by ID/nickname)
11. Online Users & Suggested Users Tab
12. Leaderboards Screen (Gift Senders, Gift Receivers, Hosts, Agencies, Game Champions — weekly/monthly)

### C. Profiles & Social (`feature-profile`, `feature-social`, `feature-chat`)
13. My Profile Screen (avatar, cover, unique ID, VIP badge, level/XP bar, wallet summary, edit)
14. Edit Profile Screen
15. Other User Profile Screen (follow, friend req, DM, send gift, invite to room, block/report)
16. Followers / Following / Friends List Screens
17. Friend Requests Inbox
18. Gift Wall, Achievements & Game Stats Screen
19. Conversation List (DM Inbox)
20. 1:1 Chat Screen (text, read state, report/block)
21. Notification Center (deep-linked)
22. Settings Screen (language toggle, game SFX mute, notifications, blocked users, privacy, logout)

### D. Live Voice Room Shell (`feature-voiceroom`, `feature-gifts`)
23. Create Voice Room Screen (public/private, password, category, cover, background)
24. **Live Voice Room Screen** (host header, popularity badge, **20+ responsive mic seat grid** with speaking rings & lock/mute icons, live text chat overlay, announcement banner, bottom action bar: mic toggle, speaker toggle, raise-hand/request, gifts, **Games button**, chat input)
25. Mic Request Queue Sheet (Owner/Mod approve/reject)
26. Seat / User Action Sheet (profile card, send gift, mute/unmute, kick from seat, make mod, kick/ban from room, report)
27. Room Settings & Background Picker Screen
28. Room Invite Friends Sheet + Share Sheet
29. Gift Picker Bottom Sheet (categories, quantity/combo, receiver selector) + Full-Screen PAG/Lottie Overlay
30. Active Game Minimized Floating Pill (inside Voice Room — shows active game, turn indicator, quick reopen)

### E. In-Room Multiplayer Games (`feature-games` — Compose Overlay Inside Room)
31. **Game Launcher Sheet** (grid of the 6 games: Tic-Tac-Toe, Quiz Battle, Word Guess, RPS, Chess, Ludo; player counts & quick rules)
32. **Shared Game Lobby Overlay** (player seats, ready toggle, Invite-from-Room modal, spectator count, Start button, Leave Game)
33. **Tic-Tac-Toe Board Overlay** (3×3 grid, turn timer, score, resign)
34. **Quiz Battle Overlay** (round counter, question card, 4 answer options, timer bar, live scoreboard)
35. **Word Guess Overlay** (masked word tiles, attempts meter, RTL-safe keyboard/input, score strip)
36. **Rock Paper Scissors Overlay** (R/P/S buttons, hidden commit indicator, reveal view, best-of-N pips)
37. **Chess Board Overlay** (lightweight 8×8 Compose `Canvas` board, flipped to player color, legal move dots, last-move highlight, check highlight, captured pieces, optional clocks, promotion picker dialog, resign / draw offer)
38. **Ludo Board Overlay** (simple 2D Compose `Canvas` board, 2–4 player bases, safe squares, flat tokens, server-rolled 2D dice widget, movable token highlight, turn indicator)
39. **Shared Game Result Dialog** (Winner/Draw/Checkmate/Stalemate reason, scores, Rematch, Close to Voice Room)

### F. Wallet, VIP & Host/Agency (`feature-wallet`, `feature-vip`, `feature-agency`)
40. Wallet Screen (coin balance, earnings balance if host, recharge CTA, history tabs)
41. Recharge Coin Packages Screen (bonus badges, Google Play Billing checkout, pending/failed states)
42. Wallet / Gift Transaction History Screen
43. VIP Membership Store & Active Status Screen (tiers, durations, badges, frames, expiry)
44. Host / Agency Summary & Withdrawal Request Screen *(lightweight mobile view if approved; full management lives in web portal)*

---

## 2. Web Super Admin Panel & Agency Portal (`admin-panel/` — Next.js)

### Super Admin Routes (`(super-admin)`)
1. Admin Login & MFA/Session Guard
2. Dashboard & Analytics Overview (DAU/MAU, active rooms, games played, coin sales, gifts, VIP, revenue, commissions — Recharts)
3. Users Management (list, search, detail, edit, verify, suspend/ban, wallet adjustment with audit reason, VIP grant, reported history)
4. Voice Rooms Management (active/all rooms, monitor, edit, close/remove, owner/mod assignment, room bans)
5. **Games Management** (enable/disable each of the 6 games, default turn timers, match history, **Quiz Question Bank CRUD EN/AR**, **Word Bank CRUD EN/AR**)
6. Gifts Management (categories, CRUD, upload PAG/Lottie/SFX, pricing, tiers, activate/deactivate)
7. Coin & Financial Management (packages, promos, all transactions, payment records, refunds/adjustments, commission % config)
8. VIP Management (levels, pricing, privileges, badges/frames, subscription records)
9. Agency, Agent & Host Management (approve/reject agencies, owners, agents, host assignments, targets, performance, earnings)
10. Withdrawals Approval Queue (review, verify, approve/mark paid, reject with reason)
11. Moderation & Reports Queue (user/room/content reports, investigation log, ban/unban)
12. CMS & Settings (banners, announcements, push broadcasts, room categories, **EN/AR translations manager**, app configs, Admin Roles & Permissions RBAC, immutable Audit Logs)

### Role-Scoped Agency Owner & Agent Portal (`(agency-portal)`)
13. Agency Dashboard (total/active/inactive hosts, earnings, commissions, target progress)
14. Agents Roster & Assignments *(Agency Owner only)*
15. Hosts Roster & Activity Reports (valid hours/days, gift earnings, targets)
16. Monthly Performance Reports & CSV Export
17. Commission & Withdrawal History / Request Submission
