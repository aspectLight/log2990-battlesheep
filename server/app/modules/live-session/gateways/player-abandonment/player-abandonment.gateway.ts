import { Injectable, OnModuleDestroy, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { EventSubscription } from '@app/modules/live-session/interfaces/events.interfaces';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment/player-abandonment.service';

import { DebugModeEventType } from '@common/dtos/debug-event.dto';
import { PlayerAbandonmentRequestDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerAbandonmentGateway implements OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'player-abandonment-gateway';

    constructor(
        private readonly playerAbandonmentService: PlayerAbandonmentService,
        private readonly eventBus: EventBusService,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    @SubscribeMessage(PlayerSocketEvent.Abandon)
    handlePlayerAbandon(@ConnectedSocket() client: Socket, @MessageBody() abandonmentRequest: PlayerAbandonmentRequestDto): boolean {
        const { playerId, channelId } = abandonmentRequest;
        return this.processVoluntaryAbandonment(playerId, channelId, client);
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private processVoluntaryAbandonment(playerId: string, channelId: string, client: Socket): boolean {
        this.checkAndDisableDebugMode(channelId, playerId);

        if (!this.playerAbandonmentService.handlePlayerAbandonment(channelId, playerId)) {
            return false;
        }

        client.leave(channelId);
        return true;
    }

    private checkAndDisableDebugMode(channelId: string, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        if (session.hostId === playerId && session.state.debugModeEnabled) {
            session.state.debugModeEnabled = false;
            this.broadcastDebugModeChange(channelId, false);
        }
    }

    private broadcastDebugModeChange(channelId: string, enabled: boolean): void {
        this.server.to(channelId).emit(DebugModeEventType.DebugModeChanged, {
            channelId,
            debugModeEnabled: enabled,
        });
    }
}
