import { PositionDto } from '@common/dtos/position.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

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
    readonly mapImageUrl: string;
    readonly lastModified: Date;
    readonly visibility: boolean;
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
    readonly tiles: TileDto[][];
    readonly items: ItemDto[];
}

export interface UpdateGameVisibilityDto {
    readonly visibility: boolean;
}
