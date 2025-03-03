import { Injectable, Logger } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DELAY_BEFORE_EMITTING_TIME, PRIVATE_ROOM_ID, WORD_MIN_LENGTH, MAX_PLAYERS } from './session.gateway.constants';
import { SessionService } from '@app/services/session.service';
import { SessionEvents } from './session.gateway.events';

@WebSocketGateway({ cors: true })
@Injectable()
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
    @WebSocketServer() private server: Server;

    private readonly room = PRIVATE_ROOM_ID;
    constructor(
        private readonly logger: Logger,
        private readonly sessionService: SessionService,
    ) {}

    @SubscribeMessage(SessionEvents.CreateSession)
    createRoom(socket: Socket) {
        const accessCode = this.sessionService.generateAccessCode();
        const existingRoom = this.getRoom(accessCode);

        if (existingRoom) {
            this.logger.warn(`Generated an access code that already exists: ${accessCode}`);
            socket.emit(SessionEvents.SessionCreated, { success: false, message: 'Generated access code already in use.' });
            return;
        }

        this.sessionService.createSession(accessCode, socket.id);

        socket.join(accessCode);
        this.logger.log(`Session created successfully: ${accessCode}`);
        socket.emit(SessionEvents.SessionCreated, { success: true, accessCode });
    }

    @SubscribeMessage(SessionEvents.JoinSession)
    joinRoom(socket: Socket, accessCode: string) {
        const existingRoom = this.getRoom(accessCode);

        if (!existingRoom) {
            this.logger.warn(`Attempted to join a non-existing room: ${accessCode}`);
            socket.emit(SessionEvents.SessionJoined, { success: false, message: 'Session not found' });
            return;
        }

        if (existingRoom.size >= MAX_PLAYERS) {
            this.logger.warn(`Attempted to join a full room: ${accessCode}`);
            socket.emit(SessionEvents.SessionJoined, { success: false, message: 'Session is full' });
            return;
        }

        socket.join(accessCode);
        this.logger.log(`Session joined successfully: ${accessCode}`);
        this.server.to(accessCode).emit(SessionEvents.SessionJoined, { success: true });
    }

    @SubscribeMessage(SessionEvents.Validate)
    validate(socket: Socket, word: string) {
        socket.emit(SessionEvents.WordValidated, word?.length > WORD_MIN_LENGTH);
    }

    @SubscribeMessage(SessionEvents.ValidateACK)
    validateWithAck(_: Socket, word: string) {
        return { isValid: word?.length > WORD_MIN_LENGTH };
    }

    @SubscribeMessage(SessionEvents.BroadcastAll)
    broadcastAll(socket: Socket, message: string) {
        this.server.emit(SessionEvents.MassMessage, `${socket.id} : ${message}`);
    }

    @SubscribeMessage(SessionEvents.RoomMessage)
    roomMessage(socket: Socket, message: string) {
        // Seulement un membre de la salle peut envoyer un message aux autres
        if (socket.rooms.has(this.room)) {
            this.server.to(this.room).emit(SessionEvents.RoomMessage, `${socket.id} : ${message}`);
        }
    }

    @SubscribeMessage(SessionEvents.LeaveSession)
    leaveRoom(socket: Socket, accessCode: string) {
        const session = this.sessionService.getSession(accessCode);
        const isAdmin = socket.id === session.adminId;

        if (isAdmin) {
            this.logger.log(`[LEAVE] Admin ${socket.id} left. Session ${accessCode} ended.`);

            this.server.to(accessCode).emit(SessionEvents.SessionEnded, { succes: true, message: 'Admin left, session ended.' });

            session.players.forEach((playerId) => {
                this.server.sockets.sockets.get(playerId)?.leave(accessCode);
            });

            this.sessionService.removeSession(accessCode);
            return;
        }

        socket.leave(accessCode);
        this.sessionService.leaveSession(accessCode, socket.id);
        this.logger.log(`[LEAVE] Player ${socket.id} left session: ${accessCode}`);

        this.server.to(accessCode).emit(SessionEvents.SessionLeft, {
            playerId: socket.id,
            playerCount: this.sessionService.getPlayerCount(accessCode),
        });
    }

    afterInit() {
        setInterval(() => {
            this.emitTime();
        }, DELAY_BEFORE_EMITTING_TIME);
    }

    handleConnection(socket: Socket) {
        this.logger.log(`Connexion par l'utilisateur avec id : ${socket.id}`);
        // message initial
        socket.emit(SessionEvents.Hello, 'Hello World!');
    }

    handleDisconnect(socket: Socket) {
        this.logger.log(`Déconnexion par l'utilisateur avec id : ${socket.id}`);
    }

    private emitTime() {
        this.server.emit(SessionEvents.Clock, new Date().toLocaleTimeString());
    }
    private getRoom(accessCode: string): Set<string> | undefined {
        return this.server.sockets.adapter.rooms.get(accessCode);
    }
}
