import { TILE_COSTS } from '@app/modules/live-session/constants/movement.constants';
import {
    DestinationValidationParams,
    PathValidationParams,
    PositionValidationParams,
    TeleportValidationParams,
} from '@app/modules/live-session/interfaces/validation-result.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PathAnalyzerService {
    calculateMovementCost(position: GridCoordinate, terrain: TerrainTile[][]): number {
        const tile = terrain[position.row][position.col];
        return this.getTileCost(tile);
    }

    getTileCost(tile: TerrainTile, player?: SessionParticipant): number {
        if (player?.inventory && tile.type === TileType.Water) {
            const hasTrap = player.inventory.some((itemType) => itemType === ItemType.Trap);
            if (hasTrap) {
                return 0;
            }
        }

        if (player?.inventory && (tile.type === TileType.Wall || (tile.type === TileType.Door && tile.doorState === DoorState.Closed))) {
            const hasGate = player.inventory.some((itemType) => itemType === ItemType.Gate);
            if (hasGate) {
                return 1;
            }
        }

        return TILE_COSTS[tile.type];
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

        if (!this.isValidPositionForPath(positionParams)) {
            return false;
        }

        const objectMap = this.createObjectMap(terrainContext.objects);
        const positionKey = this.getPositionKey(destination);
        return !objectMap.has(positionKey);
    }

    isValidDestination(params: DestinationValidationParams): boolean {
        const { destination, validDestinations } = params;

        return validDestinations.some((pos) => pos.row === destination.row && pos.col === destination.col);
    }

    isPathValid(params: PathValidationParams): boolean {
        const { path, availablePoints, pathCost } = params;
        return path.length > 0 && pathCost <= availablePoints;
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
