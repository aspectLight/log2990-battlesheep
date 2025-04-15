import { ADJACENT_POSITIONS, CARDINAL_DIRECTIONS, DEFAULT_FALLBACK_POSITION } from '@app/modules/live-session/constants/grid.constants';
import { TILE_COSTS } from '@app/modules/live-session/constants/movement.constants';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class GridPositionService {
    private readonly logger = new Logger(GridPositionService.name);

    isPositionOccupied(position: GridCoordinate, players: SessionParticipant[]): boolean {
        return players.some((player) => player.position.row === position.row && player.position.col === position.col);
    }

    isPositionBlocked(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        const tile = this.getTileAt(position, terrain);
        if (!tile) return true;

        const isBlocked = tile.type === TileType.Wall || (tile.type === TileType.Door && tile.doorState === DoorState.Closed);

        return isBlocked;
    }

    isOutOfBounds(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        return position.row < 0 || position.row >= terrain.length || position.col < 0 || position.col >= terrain[0].length;
    }

    getTileCost(tile: TerrainTile, player?: SessionParticipant): number {
        this.logger.debug(`[GridPositionService] getTileCost - tile: ${tile.type} - player: ${player?.inventory}`);
        if (player?.inventory && tile.type === TileType.Water) {
            const hasTrap = player.inventory.some((itemType) => itemType === ItemType.Trap);
            if (hasTrap) {
                return 0;
            }
        }

        // if (player?.inventory && (tile.type === TileType.Wall || (tile.type === TileType.Door && tile.doorState === DoorState.Closed))) {
        //     const hasGate = player.inventory.some((itemType) => itemType === ItemType.Gate);
        //     if (hasGate) {
        //         return 1;
        //     }
        // }

        if (tile.type === TileType.Wall) {
            return 0;
        }

        return TILE_COSTS[tile.type];
    }

    getTileAt(position: GridCoordinate, terrain: TerrainTile[][]): TerrainTile | null {
        return this.isOutOfBounds(position, terrain) ? null : terrain[position.row][position.col];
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

    findRespawnPosition(spawnPoint: GridCoordinate, players: SessionParticipant[]): GridCoordinate {
        if (!this.isPositionOccupied(spawnPoint, players)) {
            return { ...spawnPoint };
        }

        const adjacentPosition = this.findFreeAdjacentPosition(spawnPoint, players);
        const fallbackPosition = {
            row: spawnPoint.row + DEFAULT_FALLBACK_POSITION.row,
            col: spawnPoint.col + DEFAULT_FALLBACK_POSITION.col,
        };

        return adjacentPosition ?? fallbackPosition;
    }

    getDirections(): GridCoordinate[] {
        return CARDINAL_DIRECTIONS;
    }

    private findFreeAdjacentPosition(spawnPoint: GridCoordinate, players: SessionParticipant[]): GridCoordinate | null {
        for (const offset of ADJACENT_POSITIONS) {
            const position = {
                row: spawnPoint.row + offset.row,
                col: spawnPoint.col + offset.col,
            };

            if (!this.isPositionOccupied(position, players)) {
                return position;
            }
        }

        return null;
    }
}
