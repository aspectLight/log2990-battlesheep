import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class GridPositionService {
    private readonly logger = new Logger(GridPositionService.name);

    private readonly tileCosts: Record<TileType, number> = {
        [TileType.Ice]: 0,
        [TileType.Grass]: 1,
        [TileType.Door]: 1,
        [TileType.Water]: 2,
        [TileType.Wall]: -1,
    };

    isPositionOccupied(position: GridCoordinate, players: SessionParticipant[]): boolean {
        return players.some((player) => player.position.row === position.row && player.position.col === position.col);
    }

    isPositionBlocked(position: GridCoordinate, terrain: TerrainTile[][], objects: WorldObject[]): boolean {
        const tile = this.getTileAt(position, terrain);
        if (!tile) return true;

        if (tile.type === TileType.Wall) return true;

        const objectsAtPosition = objects.filter((obj) => obj.position.row === position.row && obj.position.col === position.col);

        const hasBlockingObject = objectsAtPosition.some((obj) => this.isBlockingObject(obj.type));
        if (hasBlockingObject) return true;

        if (tile.type === TileType.Door) {
            if (tile.doorState === DoorState.Closed) {
                this.logger.debug(`Door at (${position.row}, ${position.col}) is closed`);
                return true;
            }

            const hasDoorGate = objectsAtPosition.some((obj) => obj.type === ItemType.Gate);
            if (hasDoorGate) return true;
        }

        return false;
    }

    isOutOfBounds(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        return position.row < 0 || position.row >= terrain.length || position.col < 0 || position.col >= terrain[0].length;
    }

    getTileCost(tile: TerrainTile): number {
        return this.tileCosts[tile.type];
    }

    getTileAt(position: GridCoordinate, terrain: TerrainTile[][]): TerrainTile | null {
        if (this.isOutOfBounds(position, terrain)) {
            return null;
        }
        return terrain[position.row][position.col];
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

        const offsets = [
            { row: -1, col: 0 },
            { row: 1, col: 0 },
            { row: 0, col: -1 },
            { row: 0, col: 1 },
            { row: -1, col: -1 },
            { row: -1, col: 1 },
            { row: 1, col: -1 },
            { row: 1, col: 1 },
        ];

        for (const offset of offsets) {
            const position: GridCoordinate = {
                row: spawnPoint.row + offset.row,
                col: spawnPoint.col + offset.col,
            };

            if (!this.isPositionOccupied(position, players)) {
                return position;
            }
        }

        return {
            row: spawnPoint.row + 2,
            col: spawnPoint.col + 2,
        };
    }

    getDirections(): GridCoordinate[] {
        return [
            { row: -1, col: 0 }, // Up
            { row: 0, col: 1 }, // Right
            { row: 1, col: 0 }, // Down
            { row: 0, col: -1 }, // Left
        ];
    }

    private isBlockingObject(itemType: ItemType): boolean {
        const blockingTypes = [ItemType.Trap, ItemType.Gate];
        return blockingTypes.includes(itemType);
    }
}
