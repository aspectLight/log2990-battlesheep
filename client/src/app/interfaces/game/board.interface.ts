import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';

export interface BoardObserver {
    update(dirtyRegions: Set<Position>): Promise<void>;
}

export interface BaseBoardConfig {
    gameMode: GameMode;
    gameSize: GameSize;
}

export interface BoardConfig extends BaseBoardConfig {
    tiles?: CanvasTile[][];
    items?: CanvasItem[];
}

export interface BoardState {
    tiles: CanvasTile[][];
    items: CanvasItem[];
    dirtyRegions: Set<Position>;
}

export interface BoardValidationState {
    spawnPointRequirements: boolean;
    minimumItemsRequirements: boolean;
    doorRequirements: boolean;
    surfaceRequirements: boolean;
    accessibility: boolean;
}
