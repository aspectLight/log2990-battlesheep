import {
    CurrentPlayerChangedEventDto,
    GameEndedEventDto,
    GameEndReason,
    NextPlayerChangedEventDto,
} from '@app/modules/live-session/dto/events/game-state.event.dto';

import { GameSocketEvent } from '@app/modules/live-session/dto/game.event-type';
import { CurrentPlayerChangedEvent, NextPlayerChangedEvent } from '@app/modules/live-session/events/payloads/game-turn.event-payload';
import { PlayerAbandonedEvent } from '@app/modules/live-session/events/payloads/player.event-payload';
import { GameStateEventType } from '@app/modules/live-session/events/types/game-state.event-type';
import { GameTurnEventType } from '@app/modules/live-session/events/types/game-turn.event-type';
import { PlayerAbandonmentType } from '@app/modules/live-session/events/types/player.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { Injectable, Logger, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@Injectable()
@WebSocketGateway({
    cors: true,
})
@UsePipes(new ValidationPipe())
export class GameStateGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(GameStateGateway.name);

    constructor(
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    onModuleInit(): void {
        this.eventBus.on(GameTurnEventType.CurrentPlayerChanged, (event: CurrentPlayerChangedEvent) => {
            this.logger.log(`Forwarding current player change event to clients for channel: ${event.channelId}, player: ${event.playerId}`);
            this.emitCurrentPlayerChanged(event.channelId, event.playerId);
        });

        this.eventBus.on(GameTurnEventType.NextPlayerChanged, (event: NextPlayerChangedEvent) => {
            this.logger.log(`Forwarding next player change event to clients for channel: ${event.channelId}, player: ${event.playerId}`);
            this.emitNextPlayerChanged(event.channelId, event.playerId);
        });

        this.eventBus.on(PlayerAbandonmentType.PlayerAbandoned, (event: PlayerAbandonedEvent) => {
            this.checkLastPlayerRemaining(event.channelId);
        });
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

        // Emit game ended event with combat domination reason
        this.emitGameEnded(channelId, winnerId, GameEndReason.CombatDomination);

        // Emit to the internal event bus as well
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

        // Count active (non-abandoned) players
        const activePlayers = session.participants.filter((player) => !player.hasAbandoned);

        if (activePlayers.length === 1) {
            // Only one player remains - they win by default
            const winner = activePlayers[0];
            this.logger.log(`Game ended - player ${winner.id} wins by default (last player standing) in session ${channelId}`);

            this.emitGameEnded(channelId, winner.id, GameEndReason.DefaultWin);

            // Optionally emit to the internal event bus as well
            this.eventBus.emit(GameStateEventType.GameEnded, {
                channelId,
            });
        }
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
    }
}
