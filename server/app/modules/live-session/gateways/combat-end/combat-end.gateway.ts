import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { CombatEndedEvent, CombatWinsUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatSocketEvent } from '@common/dtos/combat-event.dto';

@WebSocketGateway({ cors: true })
@Injectable()
export class CombatEndGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'combat-end-gateway';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly combatOrchestrator: CombatOrchestratorService,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventListeners(): void {
        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.CombatEnded, this.handleCombatEnded.bind(this), this.subscriberId));
        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.CombatWinsUpdated, this.handleCombatWinsUpdated.bind(this), this.subscriberId));
    }

    private handleCombatEnded(event: CombatEndedEvent): void {
        const { channelId, attackerId, defenderId, endReason, winnerId, loserId } = event;

        const combatRoomId = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defenderId);

        this.server.to(combatRoomId).emit(CombatSocketEvent.Completed, {
            channelId,
            winnerId,
            loserId,
            endReason,
        });
    }

    private handleCombatWinsUpdated(event: CombatWinsUpdatedEvent): void {
        const { channelId, playerId, newValue } = event;

        this.server.to(channelId).emit(CombatSocketEvent.CombatWinsUpdated, {
            channelId,
            playerId,
            newValue,
        });
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }
}
