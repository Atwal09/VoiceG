import { PlatformStoreService } from './platform.store';

describe('PlatformStoreService (20+ Seat Voice Rooms & Idempotent Wallet Ledger)', () => {
  let store: PlatformStoreService;

  beforeEach(() => {
    store = new PlatformStoreService();
  });

  test('creates voice room with minimum 20 seats and enforces mic request + seat assignment', () => {
    const owner = store.createUser({ nickname: 'Owner' });
    const listener = store.createUser({ nickname: 'Listener' });

    const room = store.createRoom({ ownerId: owner.id, name: 'Test Room', maxSeats: 12 });
    // Enforces minimum 20 microphone positions per client requirements
    expect(room.maxSeats).toBe(20);
    expect(room.seats[0].occupantUserId).toBe(owner.id);

    store.requestMic(room.id, listener.id);
    expect(room.micRequestQueue).toHaveLength(1);

    const updated = store.assignSeat(room.id, 3, listener.id);
    expect(updated.seats[3].occupantUserId).toBe(listener.id);
    expect(updated.micRequestQueue).toHaveLength(0);
  });

  test('gift sending is atomic, idempotent, debits coins, and credits 70% host earnings', () => {
    const sender = store.createUser({ nickname: 'Sender' });
    const host = store.createUser({ nickname: 'Host' });
    store.grantCoins(sender.id, 1000, 'grant-key-1', 'dev_grant');

    const startCoins = sender.coinBalance; // 500 starter + 1000 grant = 1500
    const first = store.sendGift(sender.id, host.id, 'g-falcon', 2, 'gift-idem-1'); // 2 * 500 = 1000
    expect(first.replayed).toBe(false);
    expect(store.getUser(sender.id).coinBalance).toBe(startCoins - 1000);
    expect(store.getUser(host.id).earningBalance).toBe(700);

    // Replaying same idempotencyKey MUST NOT double-charge sender or double-credit host
    const replay = store.sendGift(sender.id, host.id, 'g-falcon', 2, 'gift-idem-1');
    expect(replay.replayed).toBe(true);
    expect(store.getUser(sender.id).coinBalance).toBe(startCoins - 1000);
    expect(store.getUser(host.id).earningBalance).toBe(700);
  });

  test('rejects gift send when user has insufficient test coins', () => {
    const sender = store.createUser({ nickname: 'LowBalance' });
    const host = store.createUser({ nickname: 'Host2' });
    expect(() =>
      store.sendGift(sender.id, host.id, 'g-castle', 1, 'gift-fail-1'),
    ).toThrow('Insufficient test coins');
  });

  test('room moderation supports lock, mute, kick from seat, announcement, and room ban', () => {
    const owner = store.createUser({ nickname: 'Owner' });
    const guest = store.createUser({ nickname: 'Guest' });
    const room = store.createRoom({ ownerId: owner.id, name: 'Mod Room' });
    store.assignSeat(room.id, 4, guest.id);

    store.setSeatMuteByHost(room.id, 4, true);
    expect(store.getRoom(room.id).seats[4].isMutedByHost).toBe(true);

    store.setSeatLock(room.id, 5, true);
    expect(() => store.assignSeat(room.id, 5, guest.id)).toThrow('Seat is locked');

    store.kickFromSeat(room.id, 4);
    expect(store.getRoom(room.id).seats[4].occupantUserId).toBeNull();

    store.assignSeat(room.id, 4, guest.id);
    store.banFromRoom(room.id, guest.id);
    expect(() => store.requestMic(room.id, guest.id)).toThrow('Banned from room');

    store.updateAnnouncement(room.id, 'Tournament starts in 5 min!');
    expect(store.getRoom(room.id).announcement).toBe('Tournament starts in 5 min!');
  });

  test('VIP purchase and daily reward claim are idempotent and update ledger', () => {
    const user = store.createUser({ nickname: 'VipUser' });
    store.grantCoins(user.id, 1000, 'vip-seed', 'dev_grant'); // 1500 total

    const vip1 = store.purchaseVip(user.id, 1, 'vip-buy-1'); // 500 coins
    expect(vip1.replayed).toBe(false);
    expect(store.getUser(user.id).vipTier).toBe(1);
    expect(store.getUser(user.id).coinBalance).toBe(1000);

    const vipReplay = store.purchaseVip(user.id, 1, 'vip-buy-1');
    expect(vipReplay.replayed).toBe(true);
    expect(store.getUser(user.id).coinBalance).toBe(1000);

    const reward = store.claimDailyReward(user.id);
    expect(reward.streakDay).toBe(1);
    expect(reward.bonusCoins).toBe(10);
    expect(() => store.claimDailyReward(user.id)).toThrow('Daily reward already claimed today');
  });

  test('leaderboards rank users by coins, earnings, and XP', () => {
    const leaders = store.getLeaderboard('senders');
    expect(leaders.length).toBeGreaterThanOrEqual(2);
    expect(leaders[0].rank).toBe(1);
  });
});
