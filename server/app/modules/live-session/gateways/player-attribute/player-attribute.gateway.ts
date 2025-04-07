import { Injectable, OnModuleDestroy, OnModuleInit, UsePipes, ValidationPipe } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

import { CurrentPlayerChangedEvent, PlayerAttributesUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { GameTurnEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { AttributeUpdateContext, AttributeUpdateMap } from '@app/modules/live-session/interfaces/player-attribute.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { PlayerAttributeUpdatedEventDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';

@Injectable()
@WebSocketGateway({
    cors: true,
})
@UsePipes(new ValidationPipe())
export class PlayerAttributeGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly subscriberId = 'player-attribute-gateway';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly playerManager: PlayerManager,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventListeners(): void {
        const attributeUpdatedSub = this.eventBus.on(PlayerEventType.AttributeUpdated, this.handleAttributeUpdateEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(attributeUpdatedSub);

        const currentPlayerChangedSub = this.eventBus.on(
            GameTurnEventType.CurrentPlayerChanged,
            this.handleCurrentPlayerChangedEvent.bind(this),
            this.subscriberId,
        );
        this.eventSubscriptions.add(currentPlayerChangedSub);
    }

    private handleAttributeUpdateEvent(event: PlayerAttributesUpdatedEvent): void {
        this.broadcastAttributeUpdate({
            channelId: event.channelId,
            playerId: event.playerId,
            attributeType: event.attributeType,
            newValue: event.newValue,
        });
    }

    private broadcastAttributeUpdate(context: AttributeUpdateContext): void {
        const { channelId, playerId, attributeType, newValue } = context;
        const dto: PlayerAttributeUpdatedEventDto = { channelId, playerId, attributeType, newValue };
        this.server.to(channelId).emit(PlayerSocketEvent.AttributeUpdated, dto);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private handleCurrentPlayerChangedEvent(event: CurrentPlayerChangedEvent): void {
        this.resetCurrentPlayerAttributes(event);
        this.resetAllPlayersSpeed(event.channelId);
    }

    private resetCurrentPlayerAttributes(event: CurrentPlayerChangedEvent): void {
        const player = this.playerManager.getPlayer(event.channelId, event.playerId);
        if (!player) return;

        const updates = this.calculateAttributeUpdates(player);
        if (Object.keys(updates).length === 0) return;

        this.applyAndBroadcastUpdates({
            channelId: event.channelId,
            playerId: event.playerId,
            updates,
        });
    }

    private resetAllPlayersSpeed(channelId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        for (const participant of session.participants) {
            if (participant.hasAbandoned) continue;

            const player = this.playerManager.getPlayer(channelId, participant.id);
            if (!player) continue;

            const speedDifference = player.maxAttributes[Attribute.Speed] - player.attributes[Attribute.Speed];
            if (speedDifference <= 0) continue;

            const speedUpdate: Partial<Record<Attribute, number>> = {
                [Attribute.Speed]: speedDifference,
            };

            const updated = this.playerManager.updateAttributes(channelId, participant.id, speedUpdate);
            if (!updated) continue;

            this.broadcastAttributeUpdate({
                channelId,
                playerId: participant.id,
                attributeType: Attribute.Speed,
                newValue: player.maxAttributes[Attribute.Speed],
            });
        }
    }

    private calculateAttributeUpdates(player: {
        attributes: Record<Attribute, number>;
        maxAttributes: Record<Attribute, number>;
    }): Partial<Record<Attribute, number>> {
        const updates: Partial<Record<Attribute, number>> = {};

        Object.values(Attribute).forEach((attribute) => {
            const difference = player.maxAttributes[attribute] - player.attributes[attribute];
            if (difference > 0) {
                updates[attribute] = difference;
            }
        });

        return updates;
    }

    private applyAndBroadcastUpdates(context: AttributeUpdateMap): void {
        const { channelId, playerId, updates } = context;

        const updated = this.playerManager.updateAttributes(channelId, playerId, updates);
        if (!updated) return;

        this.broadcastUpdates(channelId, playerId, updates);
    }

    private broadcastUpdates(channelId: string, playerId: string, updates: Partial<Record<Attribute, number>>): void {
        const player = this.playerManager.getPlayer(channelId, playerId);
        if (!player) return;

        Object.entries(updates).forEach(([attribute]) => {
            this.broadcastAttributeUpdate({
                channelId,
                playerId,
                attributeType: attribute as Attribute,
                newValue: player.maxAttributes[attribute as Attribute],
            });
        });
    }
}
