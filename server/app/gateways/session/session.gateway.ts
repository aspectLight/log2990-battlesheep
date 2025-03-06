import { CreateSessionDto } from '@app/model/dto/session/create-session.dto';
import { JoinSessionDto } from '@app/model/dto/session/join-session.dto';
import { SessionService } from '@app/services/session/session.service';
import { MAX_PLAYERS, PRIVATE_ROOM_ID } from '@app/shared/constants/session/session-gateway.constants';
import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SessionEvents } from './session.gateway.events';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class SessionGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
    @WebSocketServer() private readonly server: Server;

    private readonly room = PRIVATE_ROOM_ID;
    constructor(
        private readonly logger: Logger,
        private readonly sessionService: SessionService,
    ) {}

    @SubscribeMessage(SessionEvents.CreateSession)
    createSession(socket: Socket, data: CreateSessionDto) {
        const adminId = socket.id;
        const sessionId = this.sessionService.createSession(adminId, data);

        socket.join(sessionId);
        this.logger.log(`[CreateSession] Session created successfully: ${sessionId}`);
        this.sessionService.debugSessions();
        const sessionPlayers = this.sessionService.getPlayersSession(sessionId);
        socket.emit(SessionEvents.SessionCreated, { sessionId, sessionPlayers });
    }

    @SubscribeMessage(SessionEvents.JoinSession)
    async joinSession(socket: Socket, data: JoinSessionDto) {
        const existingRoom = this.getRoom(data.sessionId);

        if (!existingRoom) {
            this.logger.warn(`Attempted to join a non-existing room: ${data.sessionId}`);
            socket.emit(SessionEvents.SessionJoined, { success: false, message: 'Session not found' });
            return;
        }

        if (existingRoom.size >= MAX_PLAYERS) {
            this.logger.warn(`Attempted to join a full room: ${data.sessionId}`);
            socket.emit(SessionEvents.SessionJoined, { success: false, message: 'Session is full' });
            return;
        }

        this.sessionService.joinSession(socket.id, data);
        socket.join(data.sessionId);
        this.logger.log(`Session joined successfully: ${data.sessionId}`);

        this.sessionService.debugSessions();
        const sessionPlayers = this.sessionService.getPlayersSession(data.sessionId);
        this.server.to(data.sessionId).emit(SessionEvents.SessionJoined, { success: true, sessionPlayers });
    }

    @SubscribeMessage(SessionEvents.LeaveSession)
    leaveSession(socket: Socket, sessionId: string) {
        this.logger.log(`[LEAVE] session: ${JSON.stringify(sessionId, null, 2)}`);
        this.sessionService.debugSessions();
        // const session = this.sessionService.getSession(sessionId);
        // const isAdmin = socket.id === session.adminId;

        // if (isAdmin) {
        //     this.logger.log(`[LEAVE] Admin ${socket.id} left. Session ${sessionId} ended.`);

        //     this.server.to(sessionId).emit(SessionEvents.SessionEnded, { success: true, message: 'Admin left, session ended.' });

        //     for (const player of session.players) {
        //         this.server.sockets.sockets.get(player.id).leave(sessionId);
        //     }

        //     this.sessionService.endSession(sessionId);
        //     return;
        // }

        socket.leave(sessionId);
        this.sessionService.leaveSession(sessionId, socket.id);
        this.logger.log(`[LEAVE] Player ${socket.id} left session: ${sessionId}`);

        this.server.to(sessionId).emit(SessionEvents.SessionLeft, { playerId: socket.id });
    }

    afterInit() {
        this.logger.log('SessionGateway initialized');
    }

    handleConnection(socket: Socket) {
        this.logger.log(`[CONNECTION]Player ${socket.id} connected`);
        // socket.emit(SessionEvents.Hello, 'Hello World!');
    }

    handleDisconnect(socket: Socket) {
        this.logger.log(`[DISCONNECT] Player ${socket.id} disconnected.`);
        const sessionId = this.sessionService.getPlayerSessionId(socket.id);

        if (!sessionId) {
            return;
        }

        this.leaveSession(socket, sessionId);
        this.logger.log(`[LEAVE] Player ${socket.id} left session: ${sessionId}`);
    }

    private getRoom(accessCode: string): Set<string> | undefined {
        return this.server.sockets.adapter.rooms.get(accessCode);
    }
}
