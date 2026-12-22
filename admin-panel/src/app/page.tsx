'use client';

import { useEffect, useState } from 'react';
import {
  Users,
  Mic,
  Gamepad2,
  Gift,
  ShieldAlert,
  Building2,
  Globe,
  Coins,
  RefreshCw,
  BookOpen,
  Lock,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

interface Overview {
  totalUsers: number;
  activeRooms: number;
  totalSeatsAvailable: number;
  activeGames: number;
  completedGames: number;
  registeredGameTypes: number;
  totalAgencies: number;
  totalGifts: number;
  pendingReports: number;
  paymentsEnabled: boolean;
  auditLogs: { id: string; actor: string; action: string; target: string; at: string }[];
}

interface GameMeta {
  gameType: string;
  nameEn: string;
  nameAr: string;
  minPlayers: number;
  maxPlayers: number;
  defaultTurnTimeoutSec: number;
  isEnabled: boolean;
}

interface UserRow {
  id: string;
  publicId: number;
  nickname: string;
  locale: string;
  level: number;
  coinBalance: number;
  earningBalance: number;
  isBanned: boolean;
}

interface RoomRow {
  id: string;
  name: string;
  ownerNickname: string;
  category: string;
  maxSeats: number;
  membersCount: number;
}

interface GiftRow {
  id: string;
  nameEn: string;
  nameAr: string;
  category: string;
  priceCoins: number;
  animationType: string;
}

interface AgencyRow {
  id: string;
  name: string;
  code: string;
  status: string;
  commissionBps: number;
}

interface QuizRow {
  id: string;
  questionEn: string;
  questionAr: string;
  optionsEn: string[];
  correctIndex: number;
}

interface WordRow {
  word: string;
  hintEn: string;
  hintAr: string;
}

type Tab = 'overview' | 'users' | 'rooms' | 'games' | 'cms' | 'gifts' | 'agencies' | 'reports';

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const [rtl, setRtl] = useState(false);
  const [token, setToken] = useState<string>('');
  const [email, setEmail] = useState('admin@demo.local');
  const [password, setPassword] = useState('AdminPass123!');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [games, setGames] = useState<GameMeta[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [gifts, setGifts] = useState<GiftRow[]>([]);
  const [agencies, setAgencies] = useState<AgencyRow[]>([]);
  const [quizBank, setQuizBank] = useState<QuizRow[]>([]);
  const [wordBank, setWordBank] = useState<WordRow[]>([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const loadAll = async () => {
    setError('');
    try {
      const [ovRes, gmRes, usRes, rmRes, gfRes, agRes, qRes, wRes] = await Promise.all([
        fetch(`${API_BASE}/admin/analytics/overview`),
        fetch(`${API_BASE}/games`),
        fetch(`${API_BASE}/users`),
        fetch(`${API_BASE}/rooms`),
        fetch(`${API_BASE}/gifts`),
        fetch(`${API_BASE}/agency-hub/agencies`),
        fetch(`${API_BASE}/cms/games/quiz-bank`),
        fetch(`${API_BASE}/cms/games/word-bank`),
      ]);
      if (!ovRes.ok) throw new Error(`Backend responded ${ovRes.status}`);
      setOverview(await ovRes.json());
      setGames((await gmRes.json()).games ?? []);
      setUsers((await usRes.json()).users ?? []);
      setRooms((await rmRes.json()).rooms ?? []);
      setGifts((await gfRes.json()).gifts ?? []);
      setAgencies((await agRes.json()).agencies ?? []);
      setQuizBank((await qRes.json()).questions ?? []);
      setWordBank((await wRes.json()).words ?? []);
    } catch {
      setError(`Could not reach backend at ${API_BASE}. Ensure the NestJS server is running.`);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleLogin = async () => {
    setError('');
    setStatusMsg('');
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError('Login failed — verify email/password or register an admin user.');
        return;
      }
      const data = await res.json();
      setToken(data.accessToken);
      setStatusMsg(`Signed in as ${data.user.nickname} (${data.user.role}).`);
    } catch {
      setError('Failed to connect to /auth/login.');
    }
  };

  const grantTestCoins = async (userId: string) => {
    const res = await fetch(`${API_BASE}/admin/users/${userId}/grant-coins`, {
      method: 'POST',
      headers: {
        ...authHeaders(),
        'Idempotency-Key': `admin-grant-${userId}-${Date.now()}`,
      },
      body: JSON.stringify({ amount: 1000 }),
    });
    if (res.status === 401 || res.status === 403) {
      setError('Protected action: Sign in with a super_admin or finance JWT token first.');
      return;
    }
    if (res.ok) {
      setStatusMsg(rtl ? 'تم إضافة 1000 عملة تجريبية' : 'Granted 1,000 test coins.');
      loadAll();
    }
  };

  const toggleBan = async (userId: string, nextBan: boolean) => {
    const res = await fetch(`${API_BASE}/admin/users/${userId}/ban`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ isBanned: nextBan }),
    });
    if (res.status === 401 || res.status === 403) {
      setError('Protected action: Sign in with a super_admin or moderator JWT token first.');
      return;
    }
    if (res.ok) {
      setStatusMsg(nextBan ? 'User banned.' : 'User unbanned.');
      loadAll();
    }
  };

  const navItems: { key: Tab; en: string; ar: string; icon: React.ReactNode }[] = [
    { key: 'overview', en: 'Dashboard', ar: 'لوحة التحكم', icon: <Coins size={16} /> },
    { key: 'users', en: 'Users & Coins', ar: 'المستخدمون', icon: <Users size={16} /> },
    { key: 'rooms', en: 'Voice Rooms', ar: 'الغرف الصوتية', icon: <Mic size={16} /> },
    { key: 'games', en: '6 V1 Games', ar: 'الألعاب', icon: <Gamepad2 size={16} /> },
    { key: 'cms', en: 'Quiz & Word Banks', ar: 'بنك الأسئلة والكلمات', icon: <BookOpen size={16} /> },
    { key: 'gifts', en: 'Gifts Catalog', ar: 'الهدايا', icon: <Gift size={16} /> },
    { key: 'agencies', en: 'Agencies & Hosts', ar: 'الوكالات', icon: <Building2 size={16} /> },
    { key: 'reports', en: 'Audit & Safety', ar: 'الأمان والبلاغات', icon: <ShieldAlert size={16} /> },
  ];

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="flex min-h-screen bg-slate-950 text-slate-100">
      <aside className="w-64 shrink-0 border-e border-slate-800 bg-slate-900 p-4">
        <div className="mb-5">
          <h1 className="text-lg font-bold text-indigo-400">
            {rtl ? 'منصة الصوت والألعاب' : 'Voice & Games Admin'}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {rtl ? 'الدفع الحقيقي مؤجل للإطلاق' : 'Payments deferred • Full API wired'}
          </p>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                tab === item.key ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {item.icon}
              <span>{rtl ? item.ar : item.en}</span>
            </button>
          ))}
        </nav>

        <div className="mt-6 space-y-2 border-t border-slate-800 pt-4">
          <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
            <Lock size={12} /> {token ? 'JWT Connected' : 'Admin JWT Login'}
          </div>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded bg-slate-950 px-2 py-1 text-xs border border-slate-700"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded bg-slate-950 px-2 py-1 text-xs border border-slate-700"
          />
          <button
            onClick={handleLogin}
            className="w-full rounded bg-emerald-600 px-2 py-1.5 text-xs font-medium hover:bg-emerald-500"
          >
            {rtl ? 'تسجيل الدخول' : 'Sign In (JWT)'}
          </button>
          <button
            onClick={() => setRtl((v) => !v)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-xs hover:bg-slate-800"
          >
            <Globe size={14} /> {rtl ? 'English (LTR)' : 'العربية (RTL)'}
          </button>
          <button
            onClick={loadAll}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-xs hover:bg-slate-800"
          >
            <RefreshCw size={14} /> {rtl ? 'تحديث' : 'Refresh Live Data'}
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6">
        {error && (
          <div className="mb-4 rounded-lg border border-amber-600/50 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
            {error}
          </div>
        )}
        {statusMsg && (
          <div className="mb-4 rounded-lg border border-emerald-600/50 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
            {statusMsg}
          </div>
        )}

        {tab === 'overview' && (
          <section>
            <h2 className="text-2xl font-bold">{rtl ? 'نظرة عامة' : 'Platform Overview'}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard label={rtl ? 'المستخدمون' : 'Total Users'} value={overview?.totalUsers ?? '—'} />
              <KpiCard label={rtl ? 'الغرف النشطة' : 'Active Rooms'} value={overview?.activeRooms ?? '—'} />
              <KpiCard label={rtl ? 'إجمالي المايكات' : 'Mic Seats Ready'} value={overview?.totalSeatsAvailable ?? '—'} />
              <KpiCard label={rtl ? 'الألعاب' : 'V1 Game Types'} value={overview?.registeredGameTypes ?? 6} />
              <KpiCard label={rtl ? 'الأسئلة' : 'Quiz Questions'} value={quizBank.length} />
              <KpiCard label={rtl ? 'الكلمات' : 'Word Bank'} value={wordBank.length} />
              <KpiCard label={rtl ? 'الوكالات' : 'Agencies'} value={agencies.length} />
              <KpiCard label={rtl ? 'البلاغات' : 'Pending Reports'} value={overview?.pendingReports ?? '—'} />
            </div>
          </section>
        )}

        {tab === 'users' && (
          <section>
            <h2 className="text-2xl font-bold">{rtl ? 'المستخدمون والعملات' : 'Users & Test Coins'}</h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-start text-sm">
                <thead className="bg-slate-900 text-slate-400">
                  <tr>
                    <th className="p-3 text-start">ID</th>
                    <th className="p-3 text-start">{rtl ? 'الاسم' : 'Nickname'}</th>
                    <th className="p-3 text-start">{rtl ? 'المستوى' : 'Level'}</th>
                    <th className="p-3 text-start">{rtl ? 'العملات' : 'Coins'}</th>
                    <th className="p-3 text-start">{rtl ? 'الحالة' : 'Status'}</th>
                    <th className="p-3 text-start">{rtl ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t border-slate-800">
                      <td className="p-3 font-mono text-xs text-slate-400">{u.publicId}</td>
                      <td className="p-3 font-medium">{u.nickname}</td>
                      <td className="p-3">Lv.{u.level}</td>
                      <td className="p-3 text-amber-300">{u.coinBalance.toLocaleString()}</td>
                      <td className="p-3">{u.isBanned ? 'Banned' : 'Active'}</td>
                      <td className="p-3 space-x-2">
                        <button
                          onClick={() => grantTestCoins(u.id)}
                          className="rounded bg-indigo-600 px-2.5 py-1 text-xs hover:bg-indigo-500"
                        >
                          +1,000 Coins
                        </button>
                        <button
                          onClick={() => toggleBan(u.id, !u.isBanned)}
                          className="rounded bg-rose-700 px-2.5 py-1 text-xs hover:bg-rose-600"
                        >
                          {u.isBanned ? 'Unban' : 'Ban'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'rooms' && (
          <section>
            <h2 className="text-2xl font-bold">{rtl ? 'الغرف الصوتية' : 'Voice Rooms (20+ Mic Seats)'}</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {rooms.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">{r.name}</h3>
                    <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs text-indigo-300">
                      {r.maxSeats} seats
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Host: {r.ownerNickname} • {r.category} • Members: {r.membersCount}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'games' && (
          <section>
            <h2 className="text-2xl font-bold">{rtl ? 'الألعاب الست المعتمدة' : 'V1 Authoritative Games'}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {games.map((g) => (
                <div key={g.gameType} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <h3 className="font-semibold">{rtl ? g.nameAr : g.nameEn}</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {g.minPlayers}–{g.maxPlayers} players • {g.defaultTurnTimeoutSec}s timeout
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500">{g.gameType}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'cms' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold">Quiz Battle Question Bank (EN / AR)</h2>
              <div className="mt-3 space-y-2">
                {quizBank.map((q) => (
                  <div key={q.id} className="rounded-lg border border-slate-800 bg-slate-900 p-3 text-sm">
                    <p className="font-medium">{rtl ? q.questionAr : q.questionEn}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Options: {q.optionsEn.join(' | ')} (Answer idx: {q.correctIndex})
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-xl font-bold">Word Guess Bank (EN / AR)</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {wordBank.map((w) => (
                  <div key={w.word} className="rounded-lg border border-slate-800 bg-slate-900 p-3 text-xs">
                    <p className="font-bold text-indigo-300">{w.word}</p>
                    <p className="mt-1 text-slate-400">{rtl ? w.hintAr : w.hintEn}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {tab === 'gifts' && (
          <section>
            <h2 className="text-2xl font-bold">{rtl ? 'كتالوج الهدايا' : 'Gifts Catalog'}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {gifts.map((g) => (
                <div key={g.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                  <p className="font-semibold">{rtl ? g.nameAr : g.nameEn}</p>
                  <p className="mt-1 text-xs text-slate-400 uppercase">{g.category} • {g.animationType}</p>
                  <p className="mt-2 text-sm font-bold text-amber-300">{g.priceCoins} coins</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'agencies' && (
          <section>
            <h2 className="text-2xl font-bold">{rtl ? 'الوكالات والمضيفون' : 'Agencies & Hosts'}</h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-start text-sm">
                <thead className="bg-slate-900 text-slate-400">
                  <tr>
                    <th className="p-3 text-start">Agency</th>
                    <th className="p-3 text-start">Code</th>
                    <th className="p-3 text-start">Status</th>
                    <th className="p-3 text-start">Commission</th>
                  </tr>
                </thead>
                <tbody>
                  {agencies.map((a) => (
                    <tr key={a.id} className="border-t border-slate-800">
                      <td className="p-3 font-medium">{a.name}</td>
                      <td className="p-3 font-mono text-xs">{a.code}</td>
                      <td className="p-3 capitalize">{a.status}</td>
                      <td className="p-3">{(a.commissionBps / 100).toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'reports' && (
          <section>
            <h2 className="text-2xl font-bold">{rtl ? 'سجل التدقيق والبلاغات' : 'Audit Logs & Safety'}</h2>
            <div className="mt-4 space-y-2">
              {(overview?.auditLogs ?? []).map((log) => (
                <div key={log.id} className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-xs">
                  <span className="font-semibold text-indigo-300">{log.action}</span>{' '}
                  <span className="text-slate-400">by {log.actor} → {log.target}</span>
                </div>
              ))}
              {(!overview?.auditLogs || overview.auditLogs.length === 0) && (
                <p className="text-sm text-slate-400">No audit events recorded yet.</p>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
