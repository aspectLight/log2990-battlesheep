import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { GameEndContext, GameEndedEvent } from '@app/modules/live-session/interfaces/game-end.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition/session-transition.service';

import { REQUIRED_COMBAT_WINS } from '@app/modules/live-session/constants/game-state.constants';
import { CombatWinsUpdatedEvent, PlayerAbandonedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType, GameStateEventType, PlayerAbandonmentType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { SocketCleanupResult } from '@app/modules/live-session/interfaces/validation-result.interface';
import { tryCatch } from '@app/modules/live-session/utils/async-utils';
import { GameEndedEventDto, GameEndReason, GameSocketEvent } from '@common/dtos/game-event.dto';

@Injectable()
@WebSocketGateway({
    cors: true,
})
export class GameEndGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly activeRooms = new Set<string>();
    private readonly subscriberId = 'game-end-gateway';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly sessionTransitionService: SessionTransitionService,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
        this.cleanupAllRooms();
    }

    handleGameEndByCombat(context: GameEndContext): void {
        const { channelId, winnerId } = context;

        this.emitGameEnded({
            channelId,
            winnerId,
            reason: GameEndReason.CombatDomination,
        });

        this.notifyGameEnded(channelId);
    }

    private setupEventListeners(): void {
        this.eventSubscriptions.add(
            this.eventBus.on(PlayerAbandonmentType.PlayerAbandoned, this.handlePlayerAbandonedEvent.bind(this), this.subscriberId),
        );

        this.eventSubscriptions.add(this.eventBus.on(GameStateEventType.GameEnded, this.handleGameEndedEvent.bind(this), this.subscriberId));

        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.CombatWinsUpdated, this.handleCombatWinsUpdated.bind(this), this.subscriberId));
    }

    private handleCombatWinsUpdated(event: CombatWinsUpdatedEvent): void {
        const { channelId, playerId, newValue } = event;

        if (newValue >= REQUIRED_COMBAT_WINS) {
            this.handleGameEndByCombat({
                channelId,
                winnerId: playerId,
                reason: GameEndReason.CombatDomination,
            });
        }
    }

    private handlePlayerAbandonedEvent(event: PlayerAbandonedEvent): void {
        this.checkLastPlayerRemaining(event.channelId);
    }

    private handleGameEndedEvent(event: GameEndedEvent): void {
        this.performGameEndCleanup(event.channelId);
    }

    private checkLastPlayerRemaining(channelId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const activePlayers = session.participants.filter((player) => !player.hasAbandoned);
        if (activePlayers.length === 1) {
            this.handleSinglePlayerVictory(channelId, activePlayers[0].id);
        }
    }

    private handleSinglePlayerVictory(channelId: string, winnerId: string): void {
        this.emitGameEnded({
            channelId,
            winnerId,
            reason: GameEndReason.DefaultWin,
        });

        this.notifyGameEnded(channelId);
    }

    private notifyGameEnded(channelId: string): void {
        this.eventBus.emit(GameStateEventType.GameEnded, {
            channelId,
        });
    }

    private async performGameEndCleanup(channelId: string): Promise<void> {
        this.stopGameTimers(channelId);

        await tryCatch(this.cleanupRoomSockets(channelId));

        this.cleanupGameSession(channelId);
    }

    private stopGameTimers(channelId: string): void {
        this.eventBus.emit(TimerEventType.TimerStop, {
            channelId,
        });
    }

    private async cleanupRoomSockets(channelId: string): Promise<SocketCleanupResult> {
        const room = this.server.in(channelId);
        const sockets = await room.fetchSockets();

        sockets.forEach((socket) => {
            socket.leave(channelId);
        });

        return { success: true };
    }

    private cleanupGameSession(channelId: string): void {
        this.sessionTransitionService.cleanupAfterGameEnd(channelId);
        this.activeRooms.delete(channelId);
    }

    private cleanupAllRooms(): void {
        for (const roomId of this.activeRooms) {
            this.performGameEndCleanup(roomId);
        }
        this.activeRooms.clear();
    }

    private emitGameEnded(context: GameEndContext): void {
        const { channelId, winnerId, reason } = context;
        const gameEndedPayload: GameEndedEventDto = {
            channelId,
            winnerId,
            reason,
        };
        this.activeRooms.add(channelId);
        this.server.to(channelId).emit(GameSocketEvent.GameEnded, gameEndedPayload);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }
}
