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

import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { KickPlayerRequestDto, LeaveRoomRequestDto, PlayerKickedResponseDto, WaitingRoomEvent } from '@common/dto/room-event.dto';

/**
 * @interface KickPlayerResult
 * @description Result of kicking a player
 */
interface KickPlayerResult {
    readonly success: boolean;
    readonly playerId: string;
    readonly errorMessage?: string;
}

/**
 * @class RoomManagementGateway
 * @description Gateway responsible for managing room participants (leaving, kicking, disconnections)
 */
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class RoomManagementGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(RoomManagementGateway.name);

    constructor(
        private readonly dependencies: SessionDependencies,
        private readonly waitingRoomService: WaitingRoomService,
        private readonly gatewayServices: GatewayServicesConfig,
    ) {}

    @SubscribeMessage(WaitingRoomEvent.LeaveRoom)
    handleLeaveSession(@ConnectedSocket() client: Socket, @MessageBody() data: LeaveRoomRequestDto): void {
        try {
            this.logger.log(`Leave session request from ${data.playerId} for session ${data.roomId}`);

            this.gatewayServices.clientRoomMapping.markIntentionalDisconnect(client.id);

            const lobby = this.dependencies.sessionRegistry.getSession(data.roomId);
            if (!lobby) return;

            if (lobby.hostId === data.playerId) {
                return;
            }

            const removed = this.waitingRoomService.removePlayer({ id: data.playerId });
            if (!removed) return;

            client.leave(data.roomId);
            this.gatewayServices.clientRoomMapping.removeClientRoomMapping(data.playerId);

            this.broadcastUpdatedParticipants(data.roomId);
        } catch (error) {
            this.handleError('Error leaving session', error);
        }
    }

    @SubscribeMessage(WaitingRoomEvent.KickPlayer)
    handleKickPlayer(@ConnectedSocket() client: Socket, @MessageBody() data: KickPlayerRequestDto): PlayerKickedResponseDto {
        try {
            const adminId = client.id;
            this.logger.log(`Kick player request from ${adminId} for player ${data.playerId} in session ${data.roomId}`);

            const kickResult = this.processKickPlayer(adminId, data);
            return {
                success: kickResult.success,
                playerId: kickResult.playerId,
            };
        } catch (error) {
            this.handleError('Error kicking player', error);
            return {
                success: false,
                playerId: data.playerId,
            };
        }
    }

    afterInit(): void {
        this.logger.log('Room Management Gateway initialized');
    }

    handleConnection(client: Socket): void {
        this.logger.log(`Client connected to room management: ${client.id}`);
    }

    handleDisconnect(client: Socket): void {
        try {
            this.logger.log(`Client disconnected from room management: ${client.id}`);

            if (this.gatewayServices.clientRoomMapping.isIntentionalDisconnect(client.id)) {
                this.logger.log(`Client ${client.id} intentionally disconnected`);
                return;
            }

            const roomId = this.gatewayServices.clientRoomMapping.getClientRoom(client.id);
            if (roomId) {
                this.handleClientDisconnect(client.id, roomId);
            } else {
                this.logger.debug(`No room mapping found for client ${client.id}`);
            }
        } catch (error) {
            this.handleError(`Error handling disconnect for client ${client.id}`, error);
        }
    }

    private processKickPlayer(adminId: string, data: KickPlayerRequestDto): KickPlayerResult {
        const { playerId, roomId } = data;

        const lobby = this.dependencies.sessionRegistry.getSession(roomId);
        if (!lobby) {
            return {
                success: false,
                playerId,
            };
        }

        if (lobby.hostId !== adminId) {
            return {
                success: false,
                playerId,
            };
        }

        const isAdminLeaving = playerId === adminId;

        if (isAdminLeaving) {
            this.server.to(roomId).emit(WaitingRoomEvent.AdminLeftNotification, {
                roomId,
            });

            const playersToDisconnect = lobby.players.filter((p) => p.id !== adminId);
            playersToDisconnect.forEach((p) => {
                const socket = this.findSocketById(p.id);
                if (socket) {
                    socket.leave(roomId);
                    this.gatewayServices.clientRoomMapping.removeClientRoomMapping(p.id);
                    this.waitingRoomService.removePlayer({ id: p.id });
                }
            });

            this.waitingRoomService.removePlayer({ id: adminId });
            const adminSocket = this.findSocketById(adminId);
            if (adminSocket) {
                adminSocket.leave(roomId);
            }
            this.gatewayServices.clientRoomMapping.removeClientRoomMapping(adminId);
        } else {
            const removed = this.waitingRoomService.removePlayer({ id: playerId });
            if (!removed) {
                return {
                    success: false,
                    playerId,
                };
            }

            const playerSocket = this.findSocketById(playerId);
            if (playerSocket) {
                playerSocket.leave(roomId);
            }
            this.gatewayServices.clientRoomMapping.removeClientRoomMapping(playerId);

            this.server.to(playerId).emit(WaitingRoomEvent.PlayerKickedNotification, {
                roomId,
                playerId,
            });

            this.broadcastUpdatedParticipants(roomId);
        }

        return {
            success: true,
            playerId,
        };
    }

    private handleClientDisconnect(clientId: string, roomId: string): void {
        this.logger.log(`Client ${clientId} disconnected from room ${roomId} - handling as refresh/navigation`);

        const lobby = this.dependencies.sessionRegistry.getSession(roomId);
        if (!lobby) return;

        if (lobby.isInLiveMode) {
            this.logger.log(`Room ${roomId} is in live mode, skipping waiting room disconnect logic for ${clientId}`);
            this.gatewayServices.clientRoomMapping.removeClientRoomMapping(clientId);
            return;
        }

        const playerIds = lobby.players.map((p) => p.id).join(', ');
        this.logger.log(
            `Player ${clientId} disconnected from room ${roomId}. ` +
                `Current player state - players: ${lobby.players.length}/${lobby.maxPlayers}, player IDs: [${playerIds}]`,
        );

        if (clientId === lobby.hostId) {
            this.logger.log(`Host ${clientId} disconnected from room ${roomId} - closing room`);
            this.server.to(roomId).emit(WaitingRoomEvent.AdminLeftNotification, {
                roomId,
            });

            const playersToDisconnect = lobby.players.filter((p) => p.id !== clientId);
            playersToDisconnect.forEach((p) => {
                const socket = this.findSocketById(p.id);
                if (socket) {
                    socket.leave(roomId);
                    this.gatewayServices.clientRoomMapping.removeClientRoomMapping(p.id);
                    this.waitingRoomService.removePlayer({ id: p.id });
                }
            });

            this.waitingRoomService.removePlayer({ id: clientId });
        } else {
            this.logger.log(`Removing player ${clientId} from room ${roomId} due to refresh/navigation`);
            this.waitingRoomService.removePlayer({ id: clientId });
            this.gatewayServices.clientRoomMapping.removeClientRoomMapping(clientId);

            this.broadcastUpdatedParticipants(roomId);
        }
    }

    private broadcastUpdatedParticipants(roomId: string): void {
        const updatedLobby = this.dependencies.sessionRegistry.getSession(roomId);
        if (!updatedLobby) return;

        this.gatewayServices.playerCleanup.cleanupGhostPlayers(updatedLobby, this.server, 'disconnect');

        const playerDtos = this.gatewayServices.playerDtoMapper.mapPlayersToDto(updatedLobby.players);

        this.server.to(roomId).emit(WaitingRoomEvent.PlayersChanged, {
            roomId,
            participants: this.gatewayServices.playerDtoMapper.mapPlayerDtosToParticipants(playerDtos),
        });

        this.gatewayServices.lobbyBroadcast.broadcastAvailableCharacters(this.server, roomId);
    }

    private findSocketById(clientId: string): Socket | undefined {
        const sockets = this.server.sockets.sockets;
        return sockets.get(clientId);
    }

    private handleError(message: string, error: unknown): void {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`${message}: ${errorMessage}`);

        if (error instanceof Error && error.stack) {
            this.logger.error(error.stack);
        } else {
            this.logger.error('No stack trace available');
        }
    }
}
