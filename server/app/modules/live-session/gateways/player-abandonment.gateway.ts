import { PlayerAbandonmentEventDto } from '@common/dto/live-session/events/player.event.dto';
import { PlayerSocketEvent } from '@common/dto/live-session/player.event-type';
import { PlayerAbandonmentRequestDto } from '@common/dto/live-session/requests/player-action.request.dto';

import { PlayerAbandonmentType } from '@app/modules/live-session/events/types/player.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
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

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerAbandonmentGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerAbandonmentGateway.name);

    private readonly playerRoomMap = new Map<string, string>();
    private readonly socketPlayerMap = new Map<string, string>();
    private readonly eventSubscriptions = new Set<{ unsubscribe: () => void }>();

    constructor(
        private readonly playerAbandonmentService: PlayerAbandonmentService,
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    /**
     * Handle a player abandoning the game
     */
    @SubscribeMessage(PlayerSocketEvent.Abandon)
    handlePlayerAbandon(@ConnectedSocket() client: Socket, @MessageBody() abandonmentRequest: PlayerAbandonmentRequestDto): boolean {
        this.logger.log(`Received abandon request for player: ${abandonmentRequest.playerId} in channel: ${abandonmentRequest.channelId}`);

        const { playerId, channelId } = abandonmentRequest;

        try {
            if (!channelId) {
                this.logger.warn(`Missing channel ID for abandonment request from player ${playerId}`);
                return false;
            }

            this.logger.log(`Processing abandonment for player ${playerId} in channel ${channelId}`);
            return this.processAbandonment(client, playerId, channelId);
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Error processing abandonment: ${errorMessage}`, error instanceof Error ? error.stack : '');
            return false;
        }
    }

    onModuleInit(): void {
        const playerAbandonedSub = this.eventBus.on(
            PlayerAbandonmentType.PlayerAbandoned,
            (event) => {
                this.logger.log(`Received player abandoned event for player ${event.playerId} in channel ${event.channelId}`);
                const player = this.playerAbandonmentService.getAbandonedPlayer(event.channelId, event.playerId);
                if (player) {
                    this.broadcastAbandonmentAttributes(event.channelId, event.playerId, player.attributes, player.hasAbandoned);
                }
            },
            'player-abandonment-gateway',
        );
        this.eventSubscriptions.add(playerAbandonedSub);
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    afterInit(): void {
        this.logger.log('Player Abandonment Gateway initialized');
    }

    /**
     * Handles new client connections
     */
    handleConnection(client: Socket): void {
        this.logger.log(`Client ${client.id} connected to player abandonment gateway`);

        client.on('joinRoom', (roomData: { channelId: string; playerId: string }) => {
            const { channelId, playerId } = roomData;

            this.socketPlayerMap.set(client.id, playerId);
            this.playerRoomMap.set(playerId, channelId);

            this.logger.log(`Registered mappings: Socket ${client.id} -> Player ${playerId} -> Channel ${channelId}`);

            client.join(channelId);
        });
    }

    /**
     * Handles client disconnections
     * Automatically marks players as abandoned when they disconnect unexpectedly
     * This is called when user refreshes, closes tab/browser, or navigates away
     */
    handleDisconnect(client: Socket): void {
        this.logger.log(`Client ${client.id} disconnected from player abandonment gateway`);

        try {
            const playerId = this.socketPlayerMap.get(client.id);

            if (!playerId) {
                this.logger.debug(`No player mapping found for socket ${client.id}, checking active sessions`);
                return this.tryFindAndAbandonPlayerFromActiveSessions(client.id);
            }

            const channelId = this.playerRoomMap.get(playerId);

            if (!channelId) {
                this.logger.warn(`No channel found for player ${playerId} (socket ${client.id})`);
                return;
            }

            this.logger.log(`Found mappings: Socket ${client.id} -> Player ${playerId} -> Channel ${channelId}`);

            const success = this.playerAbandonmentService.handlePlayerAbandonment(channelId, playerId);

            if (success) {
                this.logger.log(`Successfully processed disconnection as abandonment for player ${playerId} in channel ${channelId}`);

                this.socketPlayerMap.delete(client.id);
                this.playerRoomMap.delete(playerId);
            } else {
                this.logger.warn(`Failed to process disconnection as abandonment for player ${playerId} in channel ${channelId}`);
            }
        } catch (error) {
            this.logger.error(`Error during disconnect handling: ${error}`);
        }
    }

    /**
     * Fallback method to find player in active sessions by socket ID
     * @param socketId The socket ID to find
     */
    private tryFindAndAbandonPlayerFromActiveSessions(socketId: string): void {
        try {
            const activeSessions = this.sessionOrchestrator.getAllSessions();

            for (const channelId of Object.keys(activeSessions)) {
                const session = activeSessions[channelId];
                if (!session) continue;

                const player = session.participants.find((p) => p.id === socketId);

                if (player) {
                    this.logger.log(`Found player ${player.id} in session ${channelId} via socket ID lookup`);
                    const success = this.playerAbandonmentService.handlePlayerAbandonment(channelId, player.id);

                    if (success) {
                        this.logger.log(`Successfully processed disconnect abandonment for player ${player.id} in channel ${channelId}`);
                    }

                    return;
                }
            }

            this.logger.debug(`No player found with socket ID ${socketId} in any active sessions`);
        } catch (error) {
            this.logger.error(`Error finding player in active sessions: ${error}`);
        }
    }

    /**
     * Clean up all event subscriptions
     */
    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();

        this.eventBus.unsubscribeAll('player-abandonment-gateway');
        this.logger.log('Cleaned up all event subscriptions');
    }

    /**
     * Process player abandonment after validation
     */
    private processAbandonment(client: Socket, playerId: string, channelId: string): boolean {
        const success = this.playerAbandonmentService.handlePlayerAbandonment(channelId, playerId);

        if (!success) {
            this.logger.warn(`Failed to abandon player ${playerId} in channel ${channelId}`);
            return false;
        }

        this.cleanupPlayerMappings(playerId);
        client.leave(channelId);

        return true;
    }

    /**
     * Find the channel a player belongs to
     */
    private findPlayerChannel(playerId: string, client: Socket): string | undefined {
        let channelId = this.playerRoomMap.get(playerId);

        if (!channelId) {
            channelId = this.findChannelFromSocketRooms(client);
        }

        if (!channelId) {
            this.logger.warn(`Cannot abandon player ${playerId}: Not in any game room`);
        }

        return channelId;
    }

    /**
     * Find a channel ID from socket rooms
     */
    private findChannelFromSocketRooms(client: Socket): string | undefined {
        for (const room of client.rooms.values()) {
            if (room !== client.id) {
                return room;
            }
        }
        return undefined;
    }

    /**
     * Clean up player mappings
     */
    private cleanupPlayerMappings(playerId: string): void {
        for (const [socketId, mappedPlayerId] of this.socketPlayerMap.entries()) {
            if (mappedPlayerId === playerId) {
                this.socketPlayerMap.delete(socketId);
            }
        }
        this.playerRoomMap.delete(playerId);
    }

    /**
     * Broadcasts attributes update to all clients in the channel when a player abandons
     */
    private broadcastAbandonmentAttributes(channelId: string, playerId: string, attributes: Record<Attribute, number>, hasAbandoned: boolean): void {
        const eventPayload: PlayerAbandonmentEventDto = {
            playerId,
            channelId,
            attributes,
            hasAbandoned,
        };

        this.server.to(channelId).emit(PlayerSocketEvent.AbandonmentUpdated, eventPayload);
        this.logger.log(`Broadcast abandonment attributes for player ${playerId} in channel ${channelId}`);
    }
}
