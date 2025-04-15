import { MAX_INVENTORY_DROP_SEARCH_RADIUS } from '@app/modules/live-session/constants/item-pickup.constants';
import { CombatEndedEvent, PlayerAbandonedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEndReasonType, CombatEventType, PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/events.interfaces';
import { InventoryDropContext } from '@app/modules/live-session/interfaces/game-mechanics.interfaces';
import { GameSession } from '@app/modules/live-session/interfaces/room-management.interfaces';
import { ItemPositionSearchContext, ItemPositionValidationParams } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PathAnalyzerService } from '@app/modules/live-session/services/path-analyzer/path-analyzer.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { BoardChangeOperation, WorldGridEventType } from '@common/dtos/board-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

@Injectable()
export class PlayerInventoryDropService implements OnModuleInit, OnModuleDestroy {
    private readonly subscriberId = 'player-inventory-drop-service';
    private readonly eventSubscriptions = new Set<EventSubscription>();

    constructor(
        private readonly eventBus: EventBusService,
        private readonly playerManager: PlayerManager,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
        private readonly pathAnalyzer: PathAnalyzerService,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.cleanupEventListeners();
    }

    private setupEventListeners(): void {
        const playerAbandonedSub = this.eventBus.on(PlayerAbandonmentType.PlayerAbandoned, this.handlePlayerAbandoned.bind(this), this.subscriberId);
        this.eventSubscriptions.add(playerAbandonedSub);

        const combatEndedSub = this.eventBus.on(CombatEventType.CombatEnded, this.handleCombatEnded.bind(this), this.subscriberId);
        this.eventSubscriptions.add(combatEndedSub);
    }

