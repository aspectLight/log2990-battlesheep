import { MouseButton } from '@app/enums/game.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Position } from './game.interface';

/**
 * Interface representing movement cost values for different tile types
 */
export interface TileValueMap {
    readonly [TileType.Ice]: number;
    readonly [TileType.Grass]: number;
    readonly [TileType.Door]: number;
    readonly [TileType.Water]: number;
    readonly [TileType.Wall]: number;
}

/**
 * Type for tile selection with null representing no selection
 */
export type TileSelection = TileType | null;
export const NO_SELECTION: TileSelection = null;

/**
 * Interface for canvas tile data
 */
export interface CanvasTile {
    type: TileType;
    position: Position;
    doorState?: DoorState;
}

/**
 * Interface for canvas item data
 */
export interface CanvasItem {
    position: Position;
    type: ItemType;
}

/**
 * Interface for canvas event data
 */
export interface CanvasEvent {
    clientX: number;
    clientY: number;
    target: EventTarget | null;
    preventDefault: () => void;
}

/**
 * Interface for drag data transfer
 */
export interface DragDataTransfer {
    dataType: string;
    data: string;
}

/**
 * Interface representing the state of mouse drag operations on the canvas
 */
export interface DragState {
    isMouseDown: boolean;
    lastPosition: Position | null;
    selectedItem: CanvasItem | null;
    button: MouseButton | null;
}

/**
 * Interface for cell dimensions in a grid-based canvas
 */
export interface CellDimensions {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/**
 * Interface for canvas coordinate tracking
 */
export interface CanvasCoordinate {
    x: number;
    y: number;
}

/**
 * Base options for all canvas renderers
 */
export interface BaseRenderOptions {
    clearBeforeDraw?: boolean;
}

/**
 * Specialized render options for different elements
 */
export type ItemRenderOptions = BaseRenderOptions;
export type PathRenderOptions = BaseRenderOptions;
export type TileRenderOptions = BaseRenderOptions;

/**
 * Canvas container style configuration
 */
export interface CanvasContainerConfig {
    position: string;
    width: string;
    height: string;
}

/**
 * Interface for canvas layers used in game rendering
 */
export interface CanvasLayers {
    tilesCanvas: HTMLCanvasElement;
    itemsCanvas: HTMLCanvasElement;
    highlightCanvas: HTMLCanvasElement;
    edgeHighlightCanvas: HTMLCanvasElement;
    infoCanvas: HTMLCanvasElement;
    pathCanvas: HTMLCanvasElement;
    avatarCanvas: HTMLCanvasElement;
    interactionCanvas: HTMLCanvasElement;
}

/**
 * Interface for canvas layers in edition mode
 */
export interface EditionCanvasLayers {
    tilesCanvas: HTMLCanvasElement;
    itemsCanvas: HTMLCanvasElement;
    interactionCanvas: HTMLCanvasElement;
}
