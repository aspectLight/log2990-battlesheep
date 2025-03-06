import { GameMode } from '../enums/game-mode.enum';
import { GameSize } from '../enums/game-size.enum';
import { ItemType } from '../enums/item.enum';
import { DoorState, TileType } from '../enums/tile.enum';

export interface PositionDto {
    row: number;
    col: number;
}

export interface TileDto {
    position: PositionDto;
    type: TileType;
    doorState?: DoorState;
}

export interface ItemDto {
    position: PositionDto;
    type: ItemType;
}

export interface GameDto {
    id: string;
    mode: GameMode;
    size: GameSize;
    name: string;
    description: string;
    tiles: TileDto[][];
    items: ItemDto[];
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

export interface VisibilityDto {
    visibility: boolean;
}
