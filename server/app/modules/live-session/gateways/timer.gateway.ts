import { TimerInitializedEvent } from '@app/modules/live-session/events/payloads/timer.event-payload';
import { TimerEventType } from '@app/modules/live-session/events/types/timer.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { TimerService } from '@app/modules/live-session/services/timer.service';
import { TimerUpdateEventDto } from '@common/dto/live-session/events/timer.event.dto';
import { TimerEvent } from '@common/dto/live-session/timer.event-type';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class TimerGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(TimerGateway.name);
    private readonly connectedClients = new Set<string>();
    private readonly eventSubscriptions = new Set<{ unsubscribe: () => void }>();
    private readonly activeTimerChannels = new Set<string>();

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

    /**
     * Handles new client connections
     */
    handleConnection(client: Socket): void {
        this.logger.log(`Client connected to timer gateway: ${client.id}`);
        this.connectedClients.add(client.id);

        client.on('joinRoom', (room: string) => {
            this.logger.log(`Client ${client.id} joining timer room: ${room}`);
            client.join(room);
        });
    }

    /**
     * Handles client disconnections
     */
    handleDisconnect(client: Socket): void {
        this.logger.log(`Client disconnected from timer gateway: ${client.id}`);
        this.connectedClients.delete(client.id);
    }

    /**
     * Emits a timer update event to all clients in a channel
     * This is called by the timer service when the timer ticks
     */
    emitTimerUpdate(channelId: string, timeRemaining: number): void {
        const updateData: TimerUpdateEventDto = {
            channelId,
            timeRemaining,
        };

        this.server.to(channelId).emit(TimerEvent.Updated, updateData);
    }

    /**
     * Stops the timer for a specific channel
     * @param channelId The channel ID to stop the timer for
     */
    stopTimer(channelId: string): void {
        this.logger.log(`Stopping timer for channel: ${channelId}`);
        this.timerService.stopTimer(channelId);
        this.activeTimerChannels.delete(channelId);
    }

    /**
     * Stops all active timers (used during shutdown)
     */
    private stopAllActiveTimers(): void {
        this.logger.log(`Stopping all ${this.activeTimerChannels.size} active timers`);
        for (const channelId of this.activeTimerChannels) {
            this.timerService.stopTimer(channelId);
        }
        this.activeTimerChannels.clear();
    }

    private setupEventListeners(): void {
        const timerInitSub = this.eventBus.on(
            TimerEventType.TimerInitialized,
            (event: TimerInitializedEvent) => {
                this.logger.log(`Initializing timer for channel: ${event.channelId}`);
                this.timerService.startTimer(event.channelId);
                this.activeTimerChannels.add(event.channelId);
            },
            'timer-gateway',
        );
        this.eventSubscriptions.add(timerInitSub);

        const timerUpdateSub = this.eventBus.on(
            TimerEventType.TimerUpdated,
            (event) => {
                this.emitTimerUpdate(event.channelId, event.timeRemaining);
            },
            'timer-gateway',
        );
        this.eventSubscriptions.add(timerUpdateSub);

        const timerStopSub = this.eventBus.on(
            TimerEventType.TimerStop,
            (event) => {
                this.logger.log(`Received timer stop event for channel: ${event.channelId}`);
                this.stopTimer(event.channelId);
            },
            'timer-gateway',
        );
        this.eventSubscriptions.add(timerStopSub);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();

        this.eventBus.unsubscribeAll('timer-gateway');

        this.logger.log('Cleaned up all event subscriptions');
    }
}
