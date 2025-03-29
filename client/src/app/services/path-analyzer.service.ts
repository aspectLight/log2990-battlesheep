import { Injectable } from '@angular/core';
import { GridCoordinate } from '@app/models/coordinates.model';
import { SessionParticipant } from '@app/models/participant.model';
import { TerrainTile, WorldObject } from '@app/models/world-map.model';
import { DoorState, TileType } from '@common/enums/tile.enum';

export interface TerrainContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    objectMap?: Map<string, WorldObject>;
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

export interface PathValidationParams {
    path: GridCoordinate[];
    availablePoints: number;
    pathCost: number;
}

export interface DestinationValidationParams {
    destination: GridCoordinate;
    validDestinations: GridCoordinate[];
}

export interface TeleportValidationParams {
    destination: GridCoordinate;
    terrainContext: TerrainContext;
    otherPlayers?: SessionParticipant[];
}

@Injectable({
    providedIn: 'root',
})
export class PathAnalyzerService {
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

    isValidTeleportDestination(params: TeleportValidationParams): boolean {
        const { destination, terrainContext, otherPlayers } = params;

        const positionParams: PositionValidationParams = {
            position: destination,
            terrainContext,
            otherPlayers,
        };

        return this.isValidPositionForPath(positionParams);
    }

    isValidDestination(params: DestinationValidationParams): boolean {
        const { destination, validDestinations } = params;

        return validDestinations.some((pos) => pos.row === destination.row && pos.col === destination.col);
    }

    isPathValid(params: PathValidationParams): boolean {
        const { path, availablePoints, pathCost } = params;

        if (path.length === 0) {
            return false;
        }

        if (pathCost > availablePoints) {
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
