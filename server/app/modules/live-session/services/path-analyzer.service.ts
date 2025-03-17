import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Injectable, Logger } from '@nestjs/common';

export interface TerrainContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    objectMap: Map<string, WorldObject>;
}

export interface PositionValidationParams {
    position: GridCoordinate;
    terrainContext: TerrainContext;
    otherPlayers?: SessionParticipant[];
}

export interface DoorCheckParams {
    position: GridCoordinate;
    tileType: TileType;
    objects: WorldObject[];
}

@Injectable()
export class PathAnalyzerService {
    private readonly logger = new Logger(PathAnalyzerService.name);

    private readonly tileCosts: Record<TileType, number> = {
        [TileType.Ice]: 0,
        [TileType.Grass]: 1,
        [TileType.Door]: 1,
        [TileType.Water]: 2,
        [TileType.Wall]: -1,
    };

    calculateMovementCost(position: GridCoordinate, terrain: TerrainTile[][]): number {
        const tile = terrain[position.row][position.col];
        return this.getTileCost(tile);
    }

    getTileCost(tile: TerrainTile): number {
        return this.tileCosts[tile.type];
    }

    isPositionOccupiedByPlayer(position: GridCoordinate, players: SessionParticipant[]): boolean {
        return players.some((player) => !player.hasAbandoned && player.position.row === position.row && player.position.col === position.col);
    }

    isOutOfBounds(position: GridCoordinate, terrain: TerrainTile[][]): boolean {
        return position.row < 0 || position.row >= terrain.length || position.col < 0 || position.col >= terrain[0].length;
    }

    isBlockingObject(itemType: ItemType): boolean {
        const blockingTypes = [ItemType.Trap, ItemType.Gate];
        return blockingTypes.includes(itemType);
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
        const { terrain, objectMap } = terrainContext;

        if (this.isOutOfBounds(position, terrain)) {
            return false;
        }

        const tile = terrain[position.row][position.col];

        const tileCost = this.getTileCost(tile);
        if (tileCost === -1) {
            return false;
        }

        if (otherPlayers && this.isPositionOccupiedByPlayer(position, otherPlayers)) {
            this.logger.debug(`Position (${position.row}, ${position.col}) is occupied by a player`);
            return false;
        }

        const posKey = this.getPositionKey(position);
        const object = objectMap.get(posKey);
        if (object && this.isBlockingObject(object.type)) {
            this.logger.debug(`Position (${position.row}, ${position.col}) is blocked by object ${object.type}`);
            return false;
        }

        if (tile.type === TileType.Door) {
            const doorParams: DoorCheckParams = {
                position,
                tileType: tile.type,
                objects: terrainContext.objects,
            };
            if (this.hasDoorGate(doorParams)) {
                return false;
            }
        }

        return true;
    }

    private hasDoorGate(params: DoorCheckParams): boolean {
        const { position, objects } = params;

        const doorObjects = objects.filter(
            (obj) => obj.position.row === position.row && obj.position.col === position.col && obj.type === ItemType.Gate,
        );

        if (doorObjects.length > 0) {
            this.logger.debug(`Position (${position.row}, ${position.col}) has a closed door`);
            return true;
        }

        return false;
    }
}
