import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';

export interface UserEntity {
  id: string;
  publicId: number;
  nickname: string;
  email?: string;
  phone?: string;
  countryCode: string;
  locale: 'en' | 'ar';
  level: number;
  xp: number;
  vipTier: number;
  coinBalance: number;
  earningBalance: number;
  isBanned: boolean;
  createdAt: string;
}

export interface RoomSeat {
  seatIndex: number;
  occupantUserId: string | null;
  occupantNickname: string | null;
  isLocked: boolean;
  isMutedByHost: boolean;
  isSelfMuted: boolean;
}

export interface VoiceRoomEntity {
  id: string;
  ownerId: string;
  ownerNickname: string;
  name: string;
  description: string;
  category: string;
  isPrivate: boolean;
  announcement: string;
  maxSeats: number;
  seats: RoomSeat[];
  micRequestQueue: { userId: string; nickname: string; requestedAt: string }[];
  memberIds: Set<string>;
  moderatorIds: Set<string>;
  bannedUserIds: Set<string>;
  messages: { id: string; userId: string; nickname: string; text: string; at: string }[];
  stateVersion: number;
  createdAt: string;
}

export interface GiftItem {
  id: string;
  nameEn: string;
  nameAr: string;
  category: 'standard' | 'premium' | 'exclusive' | 'vip';
  priceCoins: number;
  animationType: 'pag' | 'lottie' | 'static';
  isActive: boolean;
}

export interface LedgerEntry {
  id: string;
  userId: string;
  bucket: 'coins' | 'earnings';
  delta: number;
  balanceAfter: number;
  entryType: 'dev_grant' | 'gift_send' | 'gift_receive' | 'vip_purchase' | 'admin_adjust';
  referenceId: string;
  idempotencyKey: string;
  createdAt: string;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: 'user' | 'room' | 'message';
  targetId: string;
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
}

@Injectable()
export class PlatformStoreService {
  readonly users = new Map<string, UserEntity>();
  readonly rooms = new Map<string, VoiceRoomEntity>();
  readonly ledger: LedgerEntry[] = [];
  readonly idempotencyKeys = new Set<string>();
  readonly reports: ModerationReport[] = [];
  readonly claimedRewards = new Map<string, { streakDay: number; lastClaimDate: string }>();
  readonly vipExpiryByUser = new Map<string, string>();
  readonly auditLogs: { id: string; actor: string; action: string; target: string; at: string }[] = [];
  readonly agencies = [
    { id: 'ag1', name: 'Gulf Star Agency', code: 'GULF01', status: 'approved', commissionBps: 1500, hostsCount: 12 },
    { id: 'ag2', name: 'Desert Voice Network', code: 'DVN02', status: 'pending', commissionBps: 1200, hostsCount: 4 },
  ];
  readonly vipLevels = [
    { tier: 1, nameEn: 'Bronze VIP', nameAr: 'VIP برونزي', durationDays: 30, priceCoins: 500 },
    { tier: 2, nameEn: 'Silver VIP', nameAr: 'VIP فضي', durationDays: 30, priceCoins: 1500 },
    { tier: 3, nameEn: 'Gold VIP', nameAr: 'VIP ذهبي', durationDays: 30, priceCoins: 4000 },
  ];
  readonly gifts: GiftItem[] = [
    { id: 'g-rose', nameEn: 'Rose', nameAr: 'وردة', category: 'standard', priceCoins: 10, animationType: 'lottie', isActive: true },
    { id: 'g-coffee', nameEn: 'Arabic Coffee', nameAr: 'قهوة عربية', category: 'standard', priceCoins: 50, animationType: 'lottie', isActive: true },
    { id: 'g-falcon', nameEn: 'Golden Falcon', nameAr: 'صقر ذهبي', category: 'premium', priceCoins: 500, animationType: 'pag', isActive: true },
    { id: 'g-castle', nameEn: 'Royal Castle', nameAr: 'قصر ملكي', category: 'exclusive', priceCoins: 2500, animationType: 'pag', isActive: true },
  ];

  private nextPublicId = 100001;

  constructor() {
    // Seed demo accounts & one 20-seat live voice room for immediate testing
    const host = this.createUser({ nickname: 'Tariq (Host)', email: 'host@demo.local', locale: 'en' });
    const player = this.createUser({ nickname: 'Layla', email: 'layla@demo.local', locale: 'ar' });
    this.grantCoins(host.id, 10000, 'seed-host-coins', 'dev_grant');
    this.grantCoins(player.id, 10000, 'seed-player-coins', 'dev_grant');
    this.createRoom({
      ownerId: host.id,
      name: 'Lounge & Games — 20 Seats',
      description: 'Live voice chat with Chess, Ludo, Quiz & more!',
      category: 'Games',
      isPrivate: false,
      maxSeats: 20,
    });
  }

