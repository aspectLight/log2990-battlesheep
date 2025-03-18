import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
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
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { KickPlayerRequestDto, LeaveRoomRequestDto, PlayerKickedResponseDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';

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
export class RoomManagementGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(RoomManagementGateway.name);

    constructor(
        @Inject(SessionRegistryService) private readonly sessionRegistry: SessionRegistryService,
        @Inject(WaitingRoomService) private readonly waitingRoomService: WaitingRoomService,
        @Inject(GatewayServicesConfig) private readonly gatewayServices: GatewayServicesConfig,
    ) {}

    onModuleInit(): void {
        try {
            this.logger.log('Room Management Gateway initializing');
        } catch (error) {
            this.handleError('Error during Room Management Gateway initialization', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.logger.log('Room Management Gateway shutting down');
        } catch (error) {
            this.handleError('Error during Room Management Gateway cleanup', error);
        }
    }

    @SubscribeMessage(WaitingRoomEvent.LeaveRoom)
    handleLeaveSession(@ConnectedSocket() client: Socket, @MessageBody() data: LeaveRoomRequestDto): void {
        try {
            this.logger.log(`Leave session request from ${data.playerId} for session ${data.roomId}`);

            this.gatewayServices.clientRoomMapping.markIntentionalDisconnect(client.id);

            const lobby = this.sessionRegistry.getSession(data.roomId);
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

        const validationResult = this.validateKickOperation(adminId, roomId);
        if (!validationResult.valid) {
            return {
                success: false,
                playerId,
            };
        }

        const kickSuccess = this.executeKickOperation(adminId, playerId, roomId);

        return {
            success: kickSuccess,
            playerId,
        };
    }

    private executeKickOperation(adminId: string, playerId: string, roomId: string): boolean {
        const isAdminLeaving = playerId === adminId;

        if (isAdminLeaving) {
            this.handleAdminLeaving(adminId, roomId);
            return true;
        }

        return this.handlePlayerKick(playerId, roomId);
    }

    private validateKickOperation(adminId: string, roomId: string): { valid: boolean; lobby?: unknown } {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) {
            return { valid: false };
        }

        if (lobby.hostId !== adminId) {
            return { valid: false };
        }

        return { valid: true, lobby };
    }

    private handleAdminLeaving(adminId: string, roomId: string): void {
        this.server.to(roomId).emit(WaitingRoomEvent.AdminLeftNotification, {
            roomId,
        });

        const lobby = this.sessionRegistry.getSession(roomId);

        const playersToDisconnect = lobby.players.filter((p) => p.id !== adminId);
        this.disconnectPlayers(playersToDisconnect, roomId);

        this.waitingRoomService.removePlayer({ id: adminId });
        const adminSocket = this.findSocketById(adminId);
        if (adminSocket) {
            adminSocket.leave(roomId);
        }
        this.gatewayServices.clientRoomMapping.removeClientRoomMapping(adminId);
    }

    private disconnectPlayers(players: { id: string }[], roomId: string): void {
        players.forEach((player) => {
            this.disconnectSinglePlayer(player.id, roomId);
        });
    }

    private disconnectSinglePlayer(playerId: string, roomId: string): void {
        const socket = this.findSocketById(playerId);
        if (socket) {
            socket.leave(roomId);
            this.gatewayServices.clientRoomMapping.removeClientRoomMapping(playerId);
            this.waitingRoomService.removePlayer({ id: playerId });
        }
    }

    private handlePlayerKick(playerId: string, roomId: string): boolean {
        const removed = this.waitingRoomService.removePlayer({ id: playerId });
        if (!removed) {
            return false;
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
        return true;
    }

    private handleClientDisconnect(clientId: string, roomId: string): void {
        this.logger.log(`Client ${clientId} disconnected from room ${roomId} - handling as refresh/navigation`);

        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) return;

        if (lobby.isInLiveMode) {
            this.handleLiveModeLobbyDisconnect(clientId, roomId);
            return;
        }

        this.logLobbyPlayerState(clientId, roomId, lobby);

        if (clientId === lobby.hostId) {
            this.handleHostDisconnect(clientId, roomId, lobby);
        } else {
            this.handlePlayerDisconnect(clientId, roomId);
        }
    }

    private handleLiveModeLobbyDisconnect(clientId: string, roomId: string): void {
        this.logger.log(`Room ${roomId} is in live mode, skipping waiting room disconnect logic for ${clientId}`);
        this.gatewayServices.clientRoomMapping.removeClientRoomMapping(clientId);
    }

    private logLobbyPlayerState(clientId: string, roomId: string, lobby: { players: { id: string }[]; maxPlayers: number }): void {
        const playerIds = lobby.players.map((p) => p.id).join(', ');
        this.logger.log(
            `Player ${clientId} disconnected from room ${roomId}. ` +
                `Current player state - players: ${lobby.players.length}/${lobby.maxPlayers}, player IDs: [${playerIds}]`,
        );
    }

    private handleHostDisconnect(clientId: string, roomId: string, lobby: { players: { id: string }[] }): void {
        this.logger.log(`Host ${clientId} disconnected from room ${roomId} - closing room`);
        this.server.to(roomId).emit(WaitingRoomEvent.AdminLeftNotification, {
            roomId,
        });

        const playersToDisconnect = lobby.players.filter((p) => p.id !== clientId);
        this.disconnectPlayers(playersToDisconnect, roomId);

        this.waitingRoomService.removePlayer({ id: clientId });
    }

    private handlePlayerDisconnect(clientId: string, roomId: string): void {
        this.logger.log(`Removing player ${clientId} from room ${roomId} due to refresh/navigation`);
        this.waitingRoomService.removePlayer({ id: clientId });
        this.gatewayServices.clientRoomMapping.removeClientRoomMapping(clientId);

        this.broadcastUpdatedParticipants(roomId);
    }

    private broadcastUpdatedParticipants(roomId: string): void {
        const updatedLobby = this.sessionRegistry.getSession(roomId);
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
