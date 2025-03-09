import { GameStateGateway } from '@app/gateways/game/game-state.gateway';
import { GameService } from '@app/services/game/game.service';
import { SessionService } from '@app/services/session/session.service';
import {
    AccessCodeVerifiedResult,
    CreateRoomRequest,
    GetRoomPlayersRequest,
    JoinRoomRequest,
    LeaveRoomRequest,
    PlayerRemovedResult,
    RemovePlayerRequest,
    RoomCreatedResult,
    RoomEndedResult,
    RoomEndReason,
    RoomFailureReason,
    RoomJoinedResult,
    RoomLeftResult,
    RoomPlayersInfoResult,
    RoomStatusResult,
    StartGameFailureReason,
    StartGameRequest,
    StartGameResult,
    VerifyAccessCodeRequest,
    WaitingRoomEvent,
    WaitingRoomPlayerDto,
    WatchRoomRequest,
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
        private readonly gameStateGateway: GameStateGateway,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.CreateRoom)
    async createSession(socket: Socket, data: CreateRoomRequest): Promise<RoomCreatedResult | { error: string }> {
        try {
            const adminId = socket.id;

            // Validate game ID first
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

            this.logger.log(`Session ${sessionId} created successfully by ${adminId}`);
            return { roomId: sessionId, player };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Failed to create session: ${errorMessage}`);
            return { error: 'Failed to create session. Invalid game ID or server error.' };
        }
    }

    @SubscribeMessage(WaitingRoomEvent.JoinRoom)
    async joinSession(socket: Socket, data: JoinRoomRequest): Promise<RoomJoinedResult> {
        const session = this.sessionService.getSession(data.roomId);
        if (!session) {
            this.logger.warn(`Attempted to join non-existing session: ${data.roomId}`);
            return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
        }

        if (session.players.length >= session.maxPlayers) {
            this.logger.warn(`Attempted to join full session: ${data.roomId}`);
            return { isJoined: false, reason: RoomFailureReason.RoomFull, hostId: session.hostId };
        }

        const joinSuccessful = this.sessionService.joinSession(socket.id, data);
        if (!joinSuccessful) {
            return { isJoined: false, reason: RoomFailureReason.RoomNotFound, hostId: session.hostId };
        }

        socket.join(data.roomId);
        const sessionPlayers = this.sessionService.getPlayersSession(data.roomId);
        const joinResult: RoomJoinedResult = {
            isJoined: true,
            players: sessionPlayers,
            hostId: session.hostId,
        };

        // Only broadcast to others in the room, not to the joining player
        socket.to(data.roomId).emit(WaitingRoomEvent.RoomJoined, joinResult);

        // Check if room is now full after this player joined
        const updatedSession = this.sessionService.getSession(data.roomId);
        if (updatedSession && updatedSession.players.length >= updatedSession.maxPlayers) {
            // Notify ONLY watchers (not players in the room) that the room is full
            this.server.to(`watchers:${data.roomId}`).emit(WaitingRoomEvent.RoomStatusUpdated, {
                isActive: true,
                isFull: true,
                reason: RoomEndReason.RoomFull,
            });
        }

        this.logger.log(`Player ${socket.id} successfully joined room ${data.roomId}`);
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
            this.logger.log(`Admin ${playerId} left session ${sessionId}`);
            const endResult: RoomEndedResult = { reason: RoomEndReason.AdminLeft };

            // Notify both regular room members and watchers about room ending
            socket.broadcast.to(sessionId).emit(WaitingRoomEvent.RoomEnded, endResult);
            this.server.to(`watchers:${sessionId}`).emit(WaitingRoomEvent.RoomStatusUpdated, {
                isActive: false,
                isFull: false,
                reason: RoomEndReason.AdminLeft,
            });

            this.server.socketsLeave(sessionId);
            this.server.socketsLeave(`watchers:${sessionId}`);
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
    verifyAccessCode(socket: Socket, data: VerifyAccessCodeRequest): AccessCodeVerifiedResult {
        const sessionId = data.accessCode;
        const session = this.sessionService.getSession(sessionId);
        if (!session) {
            return {
                isValid: false,
                reason: RoomFailureReason.RoomNotFound,
                accessCode: sessionId,
            };
        }
        if (session.players.length >= session.maxPlayers) {
            return {
                isValid: false,
                reason: RoomFailureReason.RoomFull,
                accessCode: sessionId,
            };
        }
        return { isValid: true, accessCode: sessionId };
    }

    @SubscribeMessage(WaitingRoomEvent.WatchRoom)
    watchRoom(socket: Socket, data: WatchRoomRequest): RoomStatusResult {
        const sessionId = data.roomId;
        const session = this.sessionService.getSession(sessionId);

        if (!session) {
            return {
                isActive: false,
                isFull: false,
                reason: RoomEndReason.RoomDisabled,
            };
        }

        // Add socket to a special "watchers" room to receive updates without joining
        const watcherRoomId = `watchers:${sessionId}`;
        socket.join(watcherRoomId);

        // Return current status
        return {
            isActive: true,
            isFull: session.players.length >= session.maxPlayers,
            reason: session.players.length >= session.maxPlayers ? RoomEndReason.RoomFull : undefined,
        };
    }

    @SubscribeMessage(WaitingRoomEvent.RemovePlayer)
    removePlayer(socket: Socket, data: RemovePlayerRequest): PlayerRemovedResult {
        const { roomId, playerId, adminId } = data;
        if (socket.id !== adminId) {
            this.logger.warn(`Socket ID ${socket.id} does not match provided admin ID ${adminId}`);
            return { success: false, playerId, players: [] };
        }

        const success = this.sessionService.removePlayerFromSession(roomId, playerId, adminId);

        if (!success) {
            this.logger.warn(`Failed to remove player ${playerId} from room ${roomId}`);
            return { success: false, playerId, players: [] };
        }

        // Get updated player list
        const updatedPlayers = this.sessionService.getPlayersSession(roomId);

        // Create the result for notifications
        const result: PlayerRemovedResult = {
            success: true,
            playerId,
            players: updatedPlayers,
        };

        // Get the socket of the removed player
        const playerSocket = this.server.sockets.sockets.get(playerId);

        // First, send direct notifications to the removed player
        if (playerSocket) {
            try {
                // First send the PlayerRemoved event
                playerSocket.emit(WaitingRoomEvent.PlayerRemoved, result);

                // Then explicitly send RoomEnded with PlayerRemoved reason
                // This is the critical event that triggers notification and redirect
                playerSocket.emit(WaitingRoomEvent.RoomEnded, {
                    reason: RoomEndReason.PlayerRemoved,
                });

                this.logger.log(`Direct notification sent to removed player ${playerId}`);

                // Finally, disconnect them from the room
                playerSocket.leave(roomId);
            } catch (error) {
                this.logger.error(`Error notifying removed player ${playerId}: ${error}`);
            }
        } else {
            this.logger.warn(`Could not find socket for player ${playerId} to notify about removal`);
        }

        // Notify remaining clients in the room about the player removal
        socket.to(roomId).emit(WaitingRoomEvent.PlayerRemoved, result);

        this.logger.log(`Player ${playerId} was removed from room ${roomId} by admin ${adminId}`);
        return result;
    }

    @SubscribeMessage(WaitingRoomEvent.GetRoomPlayers)
    getRoomPlayers(socket: Socket, data: GetRoomPlayersRequest): RoomPlayersInfoResult {
        const { roomId } = data;
        const session = this.sessionService.getSession(roomId);

        if (!session) {
            this.logger.warn(`Attempted to get players from non-existing session: ${roomId}`);
            return { players: [] };
        }

        const players = this.sessionService.getPlayersSession(roomId);
        this.logger.log(`Players info for room ${roomId} requested: ${players.length} players`);

        return { players };
    }

    @SubscribeMessage(WaitingRoomEvent.StartGame)
    async startGame(socket: Socket, data: StartGameRequest): Promise<StartGameResult> {
        const { roomId } = data;
        const session = this.sessionService.getSession(roomId);

        if (!session) {
            this.logger.warn(`Attempted to start game for non-existing session: ${roomId}`);
            return {
                success: false,
                reason: StartGameFailureReason.RoomNotFound,
            };
        }

        // Check if the requester is the admin
        if (socket.id !== session.adminId) {
            this.logger.warn(`Non-admin user ${socket.id} attempted to start game for session ${roomId}`);
            return {
                success: false,
                reason: StartGameFailureReason.NotAdmin,
            };
        }

        // Check if there are at least 2 players
        if (session.players.length < 2) {
            this.logger.warn(`Attempted to start game with insufficient players: ${session.players.length}`);
            return {
                success: false,
                reason: StartGameFailureReason.InsufficientPlayers,
            };
        }

        // Check if we have the required number of players based on game size
        if (session.players.length < session.maxPlayers) {
            this.logger.warn(
                `Attempted to start game with ${session.players.length} players, but need ${session.maxPlayers} players for selected game size`,
            );
            return {
                success: false,
                reason: StartGameFailureReason.IncompletePlayerCount,
            };
        }

        // Get the players before notifying and ending the session
        const players = [...session.players]; // Create a copy to ensure we have the data

        // Notify all players that the game is starting
        this.server.to(roomId).emit(WaitingRoomEvent.GameStarting);

        try {
            // Start the game using the GameStateGateway and pass the players
            const gameStarted = await this.gameStateGateway.startGame(socket, { roomId, players });

            if (!gameStarted) {
                return {
                    success: false,
                    reason: StartGameFailureReason.GameCreationFailed,
                };
            }

            // End the waiting room session since we're moving to the game
            this.sessionService.endSession(roomId);

            // Notify watchers that the room is no longer available
            this.server.to(`watchers:${roomId}`).emit(WaitingRoomEvent.RoomStatusUpdated, {
                isActive: false,
                isFull: false,
                reason: RoomEndReason.RoomDisabled,
            });

            // Clean up waiting room connections
            this.server.socketsLeave(roomId);
            this.server.socketsLeave(`watchers:${roomId}`);

            return { success: true };
        } catch (error: unknown) {
            if (error instanceof Error) {
                this.logger.error(`Error starting game for room ${roomId}: ${error.message}`);
            } else {
                this.logger.error(`Error starting game for room ${roomId}: Unknown error`);
            }
            return {
                success: false,
                reason: StartGameFailureReason.GameCreationFailed,
            };
        }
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
