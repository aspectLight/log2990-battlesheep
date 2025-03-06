import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { CanvasItem, CanvasTile } from '@shared/interfaces/canvas/canvas.interface';
import { Position } from '@shared/interfaces/common/position.interface';

export interface BoardObserver {
    update(dirtyRegions: Set<Position>): Promise<void>;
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
