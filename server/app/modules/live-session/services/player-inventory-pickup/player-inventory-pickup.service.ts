import { MAX_INVENTORY_SIZE, NON_PICKABLE_ITEM_TYPES } from '@app/modules/live-session/constants/item-pickup.constants';
import {
    BoardChangedEvent,
    PlayerInventoryChoiceEvent,
    PlayerInventoryFullEvent,
    PlayerItemPickupEvent,
    PlayerPositionUpdatedEvent,
} from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, WorldGridEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/events.interfaces';
import { SwapInventoryItemParams } from '@app/modules/live-session/interfaces/game-mechanics.interfaces';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { WorldObject } from '@app/modules/live-session/models/world-map.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { BoardChangeOperation } from '@common/dtos/board-event.dto';
import { PlayerInventoryChoiceResponseDto } from '@common/dtos/player-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

@Injectable()
export class PlayerItemPickupService implements OnModuleInit, OnModuleDestroy {
    private readonly subscriberId = 'player-item-pickup-service';
    private readonly eventSubscriptions = new Set<EventSubscription>();

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    handlePlayerInventoryChoice(data: PlayerInventoryChoiceEvent): PlayerInventoryChoiceResponseDto {
        const { channelId, playerId, itemToDiscard, position } = data;

        const sessionData = this.getSessionAndPlayerData(channelId, playerId);
        if (!sessionData) {
            return this.createFailureResponse(channelId, playerId);
        }

        const { session, player } = sessionData;
        const itemOnTile = this.getItemAtPosition(session.worldMap.objects, position);
        if (!itemOnTile) {
            return this.createFailureResponse(channelId, playerId, player.inventory);
        }

        if (this.isSameItemType(itemOnTile.type, itemToDiscard)) {
            return this.createSuccessResponse(channelId, playerId, player.inventory);
        }

        const success = this.performInventorySwap(channelId, player, itemOnTile, itemToDiscard, position);

        return success
            ? this.createSuccessResponse(channelId, playerId, player.inventory)
            : this.createFailureResponse(channelId, playerId, player.inventory);
    }

    private getItemAtPosition(objects: WorldObject[], position: GridCoordinate): WorldObject | null {
        const itemsAtPosition = this.getItemsAtPosition(objects, position);
        return itemsAtPosition.length > 0 ? itemsAtPosition[0] : null;
    }

    private isSameItemType(itemTypeA: ItemType, itemTypeB: ItemType): boolean {
        return itemTypeA === itemTypeB;
    }

    private performInventorySwap(
        channelId: string,
        player: SessionParticipant,
        itemToPickup: WorldObject,
        itemToDiscard: ItemType,
        position: GridCoordinate,
    ): boolean {
        return this.swapInventoryItem({
            channelId,
            player,
            itemToPickup,
            itemToDiscard,
            position,
        });
    }

    private createSuccessResponse(channelId: string, playerId: string, inventory: ItemType[]): PlayerInventoryChoiceResponseDto {
        return {
            channelId,
            playerId,
            updatedItems: [...inventory],
            success: true,
        };
    }

    private createFailureResponse(channelId: string, playerId: string, inventory: ItemType[] = []): PlayerInventoryChoiceResponseDto {
        return {
            channelId,
            playerId,
            updatedItems: [...inventory],
            success: false,
        };
    }

    private checkForItemPickup(channelId: string, playerId: string, position: GridCoordinate): boolean {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return false;
        }

        const player = session.participants.find((p) => p.id === playerId);
        if (!player) {
            return false;
        }

        const itemsAtPosition = this.getPickableItemsAtPosition(session.worldMap.objects, position);
        if (itemsAtPosition.length === 0) {
            return false;
        }

