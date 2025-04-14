import { MAX_INVENTORY_SIZE, NON_PICKABLE_ITEM_TYPES } from '@app/modules/live-session/constants/item-pickup.constants';
import {
    BoardChangedEvent,
    PlayerInventoryChoiceEvent,
    PlayerInventoryFullEvent,
    PlayerItemPickupEvent,
    PlayerPositionUpdatedEvent,
} from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, WorldGridEventType } from '@app/modules/live-session/events/event-types';
import { SwapInventoryItemParams } from '@app/modules/live-session/interfaces/game-mechanics.interfaces';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { WorldObject } from '@app/modules/live-session/models/world-map.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { BoardChangeOperation } from '@common/dtos/board-event.dto';
import { PlayerInventoryChoiceResponseDto } from '@common/dtos/player-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PlayerItemPickupService {
    private readonly subscriberId = 'player-item-pickup-service';

    constructor(
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly eventBus: EventBusService,
    ) {
        this.setupEventListeners();
    }

    handlePlayerInventoryChoice(data: PlayerInventoryChoiceEvent): PlayerInventoryChoiceResponseDto {
        const { channelId, playerId, itemToDiscard, position } = data;
        let success = false;
        let updatedItems: ItemType[] = [];

        const sessionData = this.getSessionAndPlayerData(channelId, playerId);
        if (!sessionData) {
            return { channelId, playerId, updatedItems, success };
        }

        const { session, player } = sessionData;
        updatedItems = [...player.inventory];
        const itemsAtPosition = this.getItemsAtPosition(session.worldMap.objects, position);

        if (itemsAtPosition.length === 0) {
            return { channelId, playerId, updatedItems, success };
        }

        const itemOnTile = itemsAtPosition[0];
        if (itemOnTile.type === itemToDiscard) {
            return { channelId, playerId, updatedItems: player.inventory, success: true };
        }

        success = this.swapInventoryItem({
            channelId,
            player,
            itemToPickup: itemOnTile,
            itemToDiscard,
            position,
        });

        if (success) {
            updatedItems = [...player.inventory];
        }

        return { channelId, playerId, updatedItems, success };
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
        this.eventBus.on(
            PlayerEventType.PositionUpdated,
            (data: PlayerPositionUpdatedEvent) => {
                this.handlePositionUpdate(data);
            },
            this.subscriberId,
        );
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
            return true;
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
}
