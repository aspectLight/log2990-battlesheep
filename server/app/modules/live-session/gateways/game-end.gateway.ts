import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition.service';

import { PlayerAbandonedEvent } from '@app/modules/live-session/events/event-payloads';
import { GameStateEventType, PlayerAbandonmentType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { GameEndedEventDto, GameEndReason, GameSocketEvent } from '@common/dtos/game-event.dto';

/**
 * @interface GameEndContext
 * @description Context for game end events
 */
interface GameEndContext {
    readonly channelId: string;
    readonly winnerId: string;
    readonly reason: GameEndReason;
}

/**
 * @interface GameEndedEvent
 * @description Event emitted when a game has ended
 */
interface GameEndedEvent {
    readonly channelId: string;
}

/**
 * @interface GameSessionParticipant
 * @description Represents a participant in a game session
 */
interface GameSessionParticipant {
    readonly id: string;
    readonly hasAbandoned: boolean;
}

/**
 * @interface GameSession
 * @description Represents an active game session
 */
interface GameSession {
    readonly participants: GameSessionParticipant[];
}

/**
 * @interface SocketCleanupResult
 * @description Result of socket cleanup operation
 */
interface SocketCleanupResult {
    readonly success: boolean;
    readonly error?: Error;
}

/**
 * @class GameEndGateway
 * @description Gateway responsible for managing game endings and cleanup
 */
@Injectable()
@WebSocketGateway({
    cors: true,
})
@UsePipes(new ValidationPipe())
export class GameEndGateway implements OnGatewayInit, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(GameEndGateway.name);
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly activeRooms = new Set<string>();
    private readonly subscriberId = 'game-end-gateway';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly sessionTransitionService: SessionTransitionService,
    ) {}

    onModuleInit(): void {
        try {
            this.setupEventListeners();
            this.logger.log('Game end event listeners set up successfully');
        } catch (error) {
            this.handleError('Failed to initialize game end event listeners', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.cleanupEventListeners();
            this.cleanupAllRooms();
            this.logger.log('Game end gateway cleaned up successfully');
        } catch (error) {
            this.handleError('Error during game end gateway cleanup', error);
        }
    }

    afterInit(): void {
        this.logger.log('Game End Gateway initialized');
    }

    handleGameEndByCombat(context: GameEndContext): void {
        try {
            const { channelId, winnerId } = context;
            this.logger.log(`Game ending by combat domination - player ${winnerId} won in session ${channelId}`);

            this.emitGameEnded({
                channelId,
                winnerId,
                reason: GameEndReason.CombatDomination,
            });

            this.notifyGameEnded(channelId);
        } catch (error) {
            this.handleError(`Error handling game end by combat for session ${context.channelId}`, error);
        }
    }

    private setupEventListeners(): void {
        this.setupPlayerAbandonedListener();
        this.setupGameEndedListener();
        this.logger.debug('All event listeners set up for game end gateway');
    }

    private setupPlayerAbandonedListener(): void {
        const playerAbandonedSub = this.eventBus.on(
            PlayerAbandonmentType.PlayerAbandoned,
            this.handlePlayerAbandonedEvent.bind(this),
            this.subscriberId,
        );
        this.eventSubscriptions.add(playerAbandonedSub);
    }

    private setupGameEndedListener(): void {
        const gameEndedSub = this.eventBus.on(GameStateEventType.GameEnded, this.handleGameEndedEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(gameEndedSub);
    }

    private handlePlayerAbandonedEvent(event: PlayerAbandonedEvent): void {
        try {
            this.checkLastPlayerRemaining(event.channelId);
        } catch (error) {
            this.handleError(`Error handling player abandoned event for channel ${event.channelId}`, error);
        }
    }

    private handleGameEndedEvent(event: GameEndedEvent): void {
        try {
            this.logger.log(`Game ended in channel ${event.channelId}, performing comprehensive cleanup`);
            this.performGameEndCleanup(event.channelId);
        } catch (error) {
            this.handleError(`Error handling game ended event for channel ${event.channelId}`, error);
        }
    }

    private checkLastPlayerRemaining(channelId: string): void {
        try {
            const session = this.getGameSession(channelId);
            if (!session) return;

            const activePlayers = this.getActivePlayers(session);
            if (activePlayers.length === 1) {
                this.handleSinglePlayerVictory(channelId, activePlayers[0]);
            }
        } catch (error) {
            this.handleError(`Error checking last player remaining for channel ${channelId}`, error);
        }
    }

    private getGameSession(channelId: string): GameSession | null {
        const session = this.sessionOrchestrator.getSession(channelId);

        if (!session) {
            this.logger.warn(`Cannot check last player: Session ${channelId} not found`);
            return null;
        }

        return session;
    }

    private getActivePlayers(session: GameSession): GameSessionParticipant[] {
        return session.participants.filter((player) => !player.hasAbandoned);
    }

    private handleSinglePlayerVictory(channelId: string, winner: GameSessionParticipant): void {
        this.logger.log(`Game ended - player ${winner.id} wins by default (last player standing) in session ${channelId}`);

        this.emitGameEnded({
            channelId,
            winnerId: winner.id,
            reason: GameEndReason.DefaultWin,
        });

        this.notifyGameEnded(channelId);
    }

    private notifyGameEnded(channelId: string): void {
        this.eventBus.emit(GameStateEventType.GameEnded, {
            channelId,
        });
    }

    private performGameEndCleanup(channelId: string): void {
        try {
            this.stopGameTimers(channelId);
            this.cleanupRoomSockets(channelId)
                .then(() => {
                    this.cleanupGameSession(channelId);
                })
                .catch((err: Error) => {
                    this.logger.error(`Error cleaning up sockets for channel ${channelId}: ${err.message}`);
                });
        } catch (error) {
            this.handleError(`Error during game end cleanup for channel ${channelId}`, error);
        }
    }

    private stopGameTimers(channelId: string): void {
        this.eventBus.emit(TimerEventType.TimerStop, {
            channelId,
        });
    }

    private async cleanupRoomSockets(channelId: string): Promise<SocketCleanupResult> {
        try {
            const room = this.server.in(channelId);
            const sockets = await room.fetchSockets();

            sockets.forEach((socket) => {
                socket.leave(channelId);
                this.logger.log(`Socket ${socket.id} left room ${channelId}`);
            });

            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error : new Error('Unknown error'),
            };
        }
    }

    private cleanupGameSession(channelId: string): void {
        this.sessionTransitionService.cleanupAfterGameEnd(channelId);
        this.activeRooms.delete(channelId);
    }

    private cleanupAllRooms(): void {
        try {
            this.logger.log(`Cleaning up all ${this.activeRooms.size} active rooms`);
            for (const roomId of this.activeRooms) {
                this.performGameEndCleanup(roomId);
            }
            this.activeRooms.clear();
        } catch (error) {
            this.handleError('Error cleaning up all rooms', error);
        }
    }

    private emitGameEnded(context: GameEndContext): void {
        try {
            const { channelId, winnerId, reason } = context;
            const gameEndedPayload: GameEndedEventDto = {
                channelId,
                winnerId,
                reason,
            };
            this.server.to(channelId).emit(GameSocketEvent.GameEnded, gameEndedPayload);
            this.logger.log(`Emitted game ended event for session ${channelId} - winner: ${winnerId}, reason: ${reason}`);

            this.activeRooms.add(channelId);
        } catch (error) {
            this.handleError(`Error emitting game ended event for channel ${context.channelId}`, error);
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
