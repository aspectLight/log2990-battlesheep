import { Injectable, inject } from '@angular/core';
import { TILE_MOVEMENT_COSTS } from '@app/constants/pathfinding.constants';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldObject } from '@app/interfaces/game/game-state.interface';
import { TerrainTile } from '@app/interfaces/game/terrain.interface';
import { PositionValidationParams } from '@app/interfaces/movement/pathfinding.interface';
import { SessionParticipant } from '@app/interfaces/player/player-state.interface';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class PathAnalyzerService {
    private readonly tileCosts: Record<TileType, number> = TILE_MOVEMENT_COSTS;
    private readonly inventoryService = inject(PlayerInventoryService);

    calculateMovementCost(position: GridCoordinate, terrain: TerrainTile[][]): number {
        const tile = terrain[position.row][position.col];
        return this.getTileCost(tile);
    }

    getTileCost(tile: TerrainTile): number {
        if (tile.type === TileType.Wall) {
            return this.hasBoosterItem() ? 1 : -1;
        }

        return this.tileCosts[tile.type];
    }

    isPositionOccupiedByPlayer(position: GridCoordinate, players: SessionParticipant[]): boolean {
        return players.some((player) => !player.hasAbandoned && player.position.row === position.row && player.position.col === position.col);
    }

    isOutOfBounds(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        return position.row < 0 || position.row >= terrain.length || position.col < 0 || position.col >= terrain[0].length;
    }

    getPositionKey(pos: GridCoordinate): string {
        return `${pos.row},${pos.col}`;
    }

    createObjectMap(objects: WorldObject[]): Map<string, WorldObject> {
        const objectMap = new Map<string, WorldObject>();
        for (const obj of objects) {
            objectMap.set(this.getPositionKey(obj.position), obj);
        }
        return objectMap;
    }

    isSamePosition(a: GridCoordinate, b: GridCoordinate): boolean {
        return a.row === b.row && a.col === b.col;
    }

    isValidPositionForPath(params: PositionValidationParams): boolean {
        const { position, terrainContext, otherPlayers } = params;

        if (this.isOutOfBounds(position, terrainContext.terrain)) return false;
        if (!this.isTraversableTile(position, terrainContext.terrain)) return false;
        if (otherPlayers && this.isPositionOccupiedByPlayer(position, otherPlayers)) return false;
        if (!this.isDoorAccessible(position, terrainContext.terrain)) return false;

        return true;
    }

    private isTraversableTile(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        if (this.isOutOfBounds(position, terrain)) {
            return false;
        }

        const tile = terrain[position.row][position.col];

        if (tile.type === TileType.Wall && this.hasBoosterItem()) {
            return true;
        }

        const tileCost = this.getTileCost(tile);
        return tileCost !== -1;
    }

    private isDoorAccessible(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        const tile = terrain[position.row][position.col];
        return tile.type !== TileType.Door || tile.doorState !== DoorState.Closed;
    }

    private hasBoosterItem(): boolean {
        return this.inventoryService.getInventoryItemTypes().includes(ItemType.Booster);
    }
}
