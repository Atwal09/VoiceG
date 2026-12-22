import { randomUUID } from 'node:crypto';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PlatformStoreService } from './platform.store';

@WebSocketGateway({ cors: { origin: '*' } })
export class RoomsGateway {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly store: PlatformStoreService) {}

  @SubscribeMessage('room:join')
  joinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { roomId: string; userId: string },
  ) {
    const room = this.store.getRoom(body.roomId);
    room.memberIds.add(body.userId);
    client.join(`room:${room.id}`);
    const snapshot = this.store.serializeRoom(room);
    this.server.to(`room:${room.id}`).emit('room:member_joined', {
      roomId: room.id,
      userId: body.userId,
      membersCount: room.memberIds.size,
    });
    return snapshot;
  }

  @SubscribeMessage('room:leave')
  leaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { roomId: string; userId: string },
  ) {
    const room = this.store.getRoom(body.roomId);
    room.memberIds.delete(body.userId);
    client.leave(`room:${room.id}`);
    this.server.to(`room:${room.id}`).emit('room:member_left', {
      roomId: room.id,
      userId: body.userId,
      membersCount: room.memberIds.size,
    });
    return { ok: true };
  }

  @SubscribeMessage('room:chat_send')
  chatSend(@MessageBody() body: { roomId: string; userId: string; text: string }) {
    const room = this.store.getRoom(body.roomId);
    const user = this.store.getUser(body.userId);
    const msg = {
      id: randomUUID(),
      userId: user.id,
      nickname: user.nickname,
      text: body.text.trim(),
      at: new Date().toISOString(),
    };
    room.messages.push(msg);
    this.server.to(`room:${room.id}`).emit('room:chat_message', msg);
    return msg;
  }

  @SubscribeMessage('seat:lock')
  lockSeat(@MessageBody() body: { roomId: string; seatIndex: number; locked: boolean }) {
    const room = this.store.getRoom(body.roomId);
    const seat = room.seats[body.seatIndex];
    if (seat) {
      seat.isLocked = body.locked;
      room.stateVersion += 1;
      this.server.to(`room:${room.id}`).emit('seat:updated', { seat, stateVersion: room.stateVersion });
    }
    return { ok: true };
  }
}
