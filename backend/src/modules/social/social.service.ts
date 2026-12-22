import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';

export interface DirectMessage {
  id: string;
  conversationKey: string;
  senderId: string;
  receiverId: string;
  text: string;
  createdAt: string;
}

@Injectable()
export class SocialService {
  private readonly follows = new Map<string, Set<string>>();
  private readonly blocks = new Map<string, Set<string>>();
  private readonly friendRequests = new Map<
    string,
    { id: string; fromId: string; toId: string; status: 'pending' | 'accepted' | 'rejected'; createdAt: string }
  >();
  private readonly messages: DirectMessage[] = [];
  private readonly notifications: {
    id: string;
    userId: string;
    type: string;
    titleEn: string;
    titleAr: string;
    read: boolean;
    createdAt: string;
  }[] = [];

  private convKey(a: string, b: string) {
    return [a, b].sort().join(':');
  }

  follow(followerId: string, targetId: string) {
    if (followerId === targetId) throw new BadRequestException('Cannot follow yourself');
    if (!this.follows.has(followerId)) this.follows.set(followerId, new Set());
    this.follows.get(followerId)!.add(targetId);
    this.notifications.unshift({
      id: randomUUID(),
      userId: targetId,
      type: 'new_follower',
      titleEn: 'You have a new follower!',
      titleAr: 'لديك متابع جديد!',
      read: false,
      createdAt: new Date().toISOString(),
    });
    return { following: true, followerId, targetId };
  }

  unfollow(followerId: string, targetId: string) {
    this.follows.get(followerId)?.delete(targetId);
    return { following: false, followerId, targetId };
  }

  getFollowing(userId: string): string[] {
    return [...(this.follows.get(userId) ?? new Set())];
  }

  getFollowers(userId: string): string[] {
    const res: string[] = [];
    for (const [f, targets] of this.follows.entries()) {
      if (targets.has(userId)) res.push(f);
    }
    return res;
  }

  block(blockerId: string, targetId: string) {
    if (!this.blocks.has(blockerId)) this.blocks.set(blockerId, new Set());
    this.blocks.get(blockerId)!.add(targetId);
    return { blocked: true };
  }

  isBlocked(a: string, b: string): boolean {
    return Boolean(this.blocks.get(a)?.has(b) || this.blocks.get(b)?.has(a));
  }

  sendDm(senderId: string, receiverId: string, text: string): DirectMessage {
    if (this.isBlocked(senderId, receiverId)) {
      throw new BadRequestException('Cannot message a blocked user');
    }
    const clean = text.trim();
    if (!clean) throw new BadRequestException('Message cannot be empty');
    const msg: DirectMessage = {
      id: randomUUID(),
      conversationKey: this.convKey(senderId, receiverId),
      senderId,
      receiverId,
      text: clean,
      createdAt: new Date().toISOString(),
    };
    this.messages.push(msg);
    return msg;
  }

  getConversation(userA: string, userB: string): DirectMessage[] {
    const key = this.convKey(userA, userB);
    return this.messages.filter((m) => m.conversationKey === key);
  }

  sendFriendRequest(fromId: string, toId: string) {
    if (fromId === toId) throw new BadRequestException('Cannot add yourself');
    if (this.isBlocked(fromId, toId)) throw new BadRequestException('User is blocked');
    const existing = [...this.friendRequests.values()].find(
      (r) =>
        ((r.fromId === fromId && r.toId === toId) || (r.fromId === toId && r.toId === fromId)) &&
        r.status === 'pending',
    );
    if (existing) return existing;
    const req = {
      id: randomUUID(),
      fromId,
      toId,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    this.friendRequests.set(req.id, req);
    this.notifications.unshift({
      id: randomUUID(),
      userId: toId,
      type: 'friend_request',
      titleEn: 'New friend request!',
      titleAr: 'طلب صداقة جديد!',
      read: false,
      createdAt: req.createdAt,
    });
    return req;
  }

  respondFriendRequest(requestId: string, responderId: string, accept: boolean) {
    const req = this.friendRequests.get(requestId);
    if (!req || req.toId !== responderId) {
      throw new BadRequestException('Friend request not found');
    }
    req.status = accept ? 'accepted' : 'rejected';
    if (accept) {
      this.follow(req.fromId, req.toId);
      this.follow(req.toId, req.fromId);
    }
    return req;
  }

  listFriendRequests(userId: string) {
    return [...this.friendRequests.values()].filter(
      (r) => r.toId === userId && r.status === 'pending',
    );
  }

  listFriends(userId: string): string[] {
    return [...this.friendRequests.values()]
      .filter((r) => r.status === 'accepted' && (r.fromId === userId || r.toId === userId))
      .map((r) => (r.fromId === userId ? r.toId : r.fromId));
  }

  getNotifications(userId: string) {
    return this.notifications.filter((n) => n.userId === userId);
  }
}