        return this.processItemPickup(channelId, player, itemsAtPosition[0]);
    }

    private setupEventListeners(): void {
        const positionUpdatedSub = this.eventBus.on(PlayerEventType.PositionUpdated, this.handlePositionUpdate.bind(this), this.subscriberId);
        this.eventSubscriptions.add(positionUpdatedSub);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private handlePositionUpdate(data: PlayerPositionUpdatedEvent): void {
        this.checkForItemPickup(data.channelId, data.playerId, data.positionUpdate);
    }

    private getPickableItemsAtPosition(objects: WorldObject[], position: GridCoordinate): WorldObject[] {
        return objects.filter((obj) => this.isObjectAtPosition(obj, position) && this.isItemPickable(obj));
    }

    private isObjectAtPosition(object: WorldObject, position: GridCoordinate): boolean {
        return object.position.row === position.row && object.position.col === position.col;
    }

    private isItemPickable(object: WorldObject): boolean {
        return !NON_PICKABLE_ITEM_TYPES.includes(object.type);
    }

    private processItemPickup(channelId: string, player: SessionParticipant, itemToPickup: WorldObject): boolean {
        const isInventoryFull = player.inventory.length >= MAX_INVENTORY_SIZE;

        if (isInventoryFull) {
            this.requestInventoryChoice(channelId, player, itemToPickup);
            return false;
        }

        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return false;
        }

        const itemIndex = this.findItemIndex(session.worldMap.objects, itemToPickup);
        if (itemIndex === -1) {
            return false;
        }

        player.inventory.push(itemToPickup.type);
        this.removeItemFromWorld(channelId, itemToPickup, player.id);
        this.emitItemPickupEvent(channelId, player.id, itemToPickup);

        return true;
    }

    private getSessionAndPlayerData(channelId: string, playerId: string) {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return null;
        }

        const player = session.participants.find((p) => p.id === playerId);
        if (!player) {
            return null;
        }

        return { session, player };
    }

    private getItemsAtPosition(objects: WorldObject[], position: GridCoordinate): WorldObject[] {
        return objects.filter((obj) => this.isObjectAtPosition(obj, position));
    }

    private swapInventoryItem(params: SwapInventoryItemParams): boolean {
        const { channelId, player, itemToPickup, itemToDiscard, position } = params;

        if (!player.inventory.includes(itemToDiscard)) {
            return false;
        }

        player.inventory = player.inventory.filter((item) => item !== itemToDiscard);

        this.emitItemRemovedEvent(channelId, player.id, itemToDiscard);

        player.inventory.push(itemToPickup.type);

        this.enforceInventorySizeLimit(player);
        this.removeItemFromWorld(channelId, itemToPickup, player.id);
        this.addDiscardedItemToWorld(channelId, itemToDiscard, position, player.id);
        this.emitItemPickupEvent(channelId, player.id, itemToPickup);

        return true;
    }

    private enforceInventorySizeLimit(player: SessionParticipant): void {
        if (player.inventory.length > MAX_INVENTORY_SIZE) {
            player.inventory = player.inventory.slice(-MAX_INVENTORY_SIZE);
        }
    }

    private addDiscardedItemToWorld(channelId: string, itemType: ItemType, position: GridCoordinate, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return;
        }

        const rejectedItem: WorldObject = {
            type: itemType,
            position: { ...position },
        };

        session.worldMap.objects.push(rejectedItem);
        this.emitBoardChangedEvent(channelId, rejectedItem, BoardChangeOperation.Added, playerId);
    }

    private requestInventoryChoice(channelId: string, player: SessionParticipant, newItem: WorldObject): void {
        const inventoryFullEvent: PlayerInventoryFullEvent = {
            type: PlayerEventType.InventoryFull,
            channelId,
            playerId: player.id,
            currentItems: [...player.inventory],
            newItemType: newItem.type,
            position: newItem.position,
        };

        this.eventBus.emit(PlayerEventType.InventoryFull, inventoryFullEvent);
    }

    private removeItemFromWorld(channelId: string, item: WorldObject, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return;
        }

        const itemIndex = this.findItemIndex(session.worldMap.objects, item);
        if (itemIndex === -1) {
            return;
        }

        session.worldMap.objects.splice(itemIndex, 1);
        this.emitBoardChangedEvent(channelId, item, BoardChangeOperation.Removed, playerId);
    }

    private findItemIndex(objects: WorldObject[], item: WorldObject): number {
        return objects.findIndex((obj) => this.isObjectAtPosition(obj, item.position) && obj.type === item.type);
    }

    private emitBoardChangedEvent(channelId: string, item: WorldObject, operation: BoardChangeOperation, playerId: string): void {
        const boardChangedEvent: BoardChangedEvent = {
            type: WorldGridEventType.BoardChanged,
            channelId,
            operationType: operation,
            targetElement: {
                position: item.position,
                itemType: item.type,
            },
            playerId,
        };

        this.eventBus.emit(WorldGridEventType.BoardChanged, boardChangedEvent);
    }

    private emitItemPickupEvent(channelId: string, playerId: string, item: WorldObject): void {
        const itemPickupEvent: PlayerItemPickupEvent = {
            type: PlayerEventType.ItemPickup,
            channelId,
            playerId,
            itemType: item.type,
            position: item.position,
        };

        this.eventBus.emit(PlayerEventType.ItemPickup, itemPickupEvent);
    }

    /**
     * Émet un événement de suppression d'objet
     * @param channelId L'ID du canal
     * @param playerId L'ID du joueur
     * @param itemType Le type d'objet supprimé
     */
    private emitItemRemovedEvent(channelId: string, playerId: string, itemType: ItemType): void {
        const itemRemovedEvent = {
            type: 'PLAYER_ITEM_REMOVED',
            channelId,
            playerId,
            itemType,
        };

        // @ts-expect-error - Utilisation d'un événement personnalisé non défini dans GameEventType
        this.eventBus.emit('PLAYER_ITEM_REMOVED', itemRemovedEvent);
    }
}
