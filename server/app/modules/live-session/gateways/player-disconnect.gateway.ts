import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment.service';

import { DebugModeChangedEventDto, DebugModeEventType } from '@common/dto/debug-event.dto';
import { PlayerAbandonmentEventDto, PlayerSocketEvent } from '@common/dto/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';

/**
 * @interface ClientMapping
 * @description Parameters for client-to-player-to-channel mapping
 */
interface ClientMapping {
    readonly socketId: string;
    readonly playerId: string;
    readonly channelId: string;
}

/**
 * @interface DisconnectionContext
 * @description Context for player disconnection operations
 */
interface DisconnectionContext {
    readonly socketId: string;
    readonly playerId: string;
    readonly channelId: string;
}

/**
 * @interface AbandonmentAttributes
 * @description Attributes for broadcasting abandonment status
 */
interface AbandonmentAttributes {
    readonly channelId: string;
    readonly playerId: string;
    readonly attributes: Record<Attribute, number>;
    readonly hasAbandoned: boolean;
}

/**
 * @class PlayerDisconnectGateway
 * @description Gateway responsible for handling automatic player disconnections and treating them as abandonment
 */
@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerDisconnectGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerDisconnectGateway.name);

    private readonly playerRoomMap = new Map<string, string>();
    private readonly socketPlayerMap = new Map<string, string>();
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'player-disconnect-gateway';

    constructor(
        private readonly playerAbandonmentService: PlayerAbandonmentService,
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    onModuleInit(): void {
        try {
            this.setupEventListeners();
            this.logger.log('Player disconnect event listeners set up');
        } catch (error) {
            this.handleError('Failed to initialize player disconnect event listeners', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.cleanupEventListeners();
            this.logger.log('Player disconnect gateway cleaned up');
        } catch (error) {
            this.handleError('Error during player disconnect gateway cleanup', error);
        }
    }

    afterInit(): void {
        this.logger.log('Player Disconnect Gateway initialized');
    }

    handleConnection(client: Socket): void {
        try {
            this.logger.log(`Client ${client.id} connected to player disconnect gateway`);
            this.setupClientRoomHandlers(client);
        } catch (error) {
            this.handleError(`Error handling client connection for ${client.id}`, error);
        }
    }

    handleDisconnect(client: Socket): void {
        try {
            this.logger.log(`Client ${client.id} disconnected from player disconnect gateway`);
            this.handleClientDisconnect(client);
        } catch (error) {
            this.handleError(`Error during disconnect handling for client ${client.id}`, error);
        }
    }

    private setupClientRoomHandlers(client: Socket): void {
        client.on('joinRoom', (roomData: { channelId: string; playerId: string }) => {
            try {
                const { channelId, playerId } = roomData;

                if (!channelId || !playerId) {
                    this.logger.warn(`Invalid room join data from client ${client.id}: missing channelId or playerId`);
                    return;
                }

                this.registerClientMappings({ socketId: client.id, playerId, channelId });
                client.join(channelId);
                this.logger.debug(`Client ${client.id} joined room ${channelId} as player ${playerId}`);
            } catch (error) {
                this.handleError(`Error in joinRoom handler for client ${client.id}`, error);
            }
        });
    }

    private registerClientMappings(mapping: ClientMapping): void {
        const { socketId, playerId, channelId } = mapping;
        this.socketPlayerMap.set(socketId, playerId);
        this.playerRoomMap.set(playerId, channelId);
        this.logger.log(`Registered client mappings: Socket ${socketId} -> Player ${playerId} -> Channel ${channelId}`);
    }

    private handleClientDisconnect(client: Socket): void {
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

        this.logger.log(`Found mappings for disconnection: Socket ${client.id} -> Player ${playerId} -> Channel ${channelId}`);
        this.handlePlayerDisconnectionAbandonment({ socketId: client.id, playerId, channelId });
    }

    private handlePlayerDisconnectionAbandonment(context: DisconnectionContext): void {
        const { socketId, playerId, channelId } = context;
        const success = this.playerAbandonmentService.handlePlayerAbandonment(channelId, playerId);

        if (success) {
            this.logger.log(`Successfully processed disconnection as abandonment for player ${playerId} in channel ${channelId}`);
            this.cleanupPlayerMappings({ socketId, playerId });
        } else {
            this.logger.warn(`Failed to process disconnection as abandonment for player ${playerId} in channel ${channelId}`);
        }
    }

    private checkAndDisableDebugMode(channelId: string, playerId: string): void {
        try {
            const session = this.sessionOrchestrator.getSession(channelId);
            if (!session) {
                return;
            }

            if (session.hostId === playerId && session.state.debugModeEnabled) {
                this.logger.log(`Admin ${playerId} disconnected with debug mode enabled. Automatically disabling debug mode.`);

                session.state.debugModeEnabled = false;

                const event: DebugModeChangedEventDto = {
                    channelId,
                    debugModeEnabled: false,
                };

                this.server.to(channelId).emit(DebugModeEventType.DebugModeChanged, event);
                this.logger.log(`Broadcasted automatic debug mode disable to all clients in session ${channelId}`);
            }
        } catch (error) {
            this.handleError(`Error checking and disabling debug mode for session ${channelId}`, error);
        }
    }

    private setupEventListeners(): void {
        const playerAbandonedSub = this.eventBus.on(
            PlayerAbandonmentType.PlayerAbandoned,
            this.handlePlayerAbandonedEvent.bind(this),
            this.subscriberId,
        );
        this.eventSubscriptions.add(playerAbandonedSub);
        this.logger.debug('Subscribed to player abandoned events');
    }

    private handlePlayerAbandonedEvent(event: { playerId: string; channelId: string }): void {
        try {
            this.logger.log(`Received player abandoned event for player ${event.playerId} in channel ${event.channelId}`);

            const player = this.playerAbandonmentService.getAbandonedPlayer(event.channelId, event.playerId);

            if (player) {
                const abandonmentContext: AbandonmentAttributes = {
                    channelId: event.channelId,
                    playerId: event.playerId,
                    attributes: player.attributes,
                    hasAbandoned: player.hasAbandoned,
                };

                this.broadcastAbandonmentAttributes(abandonmentContext);
            } else {
                this.logger.warn(`Could not find abandoned player data for ${event.playerId} in channel ${event.channelId}`);
            }
        } catch (error) {
            this.handleError(`Error handling player abandoned event for ${event.playerId}`, error);
        }
    }

    private cleanupEventListeners(): void {
        try {
            this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
            this.eventSubscriptions.clear();
            this.eventBus.unsubscribeAll(this.subscriberId);
            this.logger.log('Cleaned up all player disconnect event subscriptions');
        } catch (error) {
            this.handleError('Error cleaning up event listeners', error);
        }
    }

    private tryFindAndAbandonPlayerFromActiveSessions(socketId: string): void {
        try {
            const activeSessions = this.sessionOrchestrator.getAllSessions();

            for (const channelId of Object.keys(activeSessions)) {
                const session = activeSessions[channelId];
                if (!session) continue;

                const player = session.participants.find((p) => p.id === socketId);

                if (player) {
                    this.logger.log(`Found player ${player.id} in session ${channelId} via socket ID lookup`);
                    this.handlePlayerDisconnectionAbandonment({ socketId, playerId: player.id, channelId });
                    return;
                }
            }

            this.logger.debug(`No player found with socket ID ${socketId} in any active sessions`);
        } catch (error) {
            this.handleError(`Error finding player in active sessions for socket ${socketId}`, error);
        }
    }

    private cleanupPlayerMappings(params: { socketId: string; playerId: string }): void {
        const { socketId, playerId } = params;
        this.socketPlayerMap.delete(socketId);
        this.playerRoomMap.delete(playerId);
        this.logger.debug(`Cleaned up mappings for socket ${socketId} and player ${playerId}`);
    }

    private broadcastAbandonmentAttributes(attributes: AbandonmentAttributes): void {
        try {
            const eventPayload = this.createAbandonmentEventDto(attributes);
            this.server.to(attributes.channelId).emit(PlayerSocketEvent.AbandonmentUpdated, eventPayload);
            this.logger.log(`Broadcast abandonment attributes for player ${attributes.playerId} in channel ${attributes.channelId}`);
        } catch (error) {
            this.handleError(`Error broadcasting abandonment attributes for player ${attributes.playerId}`, error);
        }
    }

    private createAbandonmentEventDto(attributes: AbandonmentAttributes): PlayerAbandonmentEventDto {
        const { playerId, channelId, attributes: playerAttributes, hasAbandoned } = attributes;
        return {
            playerId,
            channelId,
            attributes: playerAttributes,
            hasAbandoned,
        };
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
