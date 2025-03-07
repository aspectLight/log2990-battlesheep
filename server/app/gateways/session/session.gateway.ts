import { GameService } from '@app/services/game/game.service';
import { SessionService } from '@app/services/session/session.service';
import {
    AccessCodeVerifiedResult,
    CreateRoomRequest,
    JoinRoomFailureReason,
    JoinRoomRequest,
    LeaveRoomRequest,
    RoomCreatedResult,
    RoomEndedResult,
    RoomEndReason,
    RoomJoinedResult,
    RoomLeftResult,
    VerifyAccessCodeRequest,
    WaitingRoomEvent,
    WaitingRoomPlayerDto,
} from '@common/dto/events/waiting-room-events';
import { Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class SessionGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
    @WebSocketServer() private readonly server: Server;

    constructor(
        private readonly logger: Logger,
        private readonly sessionService: SessionService,
        private readonly gameService: GameService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.CreateRoom)
    async createSession(socket: Socket, data: CreateRoomRequest): Promise<RoomCreatedResult> {
        const adminId = socket.id;
        const maxPlayers = await this.gameService.getGameMaxPlayer(data.gameId);
        const sessionId = this.sessionService.createSession(adminId, data, maxPlayers);

        socket.join(sessionId);

        const player: WaitingRoomPlayerDto = {
            id: adminId,
            name: data.hostName,
            avatar: data.hostAvatar,
            attributeModifier: data.attributeModifier,
            attributes: data.attributes,
        };

        return { roomId: sessionId, player };
    }

    @SubscribeMessage(WaitingRoomEvent.JoinRoom)
    async joinSession(socket: Socket, data: JoinRoomRequest): Promise<RoomJoinedResult> {
        const session = this.sessionService.getSession(data.roomId);

        if (!session) {
            return { isJoined: false, reason: JoinRoomFailureReason.RoomNotFound };
        }

        if (session.players.length >= session.maxPlayers) {
            return { isJoined: false, reason: JoinRoomFailureReason.RoomFull };
        }

        this.sessionService.joinSession(socket.id, data);
        socket.join(data.roomId);

        const sessionPlayers = this.sessionService.getPlayersSession(data.roomId);
        const joinResult: RoomJoinedResult = { isJoined: true, players: sessionPlayers };
        this.server.to(data.roomId).emit(WaitingRoomEvent.RoomJoined, joinResult);

        return joinResult;
    }

    @SubscribeMessage(WaitingRoomEvent.LeaveRoom)
    leaveSession(socket: Socket, data: LeaveRoomRequest): RoomLeftResult | void {
        const { roomId: sessionId, playerId } = data;
        const session = this.sessionService.getSession(sessionId);

        if (!session) {
            this.logger.warn(`Attempted to leave non-existing session: ${sessionId}`);
            return;
        }

        const isAdmin = playerId === session.adminId;

        if (isAdmin) {
            const endResult: RoomEndedResult = { reason: RoomEndReason.AdminLeft };
            socket.broadcast.to(sessionId).emit(WaitingRoomEvent.RoomEnded, endResult);

            this.server.socketsLeave(sessionId);
            this.sessionService.endSession(sessionId);
            return;
        }

        socket.leave(sessionId);
        this.sessionService.leaveSession(sessionId, playerId);

        const updatedPlayers = this.sessionService.getPlayersSession(sessionId);
        const leftResult: RoomLeftResult = { playerId, players: updatedPlayers };

        socket.to(sessionId).emit(WaitingRoomEvent.RoomLeft, leftResult);

        return leftResult;
    }

    @SubscribeMessage(WaitingRoomEvent.VerifyAccessCode)
    verifyAccessCode(data: VerifyAccessCodeRequest): AccessCodeVerifiedResult {
        const sessionId = data.accessCode;
        const isValid = this.sessionService.getSession(sessionId) !== undefined;
        return { isValid };
    }

    afterInit() {
        this.logger.log('SessionGateway initialized');
    }

    handleConnection(socket: Socket) {
        this.logger.log(`[CONNECTION] Player ${socket.id} connected`);
    }

    handleDisconnect(socket: Socket) {
        this.logger.log(`[DISCONNECT] Player ${socket.id} disconnected`);
        const sessionId = this.sessionService.getPlayerSessionId(socket.id);

        if (!sessionId) {
            return;
        }

        this.leaveSession(socket, { roomId: sessionId, playerId: socket.id });
    }
}
