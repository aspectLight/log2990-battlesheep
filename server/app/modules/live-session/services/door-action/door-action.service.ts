import { AvailableAction } from '@app/modules/live-session/interfaces/game-mechanics.interfaces';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Injectable } from '@nestjs/common';

@Injectable()
export class DoorActionService {
    getDoorActions(adjacentPositions: GridCoordinate[], terrain: TerrainTile[][], allPlayers: SessionParticipant[]): AvailableAction[] {
        const doorActions: AvailableAction[] = [];
        const playerPosition = this.getPlayerPositionFromAdjacentPositions(adjacentPositions);
        if (!playerPosition) return doorActions;

        for (const position of adjacentPositions) {
            const tile = this.getTileAt(position, terrain);
            if (!this.isValidDoorTile(tile)) continue;

            if (this.canToggleDoor(position, playerPosition, tile, allPlayers)) {
                doorActions.push({
                    type: GameplayActionType.ToggleDoor,
                    targetPosition: position,
                });
            }
        }

        return doorActions;
    }

    private getTileAt(position: GridCoordinate, terrain: TerrainTile[][]): TerrainTile | null {
        const { row, col } = position;
        const isOutOfBounds = row < 0 || col < 0 || row >= terrain.length || !terrain[row] || col >= terrain[row].length;
        return isOutOfBounds ? null : terrain[row][col];

    }

    private isValidDoorTile(tile: TerrainTile | null): boolean {
        return !!tile && tile.type === TileType.Door;
    }

    private canToggleDoor(position: GridCoordinate, playerPosition: GridCoordinate, tile: TerrainTile, allPlayers: SessionParticipant[]): boolean {
        if (position.col !== playerPosition.col || position.row === playerPosition.row) {
            return false;
        }

        const isPlayerOnDoor = allPlayers.some((p) => !p.hasAbandoned && p.position.row === position.row && p.position.col === position.col);

        return !(isPlayerOnDoor && tile.doorState === DoorState.Open);
    }

    private getPlayerPositionFromAdjacentPositions(adjacentPositions: GridCoordinate[]): GridCoordinate | null {
        if (adjacentPositions.length === 0) return null;

        const rowSum = adjacentPositions.reduce((sum, pos) => sum + pos.row, 0);
        const colSum = adjacentPositions.reduce((sum, pos) => sum + pos.col, 0);

        return {
            row: Math.round(rowSum / adjacentPositions.length),
            col: Math.round(colSum / adjacentPositions.length),
        };
    }
}
