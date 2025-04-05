import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Observable } from 'rxjs';
import { CanvasItem, CanvasTile } from './canvas.interface';
import { SessionParticipant } from './player.interface';

export interface Position {
    row: number;
    col: number;
}
export interface GridCoordinate {
    row: number;
    col: number;
}

export interface TerrainTile {
    type: TileType;
    doorState?: DoorState;
}

export interface WorldObject {
    position: GridCoordinate;
    type: string;
}

export interface WorldMapData {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    participants: SessionParticipant[];
}

export interface MovementPathValidationResult {
    valid: boolean;
    path?: GridCoordinate[];
    cost?: number;
    newMovementPoints?: number;
}

export interface ContainerConfig {
    items: ContainerItem[];
}

export interface ContainerItem {
    stock: number;
    type: ItemType;
}

export interface ItemTrackingConfig {
    trackBy: (item: ContainerItem) => string;
}

export type GameAction = () => Observable<unknown>;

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

export interface GameEditionConfig {
    gameMode: GameMode;
    gameSize: GameSize;
    tiles?: CanvasTile[][];
    items?: CanvasItem[];
}

export interface GameMetadata {
    name: string;
    description: string;
}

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

export interface GameVisibilityAction {
    gameId: string;
    currentVisibility: boolean;
}
