import { Injectable, Logger, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { GameStateEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment.service';

import { AdminRoleTransferredEvent } from '@app/modules/live-session/events/event-payloads';
import { AdminChangedEventDto, AdminChangeReason, GameStateSocketEvent } from '@common/dto/game-event.dto';

/**
 * @interface AdminChangeContext
 * @description Context for admin role changes
 */
interface AdminChangeContext {
    readonly channelId: string;
    readonly previousAdminId: string;
    readonly newAdminId: string;
    readonly reason: AdminChangeReason;
}

@Injectable()
@WebSocketGateway({
    cors: true,
})
@UsePipes(new ValidationPipe())
export class GameAdminGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly logger = new Logger(GameAdminGateway.name);
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly activeRooms = new Set<string>();
    private readonly subscriberId = 'game-admin-gateway';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly playerAbandonmentService: PlayerAbandonmentService,
    ) {}

    onModuleInit(): void {
        try {
            this.setupEventListeners();
            this.logger.log('Game admin event listeners set up successfully');
        } catch (error) {
            this.handleError('Failed to initialize game admin event listeners', error);
        }
    }

    onModuleDestroy(): void {
        try {
            this.cleanupEventListeners();
            this.logger.log('Game admin gateway cleaned up successfully');
        } catch (error) {
            this.handleError('Error during game admin gateway cleanup', error);
        }
    }

    afterInit(): void {
        this.logger.log('Game Admin Gateway initialized');
    }

    handleConnection(client: Socket): void {
        this.logger.log(`Client ${client.id} connected to game admin gateway`);
    }

    handleDisconnect(client: Socket): void {
        try {
            this.logger.log(`Client ${client.id} disconnected from game admin gateway`);
            this.checkAndHandleAdminDisconnection(client.id);
        } catch (error) {
            this.handleError(`Error handling client disconnection for ${client.id}`, error);
        }
    }

    registerAdminRoom(channelId: string): void {
        this.activeRooms.add(channelId);
        this.logger.debug(`Registered room ${channelId} for admin tracking`);
    }

    unregisterAdminRoom(channelId: string): void {
        this.activeRooms.delete(channelId);
        this.logger.debug(`Unregistered room ${channelId} from admin tracking`);
    }

    private setupEventListeners(): void {
        const adminRoleTransferredSub = this.eventBus.on(
            GameStateEventType.AdminRoleTransferred,
            this.handleAdminRoleTransferredEvent.bind(this),
            this.subscriberId,
        );
        this.eventSubscriptions.add(adminRoleTransferredSub);

        this.logger.debug('All event listeners set up for game admin gateway');
    }

    private handleAdminRoleTransferredEvent(event: AdminRoleTransferredEvent): void {
        try {
            this.logger.log(`Admin role transferred in channel ${event.channelId}, from ${event.previousAdminId} to ${event.newAdminId}`);
            this.emitAdminRoleTransferred({
                channelId: event.channelId,
                previousAdminId: event.previousAdminId,
                newAdminId: event.newAdminId,
                reason: event.reason,
            });

            this.activeRooms.add(event.channelId);
        } catch (error) {
            this.handleError(`Error handling admin role transferred event for channel ${event.channelId}`, error);
        }
    }

    private checkAndHandleAdminDisconnection(clientId: string): void {
        try {
            const adminSessions = Array.from(this.activeRooms)
                .map((roomId) => this.sessionOrchestrator.getSession(roomId))
                .filter((session) => session && session.hostId === clientId);

            for (const session of adminSessions) {
                this.logger.log(`Client ${clientId} was admin in session ${session.roomId}, handling abandonment`);
                this.playerAbandonmentService.handlePlayerAbandonment(session.roomId, clientId);
            }
        } catch (error) {
            this.handleError(`Error checking admin disconnection for client ${clientId}`, error);
        }
    }

    private emitAdminRoleTransferred(context: AdminChangeContext): void {
        try {
            const { channelId, previousAdminId, newAdminId, reason } = context;

            const payload: AdminChangedEventDto = {
                channelId,
                previousAdminId,
                newAdminId,
                reason,
            };

            this.server.to(channelId).emit(GameStateSocketEvent.AdminRoleTransferred, payload);
            this.logger.log(
                `Emitted admin role transfer event for room ${channelId}: previous=${previousAdminId}, new=${newAdminId}, reason=${reason}`,
            );
        } catch (error) {
            this.handleError(`Error emitting admin role transferred event for channel ${context.channelId}`, error);
        }
    }

    private cleanupEventListeners(): void {
        try {
            this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
            this.eventSubscriptions.clear();
            this.eventBus.unsubscribeAll(this.subscriberId);
            this.logger.log('Cleaned up all event subscriptions');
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
