import { GameMode, GameSize, GameVisibility } from '@common/enums/game';
import { MapGrid } from '@common/interfaces/map-grid.interface';

export interface BaseUpdateGameDto {}
export interface CreateGameDto {
    name: string;
    mode: GameMode;
    mapSize: GameSize;
    map: MapGrid;
    description: string;
    mapImageUrl: string;
}

export interface GameDto {
    name: string;
    mode: GameMode;
    mapSize: GameSize;
    map: MapGrid;
    description: string;
    mapImageUrl: string;
    visibility: boolean;
}

export interface DisplayGameDto {
    readonly id: string;
    readonly name: string;
    readonly mode: GameMode;
    readonly mapSize: GameSize;
    readonly description: string;
    readonly mapImageUrl: string;
    readonly lastModified: Date;
    readonly visibility: boolean;
}
export interface UpdateGameVisibilityDto extends BaseUpdateGameDto {
    visibility: GameVisibility;
}
