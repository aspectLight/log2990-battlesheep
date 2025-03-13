import { TimerUpdateEventDto } from '@app/modules/live-session/dto/events/timer.event.dto';
import { TimerEvent } from '@app/modules/live-session/dto/timer.event-type';
import { TimerInitializedEvent } from '@app/modules/live-session/events/payloads/timer.event-payload';
import { TimerEventType } from '@app/modules/live-session/events/types/timer.event-type';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { TimerService } from '@app/modules/live-session/services/timer.service';
import { Injectable, Logger, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

// Constants
const MAX_SOCKET_LISTENERS = 30;

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class TimerGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(TimerGateway.name);
    // Track connected clients to properly clean up listeners
    private readonly connectedClients = new Set<string>();

    constructor(
        private readonly timerService: TimerService,
        private readonly eventBus: EventBusService,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    afterInit(server: Server): void {
        this.logger.log('Timer Gateway initialized');
        // Increase max listeners to avoid warnings
        server.setMaxListeners(MAX_SOCKET_LISTENERS);
    }

    /**
     * Handles new client connections
     */
    handleConnection(client: Socket): void {
        this.logger.log(`Client connected to timer gateway: ${client.id}`);
        this.connectedClients.add(client.id);

        // Properly manage joinRoom event listener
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

        // Let the socket.io cleanup handle removing listeners
        // We're tracking connections to limit adding more listeners than needed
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

        this.logger.debug(`Broadcasting timer update for channel ${channelId}: ${timeRemaining}s remaining`);
        this.server.to(channelId).emit(TimerEvent.Updated, updateData);
    }

    private setupEventListeners(): void {
        this.eventBus.on(TimerEventType.TimerInitialized, (event: TimerInitializedEvent) => {
            this.logger.log(`Initializing timer for channel: ${event.channelId}`);
            this.timerService.startTimer(event.channelId);
        });

        this.eventBus.on(TimerEventType.TimerUpdated, (event) => {
            this.emitTimerUpdate(event.channelId, event.timeRemaining);
        });
    }
}
