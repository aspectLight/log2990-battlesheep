import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';

import { PlayerAttributesUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { PlayerAttributeUpdatedEventDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';

/**
 * @interface AttributeUpdateContext
 * @description Context for player attribute update events
 */
interface AttributeUpdateContext {
    readonly channelId: string;
    readonly playerId: string;
    readonly attributeType: Attribute;
    readonly newValue: number;
}

/**
 * @class PlayerAttributeGateway
 * @description Gateway responsible for handling player attribute updates
 */
@Injectable()
@WebSocketGateway({
    cors: true,
})
@UsePipes(new ValidationPipe())
export class PlayerAttributeGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(PlayerAttributeGateway.name);
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'player-attribute-gateway';

    constructor(private readonly eventBus: EventBusService) {}

    onModuleInit(): void {
        try {
            this.setupEventListeners();
            this.logger.log('Player attribute event listeners set up successfully');
        } catch (error) {
            this.handleError('Failed to initialize player attribute event listeners', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.cleanupEventListeners();
            this.logger.log('Player attribute gateway cleaned up successfully');
        } catch (error) {
            this.handleError('Error during player attribute gateway cleanup', error);
        }
    }

    afterInit(): void {
        this.logger.log('Player Attribute Gateway initialized');
    }

    private setupEventListeners(): void {
        try {
            const attributeUpdatedSub = this.eventBus.on(
                PlayerEventType.AttributeUpdated,
                this.handleAttributeUpdateEvent.bind(this),
                this.subscriberId,
            );
            this.eventSubscriptions.add(attributeUpdatedSub);
            this.logger.debug('Successfully subscribed to player attribute update events');
        } catch (error) {
            this.handleError('Error setting up event listeners', error);
        }
    }

    private handleAttributeUpdateEvent(event: PlayerAttributesUpdatedEvent): void {
        try {
            this.logger.debug(
                `Handling attribute update for player ${event.playerId} in channel ${event.channelId}: ${event.attributeType} -> ${event.newValue}`,
            );

            this.broadcastAttributeUpdate({
                channelId: event.channelId,
                playerId: event.playerId,
                attributeType: event.attributeType,
                newValue: event.newValue,
            });
        } catch (error) {
            this.handleError(`Error handling attribute update event for player ${event.playerId}`, error);
        }
    }

    private broadcastAttributeUpdate(context: AttributeUpdateContext): void {
        try {
            const { channelId, playerId, attributeType, newValue } = context;

            const dto: PlayerAttributeUpdatedEventDto = {
                channelId,
                playerId,
                attributeType,
                newValue,
            };

            this.server.to(channelId).emit(PlayerSocketEvent.AttributeUpdated, dto);
            this.logger.debug(`Broadcasted attribute update: ${attributeType}=${newValue} for player ${playerId} in channel ${channelId}`);
        } catch (error) {
            this.handleError(`Error broadcasting attribute update for player ${context.playerId}`, error);
        }
    }

    private cleanupEventListeners(): void {
        try {
            this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
            this.eventSubscriptions.clear();
            this.eventBus.unsubscribeAll(this.subscriberId);
            this.logger.log('Cleaned up all event subscriptions');
        } catch (error) {
            this.handleError('Error cleaning up event listeners', error);
        }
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
