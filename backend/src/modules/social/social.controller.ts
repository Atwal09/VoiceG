import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { SocialService } from './social.service';

@Controller('social')
export class SocialController {
  constructor(private readonly social: SocialService) {}

  @Post('follow')
  follow(@Body() body: { followerId: string; targetId: string }) {
    return this.social.follow(body.followerId, body.targetId);
  }

  @Delete('follow')
  unfollow(@Body() body: { followerId: string; targetId: string }) {
    return this.social.unfollow(body.followerId, body.targetId);
  }

  @Get('users/:id/network')
  network(@Param('id') id: string) {
    return {
      followers: this.social.getFollowers(id),
      following: this.social.getFollowing(id),
    };
  }

  @Post('block')
  block(@Body() body: { blockerId: string; targetId: string }) {
    return this.social.block(body.blockerId, body.targetId);
  }

  @Post('dm')
  sendDm(@Body() body: { senderId: string; receiverId: string; text: string }) {
    return this.social.sendDm(body.senderId, body.receiverId, body.text);
  }

  @Get('dm')
  getDm(@Query('userA') userA: string, @Query('userB') userB: string) {
    return { messages: this.social.getConversation(userA, userB) };
  }

  @Get('notifications/:userId')
  notifications(@Param('userId') userId: string) {
    return { notifications: this.social.getNotifications(userId) };
  }

  @Post('friends/request')
  sendFriendRequest(@Body() body: { fromId: string; toId: string }) {
    return this.social.sendFriendRequest(body.fromId, body.toId);
  }

  @Post('friends/respond')
  respondFriendRequest(@Body() body: { requestId: string; responderId: string; accept: boolean }) {
    return this.social.respondFriendRequest(body.requestId, body.responderId, body.accept);
  }

  @Get('friends/:userId/requests')
  listFriendRequests(@Param('userId') userId: string) {
    return { requests: this.social.listFriendRequests(userId) };
  }

  @Get('friends/:userId')
  listFriends(@Param('userId') userId: string) {
    return { friends: this.social.listFriends(userId) };
  }
}
