import { Injectable, Logger } from '@nestjs/common';
import {
    ConnectedSocket,
    MessageBody,
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnGatewayInit,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/session/models/participants';

import { LobbyCreationParams } from '@app/modules/session/models/lobby';
import { SessionDependencies } from '@app/modules/session/services/session-dependencies.service';
import { SessionGatewayUtilsService } from '@app/modules/session/services/session-gateway-utils.service';
import { WaitingRoomService } from '@app/modules/session/services/waiting-room.service';
import { LeaveRoomRequestDto } from '@common/dto/live-session/requests/leave-room.request.dto';
import { CreateRoomRequestDto } from '@common/dto/session/requests/create-room.request';
import { JoinRoomRequestDto } from '@common/dto/session/requests/join-room.request';
import { KickPlayerRequestDto } from '@common/dto/session/requests/kick-player.request';
import { PlayerKickedResponse } from '@common/dto/session/responses/player-kicked.response';
import { RoomCreatedResponse } from '@common/dto/session/responses/room-created.response';
import { RoomJoinedResponse } from '@common/dto/session/responses/room-joined.response';
import { RoomFailureReason, WaitingRoomEvent } from '@common/dto/session/waiting-room.event-type';

/**
 * Gateway for handling waiting room related WebSocket events
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class WaitingRoomGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(WaitingRoomGateway.name);
    private readonly clientRoomMap = new Map<string, string>();

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly gatewayUtils: SessionGatewayUtilsService,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.CreateRoom)
    async handleCreateSession(@ConnectedSocket() client: Socket, @MessageBody() data: CreateRoomRequestDto): Promise<RoomCreatedResponse> {
        try {
            this.logger.log(`Create session request from ${client.id}`);
            const participant: CompleteLobbyParticipant = {
                id: client.id,
                name: data.hostName,
                avatar: data.hostAvatar,
                attributeModifier: data.attributeModifier,
                attributes: data.attributes,
            };

            const params: LobbyCreationParams = {
                gameTemplateId: data.gameTemplateId,
                participant,
            };

            const lobby = await this.waitingRoomService.createLobby(params);
            if (!lobby) throw new Error('Failed to create lobby');

            client.join(lobby.channelId);
            this.clientRoomMap.set(client.id, lobby.channelId);

            this.logger.log(`Lobby ${lobby.channelId} created by ${client.id}`);
            return { roomId: lobby.channelId };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error creating lobby: ${errorMessage}`);
            throw new Error(`Failed to create lobby: ${errorMessage}`);
        }
    }

    @SubscribeMessage(WaitingRoomEvent.JoinRoom)
    handleJoinSession(@ConnectedSocket() client: Socket, @MessageBody() data: JoinRoomRequestDto): RoomJoinedResponse {
        try {
            const { roomId } = data;
            this.logger.log(`Join session request from ${client.id} for session ${roomId}`);
            const lobby = this.dependencies.sessionRegistry.getSession(roomId);

            if (!lobby) {
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }
            if (lobby.players.length >= lobby.maxPlayers) {
                return { isJoined: false, reason: RoomFailureReason.RoomFull };
            }

            const participant: BasicLobbyParticipant = { id: client.id };
            const added = this.waitingRoomService.addPlayer(roomId, participant);
            if (!added) {
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            client.join(roomId);
            this.clientRoomMap.set(client.id, roomId);

            const currentLobby = this.dependencies.sessionRegistry.getSession(roomId);

            if (!currentLobby) {
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            const playerDtos = this.gatewayUtils.mapPlayersToDto(currentLobby.players);
            this.logger.log(`Player ${client.id} joined lobby ${roomId}`);
            return {
                isJoined: true,
                hostId: currentLobby.hostId,
                players: playerDtos,
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error joining session: ${errorMessage}`);
            return { isJoined: false, reason: RoomFailureReason.ServerError };
        }
    }

    @SubscribeMessage(WaitingRoomEvent.LeaveRoom)
    handleLeaveSession(@ConnectedSocket() client: Socket, @MessageBody() data: LeaveRoomRequestDto): void {
        try {
            this.logger.log(`Leave session request from ${data.playerId} for session ${data.roomId}`);

            const lobby = this.dependencies.sessionRegistry.getSession(data.roomId);
            if (!lobby) return;

            if (lobby.hostId === data.playerId) {
                return;
            }

            const removed = this.waitingRoomService.removePlayer({ id: data.playerId });
            if (!removed) return;

            client.leave(data.roomId);
            this.clientRoomMap.delete(data.playerId);

            const updatedLobby = this.dependencies.sessionRegistry.getSession(data.roomId);
            if (!updatedLobby) return;

            const playerDtos = this.gatewayUtils.mapPlayersToDto(updatedLobby.players);
            this.server.to(data.roomId).emit(WaitingRoomEvent.PlayerLeftNotification, {
                roomId: data.roomId,
                playerId: data.playerId,
                players: playerDtos,
            });

            this.gatewayUtils.broadcastLobbyUpdate(this.server, data.roomId);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error leaving session: ${errorMessage}`);
        }
    }

    @SubscribeMessage(WaitingRoomEvent.KickPlayer)
    handleKickPlayer(@ConnectedSocket() client: Socket, @MessageBody() data: KickPlayerRequestDto): PlayerKickedResponse {
        try {
            const adminId = client.id;
            this.logger.log(`Kick player request from ${adminId} for player ${data.playerId} in session ${data.roomId}`);

            const lobby = this.dependencies.sessionRegistry.getSession(data.roomId);
            if (!lobby) {
                return {
                    success: false,
                    playerId: data.playerId,
                };
            }

            if (lobby.hostId !== adminId) {
                return {
                    success: false,
                    playerId: data.playerId,
                };
            }

            const isAdminLeaving = data.playerId === adminId;

            if (isAdminLeaving) {
                this.server.to(data.roomId).emit(WaitingRoomEvent.AdminLeftNotification, {
                    roomId: data.roomId,
                });

                const playersToDisconnect = lobby.players.filter((p) => p.id !== adminId);
                playersToDisconnect.forEach((p) => {
                    const socket = this.findSocketById(p.id);
                    if (socket) {
                        socket.leave(data.roomId);
                        this.clientRoomMap.delete(p.id);
                        this.waitingRoomService.removePlayer({ id: p.id });
                    }
                });

                this.waitingRoomService.removePlayer({ id: adminId });
                const adminSocket = this.findSocketById(adminId);
                if (adminSocket) {
                    adminSocket.leave(data.roomId);
                }
                this.clientRoomMap.delete(adminId);

                this.gatewayUtils.broadcastLobbyUpdate(this.server, data.roomId);
            } else {
                const removed = this.waitingRoomService.removePlayer({ id: data.playerId });
                if (!removed) {
                    return {
                        success: false,
                        playerId: data.playerId,
                    };
                }

                const playerSocket = this.findSocketById(data.playerId);
                if (playerSocket) {
                    playerSocket.leave(data.roomId);
                }
                this.clientRoomMap.delete(data.playerId);

                const updatedLobby = this.dependencies.sessionRegistry.getSession(data.roomId);
                if (!updatedLobby) {
                    return {
                        success: false,
                        playerId: data.playerId,
                    };
                }

                const playerDtos = this.gatewayUtils.mapPlayersToDto(updatedLobby.players);
                this.server.to(data.roomId).emit(WaitingRoomEvent.PlayerKickedNotification, {
                    roomId: data.roomId,
                    playerId: data.playerId,
                    players: playerDtos,
                });

                this.gatewayUtils.broadcastLobbyUpdate(this.server, data.roomId);
            }

            return {
                success: true,
                playerId: data.playerId,
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error kicking player: ${errorMessage}`);
            return {
                success: false,
                playerId: data.playerId,
            };
        }
    }

    afterInit(): void {
        this.logger.log('Waiting Room Gateway initialized');
    }

    handleConnection(client: Socket): void {
        this.logger.log(`Client connected to waiting room: ${client.id}`);
    }

    handleDisconnect(client: Socket): void {
        this.logger.log(`Client disconnected from waiting room: ${client.id} - treating as abandoned session`);

        const roomId = this.clientRoomMap.get(client.id);
        if (roomId) {
            const lobby = this.dependencies.sessionRegistry.getSession(roomId);
            if (lobby) {
                if (client.id === lobby.hostId) {
                    this.server.to(roomId).emit(WaitingRoomEvent.AdminLeftNotification, {
                        roomId,
                    });

                    const playersToDisconnect = lobby.players.filter((p) => p.id !== client.id);
                    playersToDisconnect.forEach((p) => {
                        const socket = this.findSocketById(p.id);
                        if (socket) {
                            socket.leave(roomId);
                            this.clientRoomMap.delete(p.id);
                            this.waitingRoomService.removePlayer({ id: p.id });
                        }
                    });

                    this.waitingRoomService.removePlayer({ id: client.id });
                } else {
                    this.waitingRoomService.removePlayer({ id: client.id });
                    this.clientRoomMap.delete(client.id);

                    const updatedLobby = this.dependencies.sessionRegistry.getSession(roomId);
                    if (!updatedLobby) return;

                    const playerDtos = this.gatewayUtils.mapPlayersToDto(updatedLobby.players);
                    this.server.to(roomId).emit(WaitingRoomEvent.PlayerLeftNotification, {
                        roomId,
                        playerId: client.id,
                        players: playerDtos,
                    });

                    this.gatewayUtils.broadcastLobbyUpdate(this.server, roomId);
                }
            }
        }
    }

    private findSocketById(clientId: string): Socket | undefined {
        const sockets = this.server.sockets.sockets;
        return sockets.get(clientId);
    }
}
