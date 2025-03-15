import { CurrentPlayerChangedEvent, NextPlayerChangedEvent } from '@app/modules/live-session/events/payloads/game-turn.event-payload';
import { PlayerAbandonedEvent } from '@app/modules/live-session/events/payloads/player.event-payload';
import { GameStateEventType } from '@app/modules/live-session/events/types/game-state.event-type';
import { GameTurnEventType } from '@app/modules/live-session/events/types/game-turn.event-type';
import { PlayerAbandonmentType } from '@app/modules/live-session/events/types/player.event-type';
import { TimerEventType } from '@app/modules/live-session/events/types/timer.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import {
    CurrentPlayerChangedEventDto,
    GameEndedEventDto,
    GameEndReason,
    NextPlayerChangedEventDto,
} from '@common/dto/live-session/events/game-state.event.dto';
import { GameSocketEvent } from '@common/dto/live-session/game.event-type';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@Injectable()
@WebSocketGateway({
    cors: true,
})
@UsePipes(new ValidationPipe())
export class GameStateGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(GameStateGateway.name);
    private readonly eventSubscriptions = new Set<{ unsubscribe: () => void }>();
    private readonly activeRooms = new Set<string>();

    constructor(
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    onModuleInit(): void {
        const currentPlayerSub = this.eventBus.on(
            GameTurnEventType.CurrentPlayerChanged,
            (event: CurrentPlayerChangedEvent) => {
                this.logger.log(`Forwarding current player change event to clients for channel: ${event.channelId}, player: ${event.playerId}`);
                this.emitCurrentPlayerChanged(event.channelId, event.playerId);
            },
            'game-state-gateway',
        );
        this.eventSubscriptions.add(currentPlayerSub);

        const nextPlayerSub = this.eventBus.on(
            GameTurnEventType.NextPlayerChanged,
            (event: NextPlayerChangedEvent) => {
                this.logger.log(`Forwarding next player change event to clients for channel: ${event.channelId}, player: ${event.playerId}`);
                this.emitNextPlayerChanged(event.channelId, event.playerId);
            },
            'game-state-gateway',
        );
        this.eventSubscriptions.add(nextPlayerSub);

        const playerAbandonedSub = this.eventBus.on(
            PlayerAbandonmentType.PlayerAbandoned,
            (event: PlayerAbandonedEvent) => {
                this.checkLastPlayerRemaining(event.channelId);
            },
            'game-state-gateway',
        );
        this.eventSubscriptions.add(playerAbandonedSub);

        // Add subscription to listen for games ending
        const gameEndedSub = this.eventBus.on(
            GameStateEventType.GameEnded,
            (event: { channelId: string }) => {
                this.logger.log(`Game ended in channel ${event.channelId}, performing comprehensive cleanup`);
                this.performGameEndCleanup(event.channelId);
            },
            'game-state-gateway',
        );
        this.eventSubscriptions.add(gameEndedSub);
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
        this.cleanupAllRooms();
    }

    afterInit(): void {
        this.logger.log('GameStateGateway initialized');
    }

    handleConnection(client: Socket): void {
        this.logger.log(`Client connected: ${client.id}`);
    }

    handleDisconnect(client: Socket): void {
        this.logger.log(`Client disconnected: ${client.id}`);
    }

    /**
     * Handle game ending when a player has won the required number of combats
     * @param channelId The channel ID of the session
     * @param winnerId The ID of the player who won
     */
    handleGameEndByCombat(channelId: string, winnerId: string): void {
        this.logger.log(`Game ending by combat domination - player ${winnerId} won in session ${channelId}`);

        this.emitGameEnded(channelId, winnerId, GameEndReason.CombatDomination);

        this.eventBus.emit(GameStateEventType.GameEnded, {
            channelId,
        });
    }

    /**
     * Check if only one player remains and end game if true
     * @param channelId The channel ID of the session
     */
    private checkLastPlayerRemaining(channelId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);

        if (!session) {
            this.logger.warn(`Cannot check last player: Session ${channelId} not found`);
            return;
        }

        const activePlayers = session.participants.filter((player) => !player.hasAbandoned);

        if (activePlayers.length === 1) {
            const winner = activePlayers[0];
            this.logger.log(`Game ended - player ${winner.id} wins by default (last player standing) in session ${channelId}`);

            this.emitGameEnded(channelId, winner.id, GameEndReason.DefaultWin);

            this.eventBus.emit(GameStateEventType.GameEnded, {
                channelId,
            });
        }
    }

    /**
     * Performs comprehensive cleanup when a game ends:
     * - Stops timers
     * - Clears room state
     * - Disconnects socket clients from the room
     * - Removes room from tracking
     *
     * @param channelId The channel ID to clean up
     */
    private performGameEndCleanup(channelId: string): void {
        try {
            // Signal timer to stop for this channel
            this.eventBus.emit(TimerEventType.TimerStop, {
                channelId,
            });

            // Get all sockets in this room
            const room = this.server.in(channelId);

            // Fetch all sockets in the room
            room.fetchSockets()
                .then((sockets) => {
                    this.logger.log(`Disconnecting ${sockets.length} clients from room ${channelId}`);

                    // Make each socket leave the room
                    sockets.forEach((socket) => {
                        socket.leave(channelId);
                        this.logger.log(`Socket ${socket.id} left room ${channelId}`);
                    });

                    // Remove session from orchestrator
                    this.sessionOrchestrator.removeSession(channelId);

                    // Remove from active rooms tracking
                    this.activeRooms.delete(channelId);

                    this.logger.log(`Cleanup complete for channel ${channelId}`);
                })
                .catch((err: Error) => {
                    this.logger.error(`Error cleaning up sockets for channel ${channelId}: ${err.message}`);
                });
        } catch (error: unknown) {
            if (error instanceof Error) {
                this.logger.error(`Error during game end cleanup for channel ${channelId}: ${error.message}`);
            } else {
                this.logger.error(`Unknown error during game end cleanup for channel ${channelId}`);
            }
        }
    }

    /**
     * Clean up all active rooms (used during shutdown)
     */
    private cleanupAllRooms(): void {
        this.logger.log(`Cleaning up all ${this.activeRooms.size} active rooms`);
        for (const roomId of this.activeRooms) {
            this.performGameEndCleanup(roomId);
        }
        this.activeRooms.clear();
    }

    private emitCurrentPlayerChanged(channelId: string, playerId: string): void {
        const currentPlayerChangedPayload: CurrentPlayerChangedEventDto = {
            channelId,
            playerId,
        };
        this.server.to(channelId).emit(GameSocketEvent.CurrentPlayerChanged, currentPlayerChangedPayload);
    }

    private emitNextPlayerChanged(channelId: string, playerId: string): void {
        const nextPlayerChangedPayload: NextPlayerChangedEventDto = {
            channelId,
            playerId,
        };
        this.server.to(channelId).emit(GameSocketEvent.NextPlayerChanged, nextPlayerChangedPayload);
    }

    /**
     * Emit a game ended event to all clients in the channel
     */
    private emitGameEnded(channelId: string, winnerId: string, reason: GameEndReason): void {
        const gameEndedPayload: GameEndedEventDto = {
            channelId,
            winnerId,
            reason,
        };
        this.server.to(channelId).emit(GameSocketEvent.GameEnded, gameEndedPayload);
        this.logger.log(`Emitted game ended event for session ${channelId} - winner: ${winnerId}, reason: ${reason}`);

        // Add room to active rooms tracking when we know about it
        this.activeRooms.add(channelId);
    }

    /**
     * Clean up all event subscriptions
     */
    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();

        this.eventBus.unsubscribeAll('game-state-gateway');
        this.logger.log('Cleaned up all event subscriptions');
    }
}
