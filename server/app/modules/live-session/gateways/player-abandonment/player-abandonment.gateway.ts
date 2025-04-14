import { Injectable, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/events.interfaces';
import { AbandonmentPlayer } from '@app/modules/live-session/interfaces/player.interfaces';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment/player-abandonment.service';

import { DebugModeEventType } from '@common/dtos/debug-event.dto';
import { PlayerAbandonmentEventDto, PlayerAbandonmentRequestDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';

@UsePipes(new ValidationPipe({ transform: true }))
@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerAbandonmentGateway implements OnModuleInit, OnModuleDestroy {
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

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventListeners(): void {
        const playerAbandonedSub = this.eventBus.on(
            PlayerAbandonmentType.PlayerAbandoned,
            this.handlePlayerAbandonedEvent.bind(this),
            this.subscriberId,
        );
        this.eventSubscriptions.add(playerAbandonedSub);
    }

    private handlePlayerAbandonedEvent(event: { playerId: string; channelId: string }): void {
        const abandonmentContext = this.getPlayerAbandonmentData(event.channelId, event.playerId);
        if (abandonmentContext) {
            this.broadcastAbandonmentAttributes(abandonmentContext);
        }
    }

    private getPlayerAbandonmentData(channelId: string, playerId: string): AbandonmentPlayer | null {
        const player = this.playerAbandonmentService.getAbandonedPlayer(channelId, playerId);

        if (!player) {
            return null;
        }

        const abandonmentPlayer: AbandonmentPlayer = {
            channelId,
            playerId,
            hasAbandoned: player.hasAbandoned,
        };

        return player ? abandonmentPlayer : null;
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

    private broadcastAbandonmentAttributes(attributes: AbandonmentPlayer): void {
        const eventPayload = this.createAbandonmentEventDto(attributes);
        this.server.to(attributes.channelId).emit(PlayerSocketEvent.AbandonmentUpdated, eventPayload);
    }

    private createAbandonmentEventDto(attributes: AbandonmentPlayer): PlayerAbandonmentEventDto {
        const { playerId, channelId, hasAbandoned } = attributes;
        return {
            playerId,
            channelId,
            hasAbandoned,
        };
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
