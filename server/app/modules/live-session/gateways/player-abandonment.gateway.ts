import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment.service';

import { DebugModeEventType } from '@common/dtos/debug-event.dto';

import { PlayerAbandonmentEventDto, PlayerAbandonmentRequestDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';

/**
 * @interface PlayerAbandonmentContext
 * @description Context for player abandonment operations
 */
interface PlayerAbandonmentContext {
    readonly playerId: string;
    readonly channelId: string;
    readonly client: Socket;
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
 * @interface ValidationResult
 * @description Result of validating an abandonment request
 */
interface ValidationResult {
    readonly isValid: boolean;
    readonly message?: string;
}

/**
 * @interface PlayerAbandonedEvent
 * @description Event emitted when a player abandons the game
 */
interface PlayerAbandonedEvent {
    readonly playerId: string;
    readonly channelId: string;
}

/**
 * @interface GameSession
 * @description Represents an active game session with debug mode state
 */
interface GameSession {
    readonly hostId: string;
    readonly state: {
        debugModeEnabled: boolean;
    };
}

/**
 * @interface DebugModeEvent
 * @description Event payload for debug mode changes
 */
interface DebugModeEvent {
    readonly channelId: string;
    readonly debugModeEnabled: boolean;
}

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerAbandonmentGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerAbandonmentGateway.name);

    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'player-abandonment-gateway';

    constructor(
        private readonly playerAbandonmentService: PlayerAbandonmentService,
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    @SubscribeMessage(PlayerSocketEvent.Abandon)
    handlePlayerAbandon(@ConnectedSocket() client: Socket, @MessageBody() abandonmentRequest: PlayerAbandonmentRequestDto): boolean {
        try {
            this.logAbandonmentRequest(abandonmentRequest);

            const validationResult = this.validateAbandonmentRequest(abandonmentRequest);
            if (!validationResult.isValid) {
                this.logger.warn(`Invalid abandonment request: ${validationResult.message}`);
                return false;
            }

            const { playerId, channelId } = abandonmentRequest;
            return this.processVoluntaryAbandonment({ playerId, channelId, client });
        } catch (error) {
            this.handleError('Error processing voluntary abandonment request', error);
            return false;
        }
    }

    onModuleInit(): void {
        try {
            this.setupEventListeners();
            this.logger.log('Player abandonment event listeners set up');
        } catch (error) {
            this.handleError('Failed to initialize player abandonment event listeners', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.cleanupEventListeners();
            this.logger.log('Player abandonment gateway cleaned up');
        } catch (error) {
            this.handleError('Error during player abandonment gateway cleanup', error);
        }
    }

    afterInit(): void {
        this.logger.log('Player Abandonment Gateway initialized');
    }

    private logAbandonmentRequest(request: PlayerAbandonmentRequestDto): void {
        this.logger.log(`Received voluntary abandon request for player: ${request.playerId} in channel: ${request.channelId}`);
    }

    private validateAbandonmentRequest(request: PlayerAbandonmentRequestDto): ValidationResult {
        const { playerId, channelId } = request;

        if (!playerId) {
            return { isValid: false, message: 'Missing playerId' };
        }

        if (!channelId) {
            return { isValid: false, message: 'Missing channelId' };
        }

        return { isValid: true };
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

    private handlePlayerAbandonedEvent(event: PlayerAbandonedEvent): void {
        try {
            this.logger.log(`Received player abandoned event for player ${event.playerId} in channel ${event.channelId}`);

            const abandonmentContext = this.getPlayerAbandonmentData(event.channelId, event.playerId);

            if (abandonmentContext) {
                this.broadcastAbandonmentAttributes(abandonmentContext);
            } else {
                this.logger.warn(`Could not find abandoned player data for ${event.playerId} in channel ${event.channelId}`);
            }
        } catch (error) {
            this.handleError(`Error handling player abandoned event for ${event.playerId}`, error);
        }
    }

    private getPlayerAbandonmentData(channelId: string, playerId: string): AbandonmentAttributes | null {
        try {
            const player = this.playerAbandonmentService.getAbandonedPlayer(channelId, playerId);

            if (!player) {
                return null;
            }

            return this.createAbandonmentAttributes(channelId, playerId, player);
        } catch (error) {
            this.handleError(`Error retrieving abandonment data for player ${playerId} in channel ${channelId}`, error);
            return null;
        }
    }

    private createAbandonmentAttributes(
        channelId: string,
        playerId: string,
        player: { attributes: Record<Attribute, number>; hasAbandoned: boolean },
    ): AbandonmentAttributes {
        return {
            channelId,
            playerId,
            attributes: player.attributes,
            hasAbandoned: player.hasAbandoned,
        };
    }

    private cleanupEventListeners(): void {
        try {
            this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
            this.eventSubscriptions.clear();
            this.eventBus.unsubscribeAll(this.subscriberId);
            this.logger.log('Cleaned up all player abandonment event subscriptions');
        } catch (error) {
            this.handleError('Error cleaning up event listeners', error);
        }
    }

    private processVoluntaryAbandonment(context: PlayerAbandonmentContext): boolean {
        try {
            const { playerId, channelId, client } = context;

            this.logger.log(`Processing voluntary abandonment for player ${playerId} in channel ${channelId}`);
            this.checkAndDisableDebugMode(channelId, playerId);

            if (!this.executeAbandonmentProcess(channelId, playerId)) {
                return false;
            }

            this.disconnectPlayerFromChannel(client, channelId);
            return true;
        } catch (error) {
            this.handleError(`Error processing voluntary abandonment for player ${context.playerId}`, error);
            return false;
        }
    }

    private executeAbandonmentProcess(channelId: string, playerId: string): boolean {
        const success = this.playerAbandonmentService.handlePlayerAbandonment(channelId, playerId);

        if (!success) {
            this.logger.warn(`Failed to process voluntary abandonment for player ${playerId} in channel ${channelId}`);
            return false;
        }

        return true;
    }

    private disconnectPlayerFromChannel(client: Socket, channelId: string): void {
        client.leave(channelId);
        this.logger.log(`Player ${client.id} disconnected from channel ${channelId} due to abandonment`);
    }

    private broadcastAbandonmentAttributes(attributes: AbandonmentAttributes): void {
        try {
            const eventPayload = this.createAbandonmentEventDto(attributes);
            this.emitToChannel(attributes.channelId, PlayerSocketEvent.AbandonmentUpdated, eventPayload);
            this.logAbandonmentBroadcast(attributes);
        } catch (error) {
            this.handleError(`Error broadcasting abandonment attributes for player ${attributes.playerId}`, error);
        }
    }

    private emitToChannel<T>(channelId: string, eventType: string, payload: T): void {
        this.server.to(channelId).emit(eventType, payload);
    }

    private logAbandonmentBroadcast(attributes: AbandonmentAttributes): void {
        this.logger.log(`Broadcast abandonment attributes for player ${attributes.playerId} in channel ${attributes.channelId}`);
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

    private checkAndDisableDebugMode(channelId: string, playerId: string): void {
        try {
            const session = this.getGameSession(channelId);
            if (!session) {
                return;
            }

            if (this.shouldDisableDebugMode(session, playerId)) {
                this.disableAndBroadcastDebugMode(channelId);
            }
        } catch (error) {
            this.handleError(`Error checking and disabling debug mode for session ${channelId}`, error);
        }
    }

    private getGameSession(channelId: string): GameSession | null {
        return this.sessionOrchestrator.getSession(channelId);
    }

    private shouldDisableDebugMode(session: GameSession, playerId: string): boolean {
        return session.hostId === playerId && session.state.debugModeEnabled;
    }

    private disableAndBroadcastDebugMode(channelId: string): void {
        try {
            const session = this.getGameSession(channelId);
            if (!session) {
                return;
            }
            this.updateDebugModeState(session, false);
            this.broadcastDebugModeChange(channelId, false);
        } catch (error) {
            this.handleError(`Error disabling and broadcasting debug mode for session ${channelId}`, error);
        }
    }

    private updateDebugModeState(session: GameSession, enabled: boolean): void {
        session.state.debugModeEnabled = enabled;
    }

    private broadcastDebugModeChange(channelId: string, enabled: boolean): void {
        const event: DebugModeEvent = {
            channelId,
            debugModeEnabled: enabled,
        };

        this.emitToChannel(channelId, DebugModeEventType.DebugModeChanged, event);
        this.logger.log(`Broadcasted automatic debug mode disable to all clients in session ${channelId}`);
    }
}
