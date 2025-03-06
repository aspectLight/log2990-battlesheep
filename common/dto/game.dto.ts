import { GameMode } from '../enums/game-mode.enum';
import { GameSize } from '../enums/game-size.enum';
import { ItemType } from '../enums/item.enum';
import { DoorState, TileType } from '../enums/tile.enum';

export interface PositionDto {
    readonly row: number;
    readonly col: number;
}

export interface TileDto {
    readonly position: PositionDto;
    readonly type: TileType;
    readonly doorState?: DoorState;
}

export interface ItemDto {
    readonly position: PositionDto;
    readonly type: ItemType;
}

export interface GameDto {
    readonly id: string;
    readonly mode: GameMode;
    readonly size: GameSize;
    readonly name: string;
    readonly description: string;
    readonly tiles: TileDto[][];
    readonly items: ItemDto[];
}

export interface CreateGameDto {
    readonly mode: GameMode;
    readonly size: GameSize;
    readonly name: string;
    readonly description: string;
    readonly tiles: TileDto[][];
    readonly items: ItemDto[];
    readonly image: string;
}

export interface UpdateGameDto {
    readonly mode: GameMode;
    readonly size: GameSize;
    readonly name: string;
    readonly description: string;
    readonly tiles: TileDto[][];
    readonly items: ItemDto[];
    readonly image: string;
}

export interface DisplayGameDto {
    readonly id: string;
    readonly name: string;
    readonly mode: GameMode;
    readonly size: GameSize;
    readonly description: string;
    readonly mapImageUrl: string;
    readonly lastModified: Date;
    readonly visibility: boolean;
}

export interface UpdateGameVisibilityDto {
    readonly visibility: boolean;
}