  createUser(input: { nickname: string; email?: string; phone?: string; countryCode?: string; locale?: 'en' | 'ar' }): UserEntity {
    const id = randomUUID();
    const user: UserEntity = {
      id,
      publicId: this.nextPublicId++,
      nickname: input.nickname.trim(),
      email: input.email,
      phone: input.phone,
      countryCode: input.countryCode ?? 'AE',
      locale: input.locale ?? 'en',
      level: 1,
      xp: 0,
      vipTier: 0,
      coinBalance: 500, // Starter test coins (payments disabled until final phase)
      earningBalance: 0,
      isBanned: false,
      createdAt: new Date().toISOString(),
    };
    this.users.set(id, user);
    return user;
  }

  getUser(userId: string): UserEntity {
    const user = this.users.get(userId);
    if (!user) throw new NotFoundException(`User not found: ${userId}`);
    return user;
  }

  grantCoins(userId: string, amount: number, idempotencyKey: string, entryType: LedgerEntry['entryType'] = 'admin_adjust') {
    if (this.idempotencyKeys.has(idempotencyKey)) {
      return { replayed: true, user: this.getUser(userId) };
    }
    if (amount <= 0) throw new BadRequestException('Amount must be positive');
    const user = this.getUser(userId);
    user.coinBalance += amount;
    this.idempotencyKeys.add(idempotencyKey);
    this.ledger.push({
      id: randomUUID(),
      userId,
      bucket: 'coins',
      delta: amount,
      balanceAfter: user.coinBalance,
      entryType,
      referenceId: idempotencyKey,
      idempotencyKey,
      createdAt: new Date().toISOString(),
    });
    this.logAudit('system/admin', `coins:${entryType}`, `${userId} +${amount}`);
    return { replayed: false, user };
  }

  sendGift(senderId: string, receiverId: string, giftId: string, quantity: number, idempotencyKey: string) {
    if (this.idempotencyKeys.has(idempotencyKey)) {
      return { replayed: true, sender: this.getUser(senderId), receiver: this.getUser(receiverId) };
    }
    const gift = this.gifts.find((g) => g.id === giftId && g.isActive);
    if (!gift) throw new NotFoundException('Gift not found or inactive');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new BadRequestException('Quantity must be 1..99');
    }
    const sender = this.getUser(senderId);
    const receiver = this.getUser(receiverId);
    const totalCost = gift.priceCoins * quantity;
    if (sender.coinBalance < totalCost) {
      throw new BadRequestException('Insufficient test coins');
    }

    const txId = randomUUID();
    sender.coinBalance -= totalCost;
    sender.xp += Math.floor(totalCost / 2);
    sender.level = 1 + Math.floor(sender.xp / 500);

    // 70% host share example (configurable in production via commission_policies)
    const hostShare = Math.floor(totalCost * 0.7);
    receiver.earningBalance += hostShare;

    this.idempotencyKeys.add(idempotencyKey);
    this.ledger.push(
      {
        id: randomUUID(),
        userId: senderId,
        bucket: 'coins',
        delta: -totalCost,
        balanceAfter: sender.coinBalance,
        entryType: 'gift_send',
        referenceId: txId,
        idempotencyKey: `${idempotencyKey}:send`,
        createdAt: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        userId: receiverId,
        bucket: 'earnings',
        delta: hostShare,
        balanceAfter: receiver.earningBalance,
        entryType: 'gift_receive',
        referenceId: txId,
        idempotencyKey: `${idempotencyKey}:recv`,
        createdAt: new Date().toISOString(),
      },
    );

