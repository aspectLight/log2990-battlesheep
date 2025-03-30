import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { CombatTimerUpdateEvent } from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatSocketEvent, CombatTimerUpdateDto } from '@common/dtos/combat-event.dto';

/**
 * Gateway responsible for handling combat timer events and broadcasting them to clients
 */
@WebSocketGateway({ cors: true })
@Injectable()
export class CombatTimerGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'combat-timer-gateway';

    constructor(private readonly eventBus: EventBusService) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventListeners(): void {
        const timerUpdateSub = this.eventBus.on(TimerEventType.CombatTimerUpdate, this.handleCombatTimerUpdateEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(timerUpdateSub);
    }

    private handleCombatTimerUpdateEvent(event: CombatTimerUpdateEvent): void {
        const updateData: CombatTimerUpdateDto = {
            channelId: event.channelId,
            turnTimeRemaining: event.turnTimeRemaining,
        };

        this.server.to(event.channelId).emit(CombatSocketEvent.TimerUpdate, updateData);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }
}
