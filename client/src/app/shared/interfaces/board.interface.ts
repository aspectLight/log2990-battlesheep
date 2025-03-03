import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Position } from '@common/interfaces/position.interface';

export interface BoardObserver {
    update(dirtyRegions: Set<Position>): void;
}

export interface BoardConfig {
    gameMode: GameMode;
    gameSize: GameSize;
    tiles?: CanvasTile[][];
    items?: CanvasItem[];
}

export interface BoardState {
    tiles: CanvasTile[][];
    items: CanvasItem[];
    dirtyRegions: Set<Position>;
}

export interface BoardValidationState {
    flagRequirement: boolean;
    spawnPointRequirements: boolean;
    minimumItemsRequirements: boolean;
    doorRequirements: boolean;
    surfaceRequirements: boolean;
    accessibility: boolean;
}