    return { replayed: false, txId, gift, quantity, totalCost, hostShare, sender, receiver };
  }

  createRoom(input: {
    ownerId: string;
    name: string;
    description?: string;
    category?: string;
    isPrivate?: boolean;
    maxSeats?: number;
  }): VoiceRoomEntity {
    const owner = this.getUser(input.ownerId);
    const maxSeats = Math.max(20, Math.min(30, input.maxSeats ?? 20));
    const seats: RoomSeat[] = Array.from({ length: maxSeats }, (_, seatIndex) => ({
      seatIndex,
      occupantUserId: seatIndex === 0 ? owner.id : null,
      occupantNickname: seatIndex === 0 ? owner.nickname : null,
      isLocked: false,
      isMutedByHost: false,
      isSelfMuted: false,
    }));
    const room: VoiceRoomEntity = {
      id: randomUUID(),
      ownerId: owner.id,
      ownerNickname: owner.nickname,
      name: input.name,
      description: input.description ?? '',
      category: input.category ?? 'Chat',
      isPrivate: Boolean(input.isPrivate),
      announcement: 'Welcome! Be respectful and enjoy the games.',
      maxSeats,
      seats,
      micRequestQueue: [],
      memberIds: new Set([owner.id]),
      moderatorIds: new Set([owner.id]),
      bannedUserIds: new Set(),
      messages: [],
      stateVersion: 1,
      createdAt: new Date().toISOString(),
    };
    this.rooms.set(room.id, room);
    return room;
  }

  getRoom(roomId: string): VoiceRoomEntity {
    const room = this.rooms.get(roomId);
    if (!room) throw new NotFoundException(`Room not found: ${roomId}`);
    return room;
  }

  requestMic(roomId: string, userId: string) {
    const room = this.getRoom(roomId);
    if (room.bannedUserIds.has(userId)) throw new ForbiddenException('Banned from room');
    const user = this.getUser(userId);
    if (!room.micRequestQueue.some((r) => r.userId === userId)) {
      room.micRequestQueue.push({ userId, nickname: user.nickname, requestedAt: new Date().toISOString() });
      room.stateVersion += 1;
    }
    return this.serializeRoom(room);
  }

  assignSeat(roomId: string, seatIndex: number, userId: string) {
    const room = this.getRoom(roomId);
    const seat = room.seats[seatIndex];
    if (!seat) throw new BadRequestException('Invalid seat index');
    if (seat.isLocked) throw new ForbiddenException('Seat is locked');
    if (seat.occupantUserId && seat.occupantUserId !== userId) {
      throw new BadRequestException('Seat already occupied');
    }
    // Remove from any previous seat
    for (const s of room.seats) {
      if (s.occupantUserId === userId) {
        s.occupantUserId = null;
        s.occupantNickname = null;
      }
    }
    const user = this.getUser(userId);
    seat.occupantUserId = user.id;
    seat.occupantNickname = user.nickname;
    seat.isMutedByHost = false;
    room.micRequestQueue = room.micRequestQueue.filter((r) => r.userId !== userId);
    room.memberIds.add(user.id);
    room.stateVersion += 1;
    return this.serializeRoom(room);
  }

  rejectMicRequest(roomId: string, userId: string) {
    const room = this.getRoom(roomId);
    room.micRequestQueue = room.micRequestQueue.filter((r) => r.userId !== userId);
    room.stateVersion += 1;
    return this.serializeRoom(room);
  }

  setSeatLock(roomId: string, seatIndex: number, locked: boolean) {
    const room = this.getRoom(roomId);
    const seat = room.seats[seatIndex];
    if (!seat) throw new BadRequestException('Invalid seat index');
    seat.isLocked = locked;
    room.stateVersion += 1;
    return this.serializeRoom(room);
  }

  setSeatMuteByHost(roomId: string, seatIndex: number, muted: boolean) {
    const room = this.getRoom(roomId);
    const seat = room.seats[seatIndex];
    if (!seat) throw new BadRequestException('Invalid seat index');
    seat.isMutedByHost = muted;
    room.stateVersion += 1;
    return this.serializeRoom(room);
  }

  kickFromSeat(roomId: string, seatIndex: number) {
    const room = this.getRoom(roomId);
    const seat = room.seats[seatIndex];
    if (!seat) throw new BadRequestException('Invalid seat index');
    seat.occupantUserId = null;
    seat.occupantNickname = null;
    seat.isMutedByHost = false;
    room.stateVersion += 1;
    return this.serializeRoom(room);
  }

  banFromRoom(roomId: string, userId: string) {
    const room = this.getRoom(roomId);
    room.bannedUserIds.add(userId);
    room.memberIds.delete(userId);
    room.micRequestQueue = room.micRequestQueue.filter((r) => r.userId !== userId);
    for (const seat of room.seats) {
      if (seat.occupantUserId === userId) {
        seat.occupantUserId = null;
        seat.occupantNickname = null;
      }
    }
    room.stateVersion += 1;
    this.logAudit(room.ownerId, 'room:ban_user', `${roomId}:${userId}`);
    return this.serializeRoom(room);
  }

  updateAnnouncement(roomId: string, announcement: string) {
    const room = this.getRoom(roomId);
    room.announcement = announcement.trim().slice(0, 200);
    room.stateVersion += 1;
    return this.serializeRoom(room);
  }

  purchaseVip(userId: string, tier: number, idempotencyKey: string) {
    if (this.idempotencyKeys.has(idempotencyKey)) {
      return {
        replayed: true,
        user: this.getUser(userId),
        expiresAt: this.vipExpiryByUser.get(userId) ?? null,
      };
    }
    const level = this.vipLevels.find((v) => v.tier === tier);
    if (!level) throw new NotFoundException(`VIP tier not found: ${tier}`);
    const user = this.getUser(userId);
    if (user.coinBalance < level.priceCoins) {
      throw new BadRequestException('Insufficient test coins for VIP purchase');
    }
    user.coinBalance -= level.priceCoins;
    user.vipTier = Math.max(user.vipTier, tier);
    const expiresAt = new Date(Date.now() + level.durationDays * 86_400_000).toISOString();
    this.vipExpiryByUser.set(userId, expiresAt);
    this.idempotencyKeys.add(idempotencyKey);
    this.ledger.push({
      id: randomUUID(),
      userId,
      bucket: 'coins',
      delta: -level.priceCoins,
      balanceAfter: user.coinBalance,
      entryType: 'vip_purchase',
      referenceId: `vip-${tier}`,
      idempotencyKey,
      createdAt: new Date().toISOString(),
    });
    this.logAudit(userId, 'vip:purchase', `tier=${tier}`);
    return { replayed: false, user, tier: level, expiresAt };
  }

  claimDailyReward(userId: string) {
    const user = this.getUser(userId);
    const today = new Date().toISOString().slice(0, 10);
    const state = this.claimedRewards.get(userId) ?? { streakDay: 0, lastClaimDate: '' };
    if (state.lastClaimDate === today) {
      throw new BadRequestException('Daily reward already claimed today');
    }
    const rewards = [10, 15, 20, 25, 30, 50, 100];
    const nextDay = (state.streakDay % 7) + 1;
    const bonusCoins = rewards[nextDay - 1];
    this.claimedRewards.set(userId, { streakDay: nextDay, lastClaimDate: today });
    this.grantCoins(userId, bonusCoins, `daily-${userId}-${today}`, 'dev_grant');
    return { streakDay: nextDay, bonusCoins, coinBalance: user.coinBalance };
  }

  getLeaderboard(type: 'senders' | 'receivers' | 'popularity') {
    const users = [...this.storeSnapshotUsers()];
    if (type === 'receivers') {
      return users
        .sort((a, b) => b.earningBalance - a.earningBalance)
        .slice(0, 50)
        .map((u, idx) => ({ rank: idx + 1, userId: u.id, nickname: u.nickname, value: u.earningBalance, vipTier: u.vipTier }));
    }
    if (type === 'popularity') {
      return users
        .sort((a, b) => b.xp - a.xp)
        .slice(0, 50)
        .map((u, idx) => ({ rank: idx + 1, userId: u.id, nickname: u.nickname, value: u.xp, vipTier: u.vipTier }));
    }
    return users
      .sort((a, b) => b.coinBalance - a.coinBalance)
      .slice(0, 50)
      .map((u, idx) => ({ rank: idx + 1, userId: u.id, nickname: u.nickname, value: u.coinBalance, vipTier: u.vipTier }));
  }

  private storeSnapshotUsers() {
    return this.users.values();
  }

  addOrUpdateGift(input: GiftItem) {
    const existing = this.gifts.findIndex((g) => g.id === input.id);
    if (existing >= 0) this.gifts[existing] = input;
    else this.gifts.push(input);
    this.logAudit('admin', 'gift:upsert', input.id);
    return input;
  }

  serializeRoom(room: VoiceRoomEntity) {
    return {
      id: room.id,
      ownerId: room.ownerId,
      ownerNickname: room.ownerNickname,
      name: room.name,
      description: room.description,
      category: room.category,
      isPrivate: room.isPrivate,
      announcement: room.announcement,
      maxSeats: room.maxSeats,
      membersCount: room.memberIds.size,
      seats: room.seats,
      micRequestQueue: room.micRequestQueue,
      messages: room.messages.slice(-50),
      stateVersion: room.stateVersion,
      createdAt: room.createdAt,
    };
  }

  logAudit(actor: string, action: string, target: string) {
    this.auditLogs.unshift({
      id: randomUUID(),
      actor,
      action,
      target,
      at: new Date().toISOString(),
    });
  }
}