    private cleanupEventListeners(): void {
        this.eventSubscriptions.forEach((sub) => sub.unsubscribe());
        this.eventSubscriptions.clear();
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private handlePlayerAbandoned(event: PlayerAbandonedEvent): void {
        const { channelId, playerId } = event;

        const player = this.playerManager.getPlayer(channelId, playerId);

        if (!player) {
            return;
        }

        if (player.inventory.length > 0) {
            this.dropPlayerInventory(channelId, player);
        }
    }

    private handleCombatEnded(event: CombatEndedEvent): void {
        const { channelId, endReason, loserId } = event;

        if (endReason === CombatEndReasonType.PlayerVictory) {
            const loser = this.playerManager.getPlayer(channelId, loserId);
            if (!loser) {
                return;
            }

            if (loser.inventory.length > 0) {
                this.dropPlayerInventory(channelId, loser);
            }
        }
    }

    private dropPlayerInventory(channelId: string, player: SessionParticipant): void {
        const session = this.sessionOrchestrator.getSession(channelId) as GameSession;
        if (!session) {
            return;
        }

        if (player.inventory.length === 0) {
            return;
        }

        const dropContext = this.createDropContext(session, player);
        this.processInventoryDrop(channelId, player, dropContext);
    }

    private createDropContext(session: GameSession, player: SessionParticipant): InventoryDropContext {
        return {
            terrain: session.worldMap.terrain,
            objects: session.worldMap.objects,
            participants: session.participants,
            startPosition: player.position,
            playerId: player.id,
        };
    }

    private processInventoryDrop(channelId: string, player: SessionParticipant, dropContext: InventoryDropContext): void {
        const inventory = [...player.inventory];
        player.inventory = [];

        for (const itemType of inventory) {
            this.emitItemRemovedEvent(channelId, player.id, itemType);

            this.processSingleItem(channelId, itemType, dropContext);
        }
    }

    private processSingleItem(channelId: string, itemType: ItemType, dropContext: InventoryDropContext): void {
        const { terrain, objects, participants, startPosition, playerId } = dropContext;

        const searchContext: ItemPositionSearchContext = {
            terrain,
            objects,
            participants,
        };

        const validPosition = this.findValidPositionForItem(startPosition, searchContext);

        if (validPosition) {
            this.addItemToWorld(channelId, itemType, validPosition, playerId);
        }
    }

    private findValidPositionForItem(startPosition: GridCoordinate, context: ItemPositionSearchContext): GridCoordinate | null {
        const validationParams: ItemPositionValidationParams = { pos: startPosition, context };
        if (this.isValidPositionForItem(validationParams)) {
            return startPosition;
        }

        for (let radius = 1; radius <= MAX_INVENTORY_DROP_SEARCH_RADIUS; radius++) {
            const validPositions = this.getPositionsInRadius(startPosition, radius).filter((pos) => this.isValidPositionForItem({ pos, context }));

            if (validPositions.length > 0) {
                return validPositions[0];
            }
        }

        return null;
    }

    private isValidPositionForItem(params: ItemPositionValidationParams): boolean {
        const { pos, context } = params;
        const { terrain, objects, participants } = context;

        if (this.pathAnalyzer.isOutOfBounds(pos, terrain)) {
            return false;
        }

        const itemExists = objects.some((obj) => obj.position.row === pos.row && obj.position.col === pos.col);
        if (itemExists) {
            return false;
        }

        if (this.pathAnalyzer.isPositionOccupiedByPlayer(pos, participants)) {
            return false;
        }

        const tile = terrain[pos.row][pos.col];
        if (tile.type === TileType.Wall) {
            return false;
        }

        if (!this.isDoorAccessible(pos, terrain)) {
            return false;
        }

        return true;
    }

    private isDoorAccessible(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        const tile = terrain[position.row][position.col];
        return tile.type === TileType.Door ? tile.doorState !== DoorState.Closed : true;
    }

    private getPositionsInRadius(center: GridCoordinate, radius: number): GridCoordinate[] {
        const positions: GridCoordinate[] = [];

        for (let currentRow = center.row - radius; currentRow <= center.row + radius; currentRow++) {
            for (let currentCol = center.col - radius; currentCol <= center.col + radius; currentCol++) {
                if (currentRow === center.row && currentCol === center.col) continue;

                const distance = Math.abs(currentRow - center.row) + Math.abs(currentCol - center.col);
                if (distance <= radius) {
                    positions.push({ row: currentRow, col: currentCol });
                }
            }
        }

        return positions.sort((firstPosition, secondPosition) => {
            const firstDistance = Math.abs(firstPosition.row - center.row) + Math.abs(firstPosition.col - center.col);
            const secondDistance = Math.abs(secondPosition.row - center.row) + Math.abs(secondPosition.col - center.col);
            return firstDistance - secondDistance;
        });
    }

    private addItemToWorld(channelId: string, itemType: ItemType, position: GridCoordinate, playerId: string): void {
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) return;

        const droppedItem: WorldObject = {
            type: itemType,
            position: { ...position },
        };

        session.worldMap.objects.push(droppedItem);

        const boardChangeEvent = {
            type: WorldGridEventType.BoardChanged,
            channelId,
            operationType: BoardChangeOperation.Added,
            targetElement: {
                position: droppedItem.position,
                itemType: droppedItem.type,
            },
            playerId,
        };

        this.eventBus.emit(WorldGridEventType.BoardChanged, boardChangeEvent);
    }

    /**
     * Émet un événement de suppression d'objet pour notifier les services intéressés
     * @param channelId L'ID du canal
     * @param playerId L'ID du joueur
     * @param itemType Le type d'objet supprimé
     */
    private emitItemRemovedEvent(channelId: string, playerId: string, itemType: ItemType): void {
        const itemRemovedEvent = {
            type: 'PLAYER_ITEM_REMOVED', // Utilisation d'une chaîne de caractères car l'événement n'est pas dans l'enum standard
            channelId,
            playerId,
            itemType,
        };

        // @ts-expect-error - Utilisation d'un événement personnalisé non défini dans GameEventType
        this.eventBus.emit('PLAYER_ITEM_REMOVED', itemRemovedEvent);
    }
}
