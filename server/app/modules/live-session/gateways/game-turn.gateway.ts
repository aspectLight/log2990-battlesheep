import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade.service';

import { CurrentPlayerChangedEvent, NextPlayerChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { GameTurnEventType } from '@app/modules/live-session/events/event-types';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { GameSocketEvent } from '@common/dtos/game-event.dto';

/**
 * @interface PlayerChangeContext
 * @description Context for player change events
 */
interface PlayerChangeContext {
    readonly channelId: string;
    readonly playerId: string;
}

/**
 * @interface TurnTransitionResult
 * @description Result of a player turn transition operation
 */
interface TurnTransitionResult {
    readonly success: boolean;
    readonly possibleMoves: GridCoordinateDto[];
}

/**
 * @interface CurrentPlayerChangedPayload
 * @description Event payload for current player changed
 */
interface CurrentPlayerChangedPayload {
    readonly channelId: string;
    readonly playerId: string;
    readonly possiblePositions: GridCoordinateDto[];
}

/**
 * @interface NextPlayerChangedPayload
 * @description Event payload for next player changed
 */
interface NextPlayerChangedPayload {
    readonly channelId: string;
    readonly playerId: string;
}

/**
 * @class GameTurnGateway
 * @description Gateway responsible for managing game turn transitions and events
 */
@Injectable()
@WebSocketGateway({
    cors: true,
})
@UsePipes(new ValidationPipe())
export class GameTurnGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(GameTurnGateway.name);
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'game-turn-gateway';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly playerMovementService: PlayerMovementFacadeService,
    ) {}

    onModuleInit(): void {
        try {
            this.setupEventListeners();
            this.logger.log('Game turn event listeners set up successfully');
        } catch (error) {
            this.handleError('Failed to initialize game turn event listeners', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.cleanupEventListeners();
            this.logger.log('Game turn gateway cleaned up successfully');
        } catch (error) {
            this.handleError('Error during game turn gateway cleanup', error);
        }
    }

    afterInit(): void {
        this.logger.log('Game Turn Gateway initialized');
    }

    private setupEventListeners(): void {
        this.setupCurrentPlayerListener();
        this.setupNextPlayerListener();
        this.logger.debug('All event listeners set up for game turn gateway');
    }

    private setupCurrentPlayerListener(): void {
        const currentPlayerSub = this.eventBus.on(
            GameTurnEventType.CurrentPlayerChanged,
            this.handleCurrentPlayerChangedEvent.bind(this),
            this.subscriberId,
        );
        this.eventSubscriptions.add(currentPlayerSub);
    }

    private setupNextPlayerListener(): void {
        const nextPlayerSub = this.eventBus.on(GameTurnEventType.NextPlayerChanged, this.handleNextPlayerChangedEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(nextPlayerSub);
    }

    private handleCurrentPlayerChangedEvent(event: CurrentPlayerChangedEvent): void {
        try {
            this.logger.log(`Received current player change event for channel: ${event.channelId}, player: ${event.playerId}`);
            this.emitCurrentPlayerChanged({ channelId: event.channelId, playerId: event.playerId });
        } catch (error) {
            this.handleError(`Error handling current player changed event for channel ${event.channelId}`, error);
        }
    }

    private handleNextPlayerChangedEvent(event: NextPlayerChangedEvent): void {
        try {
            this.logger.log(`Received next player change event for channel: ${event.channelId}, player: ${event.playerId}`);
            this.emitNextPlayerChanged({ channelId: event.channelId, playerId: event.playerId });
        } catch (error) {
            this.handleError(`Error handling next player changed event for channel ${event.channelId}`, error);
        }
    }

    private emitCurrentPlayerChanged(context: PlayerChangeContext): void {
        try {
            const { channelId, playerId } = context;
            const turnTransition = this.handlePlayerTurnTransition(channelId, playerId);

            if (turnTransition) {
                this.broadcastCurrentPlayerChanged(channelId, playerId, turnTransition.possibleMoves);
                this.logger.log(`Successfully completed turn transition for player ${playerId}`);
            } else {
                this.logger.error(`Failed to handle turn transition for player ${playerId} in channel ${channelId}`);
            }
        } catch (error) {
            this.handleError(`Error emitting current player changed event for channel ${context.channelId}`, error);
        }
    }

    private handlePlayerTurnTransition(channelId: string, playerId: string): TurnTransitionResult | null {
        try {
            const turnTransition = this.playerMovementService.handlePlayerTurnTransition(channelId, playerId);

            if (!turnTransition.success) {
                return null;
            }

            return turnTransition;
        } catch (error) {
            this.handleError(`Error handling turn transition for player ${playerId} in channel ${channelId}`, error);
            return null;
        }
    }

    private broadcastCurrentPlayerChanged(channelId: string, playerId: string, possibleMoves: GridCoordinateDto[]): void {
        try {
            const payload = this.createCurrentPlayerChangedPayload(channelId, playerId, possibleMoves);
            this.emitToChannel(channelId, GameSocketEvent.CurrentPlayerChanged, payload);
            this.logCurrentPlayerChanged(playerId, possibleMoves);
        } catch (error) {
            this.handleError(`Error broadcasting current player changed event for channel ${channelId}`, error);
        }
    }

    private createCurrentPlayerChangedPayload(channelId: string, playerId: string, possibleMoves: GridCoordinateDto[]): CurrentPlayerChangedPayload {
        return {
            channelId,
            playerId,
            possiblePositions: possibleMoves,
        };
    }

    private logCurrentPlayerChanged(playerId: string, possibleMoves: GridCoordinateDto[]): void {
        this.logger.log(`Emitted current player changed with ${possibleMoves.length} possible moves for player ${playerId}`);
    }

    private emitNextPlayerChanged(context: PlayerChangeContext): void {
        try {
            const { channelId, playerId } = context;
            const payload = this.createNextPlayerChangedPayload(channelId, playerId);
            this.emitToChannel(channelId, GameSocketEvent.NextPlayerChanged, payload);
            this.logger.log(`Emitted next player changed event for player ${playerId} in channel ${channelId}`);
        } catch (error) {
            this.handleError(`Error emitting next player changed event for channel ${context.channelId}`, error);
        }
    }

    private createNextPlayerChangedPayload(channelId: string, playerId: string): NextPlayerChangedPayload {
        return {
            channelId,
            playerId,
        };
    }

    private emitToChannel<T>(channelId: string, eventType: string, payload: T): void {
        this.server.to(channelId).emit(eventType, payload);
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
