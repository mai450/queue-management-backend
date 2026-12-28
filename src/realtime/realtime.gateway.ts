
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';

import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@WebSocketGateway({
  namespace: '/queue',
  cors: {
    origin: '*',
  },
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          role: true,
        },
      });

      if (!user) {
        client.disconnect();
        return;
      }

      client.data.user = user;
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    // Socket.IO removes the disconnected client from its rooms automatically.
  }

  @SubscribeMessage('join-ticket')
  async joinTicket(
    @MessageBody() data: { ticketId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const user = client.data.user;

    if (!user || !data?.ticketId) {
      return { success: false, message: 'Invalid request' };
    }

    const ticket = await this.prisma.ticket.findUnique({
      where: { id: data.ticketId },
      select: {
        id: true,
        userId: true,
        branchId: true,
        serviceId: true,
      },
    });

    if (!ticket) {
      return { success: false, message: 'Ticket not found' };
    }

    if (
      user.role === UserRole.CUSTOMER &&
      ticket.userId !== user.id
    ) {
      return { success: false, message: 'Access denied' };
    }

    if (user.role === UserRole.STAFF) {
      const assignment =
        await this.prisma.staffBranchAssignment.findFirst({
          where: {
            userId: user.id,
            branchId: ticket.branchId,
          },
        });

      if (!assignment) {
        return { success: false, message: 'Access denied' };
      }
    }

    await client.join(`ticket:${ticket.id}`);
    await client.join(
      `branch:${ticket.branchId}:service:${ticket.serviceId}`,
    );

    return { success: true, message: 'Joined ticket room' };
  }

  @SubscribeMessage('join-branch')
  async joinBranch(
    @MessageBody() data: { branchId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const user = client.data.user;

    if (!user || !data?.branchId) {
      return { success: false, message: 'Invalid request' };
    }

    if (user.role === UserRole.CUSTOMER) {
      return { success: false, message: 'Access denied' };
    }

    if (user.role === UserRole.STAFF) {
      const assignment =
        await this.prisma.staffBranchAssignment.findFirst({
          where: {
            userId: user.id,
            branchId: data.branchId,
          },
        });

      if (!assignment) {
        return { success: false, message: 'Access denied' };
      }
    }

    await client.join(`branch:${data.branchId}`);

    return { success: true, message: 'Joined branch room' };
  }

  emitTicketCalled(ticket: any) {
    const payload = {
      id: ticket.id,
      number: ticket.number,
      status: ticket.status,
      branchId: ticket.branchId,
      serviceId: ticket.serviceId,
      counter: ticket.counter
        ? {
            id: ticket.counter.id,
            name: ticket.counter.name,
          }
        : null,
    };

    this.server
      .to(`ticket:${ticket.id}`)
      .emit('ticket:called', payload);

    this.emitQueueUpdated(ticket.branchId, ticket.serviceId);
  }

  emitTicketStatusUpdated(ticket: any) {
    const payload = {
      id: ticket.id,
      number: ticket.number,
      status: ticket.status,
      branchId: ticket.branchId,
      serviceId: ticket.serviceId,
    };

    this.server
      .to(`ticket:${ticket.id}`)
      .emit('ticket:status-updated', payload);

    this.emitQueueUpdated(ticket.branchId, ticket.serviceId);
  }

  emitQueueUpdated(branchId: string, serviceId: string) {
    this.server
      .to(`branch:${branchId}:service:${serviceId}`)
      .emit('queue:updated', {
        branchId,
        serviceId,
        updatedAt: new Date().toISOString(),
      });

    this.server
      .to(`branch:${branchId}`)
      .emit('queue:updated', {
        branchId,
        serviceId,
        updatedAt: new Date().toISOString(),
      });
  }
}
