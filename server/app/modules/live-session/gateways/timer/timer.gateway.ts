import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { TimerService } from '@app/modules/live-session/services/timer.service';

import { TimerInitializedEvent, TimerStopEvent, TimerUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { TimerEvent, TimerUpdateEventDto } from '@common/dtos/time-event.dto';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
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
        try {
            this.setupEventListeners();
            this.logger.log('Timer gateway event listeners set up');
        } catch (error) {
            this.handleError('Failed to initialize timer event listeners', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.cleanupEventListeners();
            this.stopAllActiveTimers();
            this.logger.log('Timer gateway cleaned up');
        } catch (error) {
            this.handleError('Error during timer gateway shutdown', error);
        }
    }

    handleConnection(client: Socket): void {
        try {
            this.logger.log(`Client connected to timer gateway: ${client.id}`);
            this.connectedClients.add(client.id);
            this.setupClientRoomHandlers(client);
        } catch (error) {
            this.handleError(`Error handling client connection: ${client.id}`, error);
        }
    }

    handleDisconnect(client: Socket): void {
        try {
            this.logger.log(`Client disconnected from timer gateway: ${client.id}`);
            this.connectedClients.delete(client.id);
        } catch (error) {
            this.handleError(`Error handling client disconnection: ${client.id}`, error);
        }
    }

    emitTimerUpdate(channelId: string, timeRemaining: number): void {
        try {
            const updateData: TimerUpdateEventDto = this.createTimerUpdateDto(channelId, timeRemaining);
            this.broadcastTimerUpdate(channelId, updateData);
        } catch (error) {
            this.handleError(`Error emitting timer update for channel ${channelId}`, error);
        }
    }

    stopTimer(channelId: string): void {
        try {
            this.logger.log(`Stopping timer for channel: ${channelId}`);
            this.timerService.stopTimer(channelId);
            this.activeTimerChannels.delete(channelId);
        } catch (error) {
            this.handleError(`Error stopping timer for channel ${channelId}`, error);
        }
    }

    private setupClientRoomHandlers(client: Socket): void {
        client.on('joinRoom', (room: string) => {
            try {
                this.logger.log(`Client ${client.id} joining timer room: ${room}`);
                client.join(room);
            } catch (error) {
                this.handleError(`Error joining room ${room} for client ${client.id}`, error);
            }
        });
    }

    private createTimerUpdateDto(channelId: string, timeRemaining: number): TimerUpdateEventDto {
        return {
            channelId,
            timeRemaining,
        };
    }

    private broadcastTimerUpdate(channelId: string, updateData: TimerUpdateEventDto): void {
        this.server.to(channelId).emit(TimerEvent.Updated, updateData);
        this.logger.debug(`Broadcasted timer update to channel ${channelId}: ${updateData.timeRemaining}ms remaining`);
    }

    private stopAllActiveTimers(): void {
        try {
            const timerCount = this.activeTimerChannels.size;
            if (timerCount > 0) {
                this.logger.log(`Stopping all ${timerCount} active timers`);
                for (const channelId of this.activeTimerChannels) {
                    this.timerService.stopTimer(channelId);
                }
                this.activeTimerChannels.clear();
            } else {
                this.logger.log('No active timers to stop');
            }
        } catch (error) {
            this.handleError('Error stopping all timers', error);
        }
    }

    private setupEventListeners(): void {
        this.subscribeToTimerInitializedEvents();
        this.subscribeToTimerUpdatedEvents();
        this.subscribeToTimerStopEvents();
    }

    private subscribeToTimerInitializedEvents(): void {
        const timerInitSub = this.eventBus.on(TimerEventType.TimerInitialized, this.handleTimerInitializedEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(timerInitSub);
        this.logger.debug('Subscribed to timer initialization events');
    }

    private subscribeToTimerUpdatedEvents(): void {
        const timerUpdateSub = this.eventBus.on(TimerEventType.TimerUpdated, this.handleTimerUpdatedEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(timerUpdateSub);
        this.logger.debug('Subscribed to timer update events');
    }

    private subscribeToTimerStopEvents(): void {
        const timerStopSub = this.eventBus.on(TimerEventType.TimerStop, this.handleTimerStopEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(timerStopSub);
        this.logger.debug('Subscribed to timer stop events');
    }

    private handleTimerInitializedEvent(event: TimerInitializedEvent): void {
        try {
            this.logger.log(`Initializing timer for channel: ${event.channelId}`);
            this.timerService.startTimer(event.channelId);
            this.activeTimerChannels.add(event.channelId);
        } catch (error) {
            this.handleError(`Error initializing timer for channel ${event.channelId}`, error);
        }
    }

    private handleTimerUpdatedEvent(event: TimerUpdatedEvent): void {
        try {
            this.emitTimerUpdate(event.channelId, event.timeRemaining);
        } catch (error) {
            this.handleError(`Error handling timer update for channel ${event.channelId}`, error);
        }
    }

    private handleTimerStopEvent(event: TimerStopEvent): void {
        try {
            this.logger.log(`Received timer stop event for channel: ${event.channelId}`);
            this.stopTimer(event.channelId);
        } catch (error) {
            this.handleError(`Error handling timer stop for channel ${event.channelId}`, error);
        }
    }

    private cleanupEventListeners(): void {
        try {
            this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
            this.eventSubscriptions.clear();
            this.eventBus.unsubscribeAll(this.subscriberId);
            this.logger.log('Cleaned up all timer event subscriptions');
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
