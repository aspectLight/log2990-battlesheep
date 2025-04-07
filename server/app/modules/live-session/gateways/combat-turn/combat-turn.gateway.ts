import { CombatTurnChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatSocketEvent, CombatTurnEventDto } from '@common/dtos/combat-event.dto';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({ cors: true })
@Injectable()
export class CombatTurnGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly subscriberId = 'combat-turn-gateway';
    private readonly eventSubscriptions = new Set<EventSubscription>();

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
        this.eventSubscriptions.add(this.eventBus.on(CombatEventType.TurnChanged, this.handleCombatTurnChanged.bind(this), this.subscriberId));
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private handleCombatTurnChanged(event: CombatTurnChangedEvent): void {
        const { channelId, attackerId, defenderId, currentAttackerId } = event;

        const combat = this.combatOrchestrator.getCombat(channelId, attackerId, defenderId);
        if (!combat) {
            return;
        }

        const turnEvent: CombatTurnEventDto = {
            channelId,
            attackerId,
            defenderId,
            currentAttackerId,
            turnTimeRemaining: combat.combatTurn.turnTimeRemaining,
            turnDuration: combat.combatTurn.turnDuration,
            evasionAttemptsLeft: combat.evasionAttemptsLeft,
        };

        const combatRoomId = this.combatOrchestrator.generateCombatKey(channelId, attackerId, defenderId);

        this.server.to(combatRoomId).emit(CombatSocketEvent.Turn, turnEvent);
    }
}
