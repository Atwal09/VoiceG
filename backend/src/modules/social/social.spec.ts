import { SocialService } from './social.service';

describe('SocialService (Follow, Block, 1:1 DM)', () => {
  test('follows user, creates notification, and blocks DM after block()', () => {
    const s = new SocialService();
    s.follow('u1', 'u2');
    expect(s.getFollowers('u2')).toEqual(['u1']);
    expect(s.getNotifications('u2')).toHaveLength(1);

    const dm = s.sendDm('u1', 'u2', 'Hello!');
    expect(dm.text).toBe('Hello!');
    expect(s.getConversation('u2', 'u1')).toHaveLength(1);

    s.block('u2', 'u1');
    expect(() => s.sendDm('u1', 'u2', 'Blocked?')).toThrow('Cannot message a blocked user');
  });

  test('friend request workflow creates mutual follows on accept', () => {
    const s = new SocialService();
    const req = s.sendFriendRequest('a', 'b');
    expect(s.listFriendRequests('b')).toHaveLength(1);

    const accepted = s.respondFriendRequest(req.id, 'b', true);
    expect(accepted.status).toBe('accepted');
    expect(s.listFriends('a')).toEqual(['b']);
    expect(s.listFriends('b')).toEqual(['a']);
  });
});
