import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import {
    TimerInitializedEvent,
    TimerPausedEvent,
    TimerResumedEvent,
    TimerStopEvent,
    TimerUpdatedEvent,
} from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { TimerService } from '@app/modules/live-session/services/timer/timer.service';
import { TimerEvent, TimerPausedEventDto, TimerResumedEventDto, TimerUpdateEventDto } from '@common/dtos/time-event.dto';

/**
 * Gateway responsible for handling timer events and broadcasting them to clients
 */
@WebSocketGateway({ cors: true })
@Injectable()
export class TimerGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(TimerGateway.name);
    private readonly connectedClients = new Set<string>();
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly activeTimerChannels = new Set<string>();
    private readonly subscriberId = 'timer-gateway';

    constructor(
        private readonly timerService: TimerService,
        private readonly eventBus: EventBusService,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
        this.stopAllActiveTimers();
    }

    handleConnection(client: Socket): void {
        this.connectedClients.add(client.id);
        this.setupClientRoomHandlers(client);
    }

    handleDisconnect(client: Socket): void {
        this.connectedClients.delete(client.id);
    }

    emitTimerUpdate(channelId: string, timeRemaining: number): void {
        const updateData = this.createTimerUpdateDto(channelId, timeRemaining);
        this.broadcastTimerUpdate(channelId, updateData);
    }

    stopTimer(channelId: string): void {
        this.timerService.stopTimer(channelId);
        this.activeTimerChannels.delete(channelId);
    }

    private setupClientRoomHandlers(client: Socket): void {
        client.on('joinRoom', (room: string) => {
            client.join(room);
        });
    }

    private createTimerUpdateDto(channelId: string, timeRemaining: number): TimerUpdateEventDto {
        return { channelId, timeRemaining };
    }

    private broadcastTimerUpdate(channelId: string, updateData: TimerUpdateEventDto): void {
        this.server.to(channelId).emit(TimerEvent.Updated, updateData);
    }

    private stopAllActiveTimers(): void {
        for (const channelId of this.activeTimerChannels) {
            this.timerService.stopTimer(channelId);
        }
        this.activeTimerChannels.clear();
    }

    private setupEventListeners(): void {
        this.subscribeToTimerEvents();
    }

    private subscribeToTimerEvents(): void {
        const timerInitSub = this.eventBus.on(TimerEventType.TimerInitialized, this.handleTimerInitializedEvent.bind(this), this.subscriberId);
        const timerUpdateSub = this.eventBus.on(TimerEventType.TimerUpdated, this.handleTimerUpdatedEvent.bind(this), this.subscriberId);
        const timerStopSub = this.eventBus.on(TimerEventType.TimerStop, this.handleTimerStopEvent.bind(this), this.subscriberId);
        const timerPausedSub = this.eventBus.on(TimerEventType.TimerPaused, this.handleTimerPausedEvent.bind(this), this.subscriberId);
        const timerResumedSub = this.eventBus.on(TimerEventType.TimerResumed, this.handleTimerResumedEvent.bind(this), this.subscriberId);

        this.eventSubscriptions.add(timerInitSub);
        this.eventSubscriptions.add(timerUpdateSub);
        this.eventSubscriptions.add(timerStopSub);
        this.eventSubscriptions.add(timerPausedSub);
        this.eventSubscriptions.add(timerResumedSub);
    }

    private handleTimerInitializedEvent(event: TimerInitializedEvent): void {
        this.timerService.startTimer(event.channelId);
        this.activeTimerChannels.add(event.channelId);
    }

    private handleTimerUpdatedEvent(event: TimerUpdatedEvent): void {
        this.emitTimerUpdate(event.channelId, event.timeRemaining);
    }

    private handleTimerStopEvent(event: TimerStopEvent): void {
        this.stopTimer(event.channelId);
    }

    private handleTimerPausedEvent(event: TimerPausedEvent): void {
        this.timerService.pauseTimer(event.channelId);

        const pausedEventDto: TimerPausedEventDto = {
            channelId: event.channelId,
            timeRemaining: event.timeRemaining,
        };

        this.server.to(event.channelId).emit(TimerEvent.Paused, pausedEventDto);
        this.logger.debug(`Timer paused for channel ${event.channelId} with ${event.timeRemaining}s remaining`);
    }

    private handleTimerResumedEvent(event: TimerResumedEvent): void {
        this.timerService.resumeTimer(event.channelId);

        const resumedEventDto: TimerResumedEventDto = {
            channelId: event.channelId,
            timeRemaining: event.timeRemaining,
        };

        this.server.to(event.channelId).emit(TimerEvent.Resumed, resumedEventDto);
        this.logger.debug(`Timer resumed for channel ${event.channelId} with ${event.timeRemaining}s remaining`);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }
}
