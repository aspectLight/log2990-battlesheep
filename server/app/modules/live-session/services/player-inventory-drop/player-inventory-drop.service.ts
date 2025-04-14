import { MAX_INVENTORY_DROP_SEARCH_RADIUS } from '@app/modules/live-session/constants/item-pickup.constants';
import { CombatEndedEvent, PlayerAbandonedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEndReasonType, CombatEventType, PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { BoardChangeOperation, WorldGridEventType } from '@common/dtos/board-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

@Injectable()
export class PlayerInventoryDropService implements OnModuleInit, OnModuleDestroy {
    private readonly subscriberId = 'player-inventory-drop-service';

    constructor(
        private readonly eventBus: EventBusService,
        private readonly playerManager: PlayerManager,
        private readonly sessionOrchestrator: LiveSessionOrchestrator,
    ) {}

    onModuleInit(): void {
        this.setupEventListeners();
    }

    onModuleDestroy(): void {
        this.eventBus.unsubscribeAll(this.subscriberId);
    }

    private setupEventListeners(): void {
        this.eventBus.on(
            PlayerAbandonmentType.PlayerAbandoned,
            (event: PlayerAbandonedEvent) => {
                this.handlePlayerAbandoned(event);
            },
            this.subscriberId,
        );

        this.eventBus.on(
            CombatEventType.CombatEnded,
            (event: CombatEndedEvent) => {
                this.handleCombatEnded(event);
            },
            this.subscriberId,
        );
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
        const session = this.sessionOrchestrator.getSession(channelId);
        if (!session) {
            return;
        }

        if (player.inventory.length === 0) {
            return;
        }

        const terrain = session.worldMap.terrain;
        const objects = session.worldMap.objects;
        const startPosition = player.position;
        const participants = session.participants;

        const inventory = [...player.inventory];

        player.inventory = [];

        for (const itemType of inventory) {
            const validPosition = this.findValidPositionForItem(startPosition, terrain, objects, participants);

            if (validPosition) {
                this.addItemToWorld(channelId, itemType, validPosition, player.id);
            }
        }
    }

    private findValidPositionForItem(
        startPosition: GridCoordinate,
        terrain: TerrainTile[][],
        objects: WorldObject[],
        participants: SessionParticipant[],
    ): GridCoordinate | null {
        if (this.isValidPositionForItem(startPosition, terrain, objects, participants)) {
            return startPosition;
        }

        for (let radius = 1; radius <= MAX_INVENTORY_DROP_SEARCH_RADIUS; radius++) {
            const validPositions = this.getPositionsInRadius(startPosition, radius).filter((pos) =>
                this.isValidPositionForItem(pos, terrain, objects, participants),
            );

            if (validPositions.length > 0) {
                return validPositions[0];
            }
        }

        return null;
    }

    private isValidPositionForItem(
        pos: GridCoordinate,
        terrain: TerrainTile[][],
        objects: WorldObject[],
        participants: SessionParticipant[],
    ): boolean {
        if (pos.row < 0 || pos.row >= terrain.length || pos.col < 0 || pos.col >= terrain[0].length) {
            return false;
        }

        const itemExists = objects.some((obj) => obj.position.row === pos.row && obj.position.col === pos.col);
        const playerExists = participants.some((participant) => participant.position.row === pos.row && participant.position.col === pos.col);
        const tile = terrain[pos.row][pos.col];

        if (itemExists || playerExists) {
            return false;
        }

        if (tile.type === TileType.Wall) {
            return false;
        }

        if (tile.type === TileType.Door && tile.doorState === DoorState.Closed) {
            return false;
        }

        return true;
    }

    private getPositionsInRadius(center: GridCoordinate, radius: number): GridCoordinate[] {
        const positions: GridCoordinate[] = [];

        for (let r = center.row - radius; r <= center.row + radius; r++) {
            for (let c = center.col - radius; c <= center.col + radius; c++) {
                if (r === center.row && c === center.col) continue;

                const distance = Math.abs(r - center.row) + Math.abs(c - center.col);
                if (distance <= radius) {
                    positions.push({ row: r, col: c });
                }
            }
        }

        return positions.sort((a, b) => {
            const distA = Math.abs(a.row - center.row) + Math.abs(a.col - center.col);
            const distB = Math.abs(b.row - center.row) + Math.abs(b.col - center.col);
            return distA - distB;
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
}
