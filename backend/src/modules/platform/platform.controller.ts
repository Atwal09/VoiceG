import { randomUUID } from 'node:crypto';
import { Body, Controller, Get, Headers, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { PlatformStoreService } from './platform.store';
import { GameSessionService } from '../games/engine/game-session.service';
import { GameRegistryService } from '../games/engine/game-registry.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { PaymentProvider } from '../../infra/providers';

@Controller()
export class PlatformController {
  constructor(
    private readonly store: PlatformStoreService,
    private readonly games: GameSessionService,
    private readonly registry: GameRegistryService,
    private readonly payments: PaymentProvider,
  ) {}

  // --- Auth (dev/demo mode — swap to SMS/OAuth + JWT in production) ---
  @Post('auth/dev-login')
  devLogin(@Body() body: { nickname: string; email?: string; locale?: 'en' | 'ar' }) {
    const user = this.store.createUser({
      nickname: body.nickname || 'Guest',
      email: body.email,
      locale: body.locale,
    });
    return { token: `dev-token-${user.id}`, user };
  }

  // --- Users & Wallet (NO real payment gateway — test coins only) ---
  @Get('users')
  listUsers(@Query('q') q?: string) {
    const all = [...this.store.users.values()];
    if (!q) return { users: all };
    const needle = q.toLowerCase();
    return {
      users: all.filter(
        (u) =>
          u.nickname.toLowerCase().includes(needle) ||
          String(u.publicId).includes(needle),
      ),
    };
  }

  @Get('users/:id')
  getUser(@Param('id') id: string) {
    return this.store.getUser(id);
  }

  @Post('admin/users/:id/grant-coins')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'finance')
  grantCoins(
    @Param('id') id: string,
    @Body() body: { amount: number },
    @Headers('idempotency-key') key?: string,
  ) {
    return this.store.grantCoins(id, body.amount, key ?? randomUUID(), 'admin_adjust');
  }

  @Patch('admin/users/:id/ban')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'moderator')
  toggleBan(@Param('id') id: string, @Body() body: { isBanned: boolean }) {
    const user = this.store.getUser(id);
    user.isBanned = body.isBanned;
    this.store.logAudit('admin', body.isBanned ? 'user:ban' : 'user:unban', id);
    return user;
  }

  // --- Voice Rooms (20+ mic seats) ---
  @Get('rooms')
  listRooms() {
    return {
      rooms: [...this.store.rooms.values()].map((r) => this.store.serializeRoom(r)),
    };
  }

  @Post('rooms')
  createRoom(
    @Body() body: { ownerId: string; name: string; description?: string; category?: string; isPrivate?: boolean; maxSeats?: number },
  ) {
    return this.store.serializeRoom(this.store.createRoom(body));
  }

  @Get('rooms/:id')
  getRoom(@Param('id') id: string) {
    return this.store.serializeRoom(this.store.getRoom(id));
  }

  @Post('rooms/:id/mic-request')
  requestMic(@Param('id') id: string, @Body() body: { userId: string }) {
    return this.store.requestMic(id, body.userId);
  }

  @Post('rooms/:id/seats/:seatIndex/assign')
  assignSeat(
    @Param('id') id: string,
    @Param('seatIndex') seatIndex: string,
    @Body() body: { userId: string },
  ) {
    return this.store.assignSeat(id, Number(seatIndex), body.userId);
  }

  @Post('rooms/:id/mic-request/reject')
  rejectMic(@Param('id') id: string, @Body() body: { userId: string }) {
    return this.store.rejectMicRequest(id, body.userId);
  }

  @Patch('rooms/:id/seats/:seatIndex/lock')
  lockSeat(
    @Param('id') id: string,
    @Param('seatIndex') seatIndex: string,
    @Body() body: { locked: boolean },
  ) {
    return this.store.setSeatLock(id, Number(seatIndex), body.locked);
  }

  @Patch('rooms/:id/seats/:seatIndex/mute')
  muteSeat(
    @Param('id') id: string,
    @Param('seatIndex') seatIndex: string,
    @Body() body: { muted: boolean },
  ) {
    return this.store.setSeatMuteByHost(id, Number(seatIndex), body.muted);
  }

  @Post('rooms/:id/seats/:seatIndex/kick')
  kickSeat(@Param('id') id: string, @Param('seatIndex') seatIndex: string) {
    return this.store.kickFromSeat(id, Number(seatIndex));
  }

  @Post('rooms/:id/ban')
  banFromRoom(@Param('id') id: string, @Body() body: { userId: string }) {
    return this.store.banFromRoom(id, body.userId);
  }

  @Patch('rooms/:id/announcement')
  updateAnnouncement(@Param('id') id: string, @Body() body: { announcement: string }) {
    return this.store.updateAnnouncement(id, body.announcement);
  }

  @Post('vip/purchase')
  purchaseVip(
    @Body() body: { userId: string; tier: number },
    @Headers('idempotency-key') key?: string,
  ) {
    return this.store.purchaseVip(body.userId, body.tier, key ?? randomUUID());
  }

  @Post('rewards/claim')
  claimDailyReward(@Body() body: { userId: string }) {
    return this.store.claimDailyReward(body.userId);
  }

  @Get('leaderboards/:type')
  getLeaderboard(@Param('type') type: 'senders' | 'receivers' | 'popularity') {
    return { type, entries: this.store.getLeaderboard(type) };
  }

  @Post('admin/gifts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  upsertGift(
    @Body()
    body: {
      id: string;
      nameEn: string;
      nameAr: string;
      category: 'standard' | 'premium' | 'exclusive' | 'vip';
      priceCoins: number;
      animationType: 'pag' | 'lottie' | 'static';
      isActive: boolean;
    },
  ) {
    return this.store.addOrUpdateGift(body);
  }

  // --- Gifts & Ledger ---
  @Get('gifts')
  listGifts() {
    return { gifts: this.store.gifts };
  }

  @Post('gifts/send')
  sendGift(
    @Body() body: { senderId: string; receiverId: string; giftId: string; quantity: number },
    @Headers('idempotency-key') key?: string,
  ) {
    return this.store.sendGift(
      body.senderId,
      body.receiverId,
      body.giftId,
      body.quantity ?? 1,
      key ?? randomUUID(),
    );
  }

  @Get('wallet/:userId/ledger')
  getLedger(@Param('userId') userId: string) {
    return { entries: this.store.ledger.filter((e) => e.userId === userId) };
  }

  // --- Payments (Prepared adapter — returns PAYMENTS_DISABLED_UNTIL_LAUNCH until launch phase) ---
  @Post('payments/verify')
  verifyPayment(
    @Body()
    body: {
      provider: 'google_play' | 'apple_iap' | 'web_gateway';
      receiptToken: string;
      productId: string;
    },
  ) {
    return this.payments.verifyPurchase(body);
  }

  // --- VIP & Agencies ---
  @Get('vip/levels')
  listVipLevels() {
    return { levels: this.store.vipLevels };
  }

  @Get('agencies')
  listAgencies() {
    return { agencies: this.store.agencies };
  }

  // --- Moderation & Reports ---
  @Post('reports')
  createReport(@Body() body: { reporterId: string; targetType: 'user' | 'room' | 'message'; targetId: string; reason: string }) {
    const report = {
      id: randomUUID(),
      ...body,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    this.store.reports.unshift(report);
    return report;
  }

  @Get('admin/reports')
  listReports() {
    return { reports: this.store.reports };
  }

  // --- Admin Analytics Overview ---
  @Get('admin/analytics/overview')
  overview() {
    const users = [...this.store.users.values()];
    const rooms = [...this.store.rooms.values()];
    const gameSessions = this.games.listAllSessions();
    return {
      totalUsers: users.length,
      activeRooms: rooms.length,
      totalSeatsAvailable: rooms.reduce((acc, r) => acc + r.maxSeats, 0),
      activeGames: gameSessions.filter((s) => s.status === 'active' || s.status === 'lobby').length,
      completedGames: gameSessions.filter((s) => s.status === 'finished').length,
      registeredGameTypes: this.registry.listCatalog().length,
      totalAgencies: this.store.agencies.length,
      totalGifts: this.store.gifts.length,
      pendingReports: this.store.reports.filter((r) => r.status === 'pending').length,
      paymentsEnabled: process.env.PAYMENTS_ENABLED === 'true',
      auditLogs: this.store.auditLogs.slice(0, 20),
    };
  }
}
