import { Injectable } from '@angular/core';
import { v4 as uuidv4 } from 'uuid';

import { CanvasItem, CanvasTile } from '@app/interfaces/canvas.interface';
import { BoardConfig, Position } from '@app/interfaces/game.interface';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { TerrainTileDto, WorldMapDto, WorldObjectDto } from '@common/dtos/game-event.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class GameInitMapper {
    mapToBoardConfig(worldMap: WorldMapDto): BoardConfig {
        return {
            gameMode: GameMode.Classic,
            gameSize: worldMap.size,
            tiles: this.mapTerrainToTiles(worldMap.terrain),
            items: this.mapObjectsToItems(worldMap.objects),
        };
    }

    private mapTerrainToTiles(terrain: TerrainTileDto[][]): CanvasTile[][] {
        return terrain.map((row: TerrainTileDto[]) =>
            row.map((tile: TerrainTileDto) => {
                const canvasTile: CanvasTile = {
                    type: tile.type,
                    position: this.mapGridCoordinateToPosition(tile.position),
                };

                if (tile.type === TileType.Door) {
                    canvasTile.doorState = tile.doorState ?? DoorState.Open;
                }

                return canvasTile;
            }),
        );
    }

    private mapObjectsToItems(objects: WorldObjectDto[]): CanvasItem[] {
        return objects.map((obj: WorldObjectDto) => ({
            id: uuidv4(),
            type: obj.type,
            position: this.mapGridCoordinateToPosition(obj.position),
        }));
    }

    private mapGridCoordinateToPosition(coord: GridCoordinateDto): Position {
        return {
            row: coord.row,
            col: coord.col,
        };
    }
}
