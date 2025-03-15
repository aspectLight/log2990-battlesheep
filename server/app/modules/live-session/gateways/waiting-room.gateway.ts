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

import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';

import { LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { SessionGatewayUtilsService } from '@app/modules/live-session/services/session-gateway-utils.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { LeaveRoomRequestDto } from '@common/dto/live-session/requests/leave-room.request.dto';
import { CreateRoomRequestDto } from '@common/dto/session/requests/create-room.request';
import { JoinRoomRequestDto } from '@common/dto/session/requests/join-room.request';
import { KickPlayerRequestDto } from '@common/dto/session/requests/kick-player.request';
import { VerifyAccessCodeRequestDto } from '@common/dto/session/requests/verify-access-code.request';
import { PlayerKickedResponse } from '@common/dto/session/responses/player-kicked.response';
import { RoomCreatedResponse } from '@common/dto/session/responses/room-created.response';
import { RoomJoinedResponse } from '@common/dto/session/responses/room-joined.response';
import { VerifyAccessCodeResponse } from '@common/dto/session/responses/verify-access-code.response';
import { RoomFailureReason, WaitingRoomEvent } from '@common/dto/session/waiting-room.event-type';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class WaitingRoomGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(WaitingRoomGateway.name);
    private readonly clientRoomMap = new Map<string, string>();
    private readonly intentionalDisconnects = new Set<string>();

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

            const playerDtos = this.gatewayUtils.mapPlayersToDto(lobby.players);
            this.server.to(lobby.channelId).emit(WaitingRoomEvent.PlayersChanged, {
                roomId: lobby.channelId,
                participants: this.gatewayUtils.mapPlayerDtosToParticipants(playerDtos),
            });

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
                this.logger.log(`Room ${roomId} not found during join request`);
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            const playerIds = lobby.players.map((p) => p.id).join(', ');
            this.logger.log(`Room ${roomId} current state - players: ${lobby.players.length}/${lobby.maxPlayers}, player IDs: [${playerIds}]`);

            const existingPlayer = lobby.players.find((p) => p.id === client.id);
            if (existingPlayer) {
                this.logger.log(`Player ${client.id} is already in room ${roomId}`);

                const existingLobby = this.dependencies.sessionRegistry.getSession(roomId);
                if (!existingLobby) {
                    return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
                }

                const existingPlayerDtos = this.gatewayUtils.mapPlayersToDto(existingLobby.players);

                // Add to client-room map for disconnect tracking
                this.clientRoomMap.set(client.id, roomId);
                client.join(roomId);

                return {
                    isJoined: true,
                    hostId: existingLobby.hostId,
                    players: existingPlayerDtos,
                };
            }

            this.gatewayUtils.cleanupGhostPlayers(lobby, this.server, 'joinSession');

            if (lobby.players.length >= lobby.maxPlayers) {
                this.logger.log(`Room ${roomId} is full. Current players: ${lobby.players.length}, Max players: ${lobby.maxPlayers}`);
                return { isJoined: false, reason: RoomFailureReason.RoomFull };
            }

            const participant: BasicLobbyParticipant = { id: client.id };
            this.logger.log(`Attempting to add player ${client.id} to room ${roomId}`);
            const added = this.waitingRoomService.addPlayer(roomId, participant);
            if (!added) {
                this.logger.log(`Failed to add player ${client.id} to room ${roomId}`);
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }
            this.logger.log(`Successfully added player ${client.id} to room ${roomId}`);

            client.join(roomId);
            this.clientRoomMap.set(client.id, roomId);

            const currentLobby = this.dependencies.sessionRegistry.getSession(roomId);

            if (!currentLobby) {
                this.logger.log(`Failed to get current lobby after adding player ${client.id}`);
                return { isJoined: false, reason: RoomFailureReason.RoomNotFound };
            }

            const updatedPlayerIds = currentLobby.players.map((p) => p.id).join(', ');
            this.logger.log(
                `Room ${roomId} updated state - players: ${currentLobby.players.length}/${currentLobby.maxPlayers}, ` +
                    `player IDs: [${updatedPlayerIds}]`,
            );

            const playerDtos = this.gatewayUtils.mapPlayersToDto(currentLobby.players);

            this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
                roomId,
                participants: this.gatewayUtils.mapPlayerDtosToParticipants(playerDtos),
            });

            this.gatewayUtils.broadcastAvailableCharacters(this.server, roomId);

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

            // Mark this as an intentional disconnect
            this.intentionalDisconnects.add(client.id);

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

            this.server.to(data.roomId).emit(WaitingRoomEvent.PlayersChanged, {
                roomId: data.roomId,
                participants: this.gatewayUtils.mapPlayerDtosToParticipants(playerDtos),
            });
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

                this.server.to(data.playerId).emit(WaitingRoomEvent.PlayerKickedNotification, {
                    roomId: data.roomId,
                    playerId: data.playerId,
                });

                this.server.to(data.roomId).emit(WaitingRoomEvent.PlayersChanged, {
                    roomId: data.roomId,
                    participants: this.gatewayUtils.mapPlayerDtosToParticipants(playerDtos),
                });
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

    @SubscribeMessage(WaitingRoomEvent.VerifyAccessCode)
    handleVerifyAccessCode(@ConnectedSocket() client: Socket, @MessageBody() data: VerifyAccessCodeRequestDto): VerifyAccessCodeResponse {
        try {
            this.logger.log(`Verifying access code request from ${client.id} for code ${data.accessCode}`);

            const roomId = data.accessCode;
            const lobby = this.dependencies.sessionRegistry.getSession(roomId);

            if (!lobby) {
                this.logger.log(`Access code ${data.accessCode} is invalid - room not found`);
                return {
                    isValid: false,
                    reason: RoomFailureReason.RoomNotFound,
                };
            }

            const currentPlayerCount = lobby.players.length;
            const hasCapacity = currentPlayerCount < lobby.maxPlayers;

            this.logger.log(`Access code ${data.accessCode} is valid, player count: ${currentPlayerCount}/${lobby.maxPlayers}`);

            return {
                isValid: true,
                roomId,
                playerCount: currentPlayerCount,
                maxPlayers: lobby.maxPlayers,
                hasCapacity,
                reason: !hasCapacity ? RoomFailureReason.RoomFull : undefined,
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error verifying access code: ${errorMessage}`);
            return {
                isValid: false,
                reason: RoomFailureReason.ServerError,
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
        this.logger.log(`Client disconnected from waiting room: ${client.id}`);

        // Check if this was an intentional disconnect
        if (this.intentionalDisconnects.has(client.id)) {
            this.logger.log(`Client ${client.id} intentionally disconnected from waiting room`);
            this.intentionalDisconnects.delete(client.id);
            return;
        }

        const roomId = this.clientRoomMap.get(client.id);
        if (roomId) {
            this.logger.log(`Client ${client.id} disconnected from room ${roomId} - handling as refresh/navigation`);

            const lobby = this.dependencies.sessionRegistry.getSession(roomId);
            if (lobby) {
                const playerIds = lobby.players.map((p) => p.id).join(', ');
                this.logger.log(
                    `Player ${client.id} disconnected from room ${roomId}. ` +
                        `Current player state - players: ${lobby.players.length}/${lobby.maxPlayers}, player IDs: [${playerIds}]`,
                );

                if (client.id === lobby.hostId) {
                    this.logger.log(`Host ${client.id} disconnected from room ${roomId} - closing room`);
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
                    this.logger.log(`Removing player ${client.id} from room ${roomId} due to refresh/navigation`);
                    this.waitingRoomService.removePlayer({ id: client.id });
                    this.clientRoomMap.delete(client.id);

                    const updatedLobby = this.dependencies.sessionRegistry.getSession(roomId);
                    if (!updatedLobby) return;

                    this.gatewayUtils.cleanupGhostPlayers(updatedLobby, this.server, 'disconnect');

                    const playerDtos = this.gatewayUtils.mapPlayersToDto(updatedLobby.players);

                    this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
                        roomId,
                        participants: this.gatewayUtils.mapPlayerDtosToParticipants(playerDtos),
                    });

                    this.gatewayUtils.broadcastAvailableCharacters(this.server, roomId);
                }
            }
        }
    }

    private findSocketById(clientId: string): Socket | undefined {
        const sockets = this.server.sockets.sockets;
        return sockets.get(clientId);
    }
}
