import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { Observable } from 'rxjs';
import { CanvasItem, CanvasTile } from './canvas.interface';

/**
 * Interface for position coordinates on a grid
 */
export interface Position {
    row: number;
    col: number;
}

/**
 * Interface for container configuration
 */
export interface ContainerConfig {
    items: ContainerItem[];
}

/**
 * Interface for container items
 */
export interface ContainerItem {
    stock: number;
    type: ItemType;
}

/**
 * Interface for item tracking configuration
 */
export interface ItemTrackingConfig {
    trackBy: (item: ContainerItem) => string;
}

/**
 * Interface for game actions
 */
export type GameAction = () => Observable<unknown>;

/**
 * Interface for game board observer pattern
 */
export interface BoardObserver {
    update(dirtyRegions: Set<Position>): Promise<void>;
}

/**
 * Interface for board configuration
 */
export interface BoardConfig {
    gameMode: GameMode;
    gameSize: GameSize;
    tiles?: CanvasTile[][];
    items?: CanvasItem[];
}

/**
 * Interface for board state
 */
export interface BoardState {
    tiles: CanvasTile[][];
    items: CanvasItem[];
    dirtyRegions: Set<Position>;
}

/**
 * Interface for board validation state
 */
export interface BoardValidationState {
    flagRequirement: boolean;
    spawnPointRequirements: boolean;
    minimumItemsRequirements: boolean;
    doorRequirements: boolean;
    surfaceRequirements: boolean;
    accessibility: boolean;
}

/**
 * Interface for game edition configuration
 */
export interface GameEditionConfig {
    gameMode: GameMode;
    gameSize: GameSize;
    tiles?: CanvasTile[][];
    items?: CanvasItem[];
}

/**
 * Interface for game metadata
 */
export interface GameMetadata {
    name: string;
    description: string;
}

/**
 * Interface for game metadata validation results
 */
export interface GameMetadataValidation {
    name: {
        valid: boolean;
        errors: string[];
    };
    description: {
        valid: boolean;
        errors: string[];
    };
}

/**
 * Interface for game display information
 */
export interface GameDisplay {
    readonly id: string;
    readonly name: string;
    readonly mode: GameMode;
    readonly size: GameSize;
    readonly description: string;
    readonly mapImageUrl: string;
    readonly lastModified: Date;
    visibility: boolean;
}

/**
 * Interface for game visibility action
 */
export interface GameVisibilityAction {
    gameId: string;
    currentVisibility: boolean;
}
