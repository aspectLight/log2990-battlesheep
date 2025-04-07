import { PlayerInventoryChoiceEvent, PlayerInventoryFullEvent, PlayerItemPickupEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerItemPickupService } from '@app/modules/live-session/services/player-inventory-pickup/player-inventory-pickup.service';
import {
    PlayerInventoryChoiceRequestDto,
    PlayerInventoryChoiceResponseDto,
    PlayerItemPickupEventDto,
    PlayerSocketEvent,
} from '@common/dtos/player-event.dto';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
    cors: true,
})
@Injectable()
export class PlayerItemPickupGateway implements OnModuleInit, OnModuleDestroy {
    @WebSocketServer() private readonly server: Server;
    private readonly subscriberId = 'player-item-pickup-gateway';
    private readonly eventSubscriptions = new Set<EventSubscription>();
    private readonly logger = new Logger(PlayerItemPickupGateway.name);
    constructor(
        private readonly eventBus: EventBusService,
        private readonly playerItemPickupService: PlayerItemPickupService,
    ) {}

    @SubscribeMessage(PlayerSocketEvent.InventoryChoice)
    handleInventoryChoiceFromClient(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: PlayerInventoryChoiceRequestDto,
    ): PlayerInventoryChoiceResponseDto {
        const playerId = client.id;
        const choiceEvent: PlayerInventoryChoiceEvent = {
            type: PlayerEventType.InventoryChoice,
            channelId: data.channelId,
            itemToDiscard: data.itemToDiscard,
            position: data.position,
            playerId,
        };
        this.logger.log('Handling inventory choice event', choiceEvent);

        return this.playerItemPickupService.handlePlayerInventoryChoice(choiceEvent);
    }

    onModuleInit(): void {
        this.setupEventSubscriptions();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventSubscriptions(): void {
        this.logger.log('Setting up event subscriptions');
        const itemPickupSub = this.eventBus.on(PlayerEventType.ItemPickup, this.handleItemPickupEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(itemPickupSub);

        const inventoryFullSub = this.eventBus.on(PlayerEventType.InventoryFull, this.handleInventoryFullEvent.bind(this), this.subscriberId);
        this.eventSubscriptions.add(inventoryFullSub);
    }

    private handleItemPickupEvent(event: PlayerItemPickupEvent): void {
        const { channelId, playerId, itemType, position } = event;

        const dto: PlayerItemPickupEventDto = {
            channelId,
            playerId,
            itemType,
            position,
        };

        this.server.to(channelId).emit(PlayerSocketEvent.ItemPickup, dto);
    }

    private handleInventoryFullEvent(event: PlayerInventoryFullEvent): void {
        const { channelId, playerId, currentItems, newItemType, position } = event;

        this.server.to(playerId).emit(PlayerSocketEvent.InventoryFull, {
            channelId,
            playerId,
            currentItems,
            newItemType,
            position,
        });
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }
}
