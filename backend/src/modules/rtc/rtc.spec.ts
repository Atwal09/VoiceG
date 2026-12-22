import { RtcTokenService } from './rtc-token.service';

describe('RtcTokenService', () => {
  const service = new RtcTokenService();

  test('issues verifiable signed token bound to channel and role', () => {
    const res = service.issueToken({
      channelId: 'room_123',
      userId: 'user_abc',
      role: 'publisher',
      ttlSec: 300,
    });
    expect(res.token.split('.')).toHaveLength(2);
    expect(res.role).toBe('publisher');

    const verified = service.verifySignedToken(res.token);
    expect(verified.valid).toBe(true);
    expect(verified.role).toBe('publisher');
    expect(verified.channelId).toBe('room_123');
  });

  test('rejects tampered RTC token signature', () => {
    const res = service.issueToken({
      channelId: 'room_123',
      userId: 'user_abc',
      role: 'listener',
    });
    const tampered = `${res.token}x`;
    expect(service.verifySignedToken(tampered).valid).toBe(false);
  });
});
