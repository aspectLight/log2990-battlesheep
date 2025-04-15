import { Injectable } from '@angular/core';
import { TILE_MOVEMENT_COSTS } from '@app/constants/pathfinding.constants';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldObject } from '@app/interfaces/game/game-state.interface';
import { TerrainTile } from '@app/interfaces/game/terrain.interface';
import { PositionValidationParams } from '@app/interfaces/movement/pathfinding.interface';
import { SessionParticipant } from '@app/interfaces/player/player-state.interface';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class PathAnalyzerService {
    private readonly tileCosts: Record<TileType, number> = TILE_MOVEMENT_COSTS;

    calculateMovementCost(position: GridCoordinate, terrain: TerrainTile[][]): number {
        const tile = terrain[position.row][position.col];
        return this.getTileCost(tile);
    }

    getTileCost(tile: TerrainTile, player?: SessionParticipant): number {
        // Cas spécial pour les tuiles d'eau avec piège
        if (player?.inventory && tile.type === TileType.Water) {
            const hasTrap = player.inventory.some((itemType) => itemType === ItemType.Trap);
            if (hasTrap) {
                return 0;
            }
        }

        // Cas spécial pour les murs et portes fermées avec gate
        if (player?.inventory && (tile.type === TileType.Wall || (tile.type === TileType.Door && tile.doorState === DoorState.Closed))) {
            const hasGate = player.inventory.some((itemType) => itemType === ItemType.Gate);
            if (hasGate) {
                return 1;
            }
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

        if (this.isOutOfBounds(position, terrainContext.terrain)) {
            return false;
        }

        if (!this.isTraversableTile(position, terrainContext.terrain)) {
            return false;
        }

        if (otherPlayers && this.isPositionOccupiedByPlayer(position, otherPlayers)) {
            return false;
        }

        if (!this.isDoorAccessible(position, terrainContext.terrain)) {
            return false;
        }

        return true;
    }

    private isTraversableTile(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        const tile = terrain[position.row][position.col];
        const tileCost = this.getTileCost(tile);
        return tileCost !== -1;
    }

    private isDoorAccessible(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        const tile = terrain[position.row][position.col];

        if (tile.type === TileType.Door) {
            return tile.doorState !== DoorState.Closed;
        }

        return true;
    }
}
