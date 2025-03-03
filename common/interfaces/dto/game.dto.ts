import { GameMode } from '../../enums/game-mode.enum';
import { GameSize } from '../../enums/game-size.enum';
import { ItemType } from '../../enums/item.enum';
import { DoorState, TileType } from '../../enums/tile.enum';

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
    mode: GameMode;
    size: GameSize;
    name: string;
    description: string;
    tiles: TileDto[][];
    items: ItemDto[];
}
