import { MouseButton } from '@app/enums/game.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Position } from './game.interface';

export interface LineParameters {
    dx: number;
    dy: number;
    distance: number;
    dotCount: number;
}

export interface InfoDisplay {
    position: Position;
    timeoutId: number;
}

export interface TooltipInfo {
    visible: boolean;
    text: string;
    x: number;
    y: number;
}

export interface PathRendererConfig {
    fillColor: string;
    strokeColor: string;
    dotRadius: number;
    turnDotRadius: number;
    dotSpacing: number;
    half: number;
    fullCircle: number;
    minTurnPathLength: number;
    innerDotRatio: number;
    lineWidth: number;
}

export interface TileValueMap {
    readonly [TileType.Ice]: number;
    readonly [TileType.Grass]: number;
    readonly [TileType.Door]: number;
    readonly [TileType.Water]: number;
    readonly [TileType.Wall]: number;
}

export interface CanvasTile {
    type: TileType;
    position: Position;
    doorState?: DoorState;
}

export interface CanvasItem {
    id: string;
    position: Position;
    type: ItemType;
}

export interface CanvasEvent {
    clientX: number;
    clientY: number;
    target: EventTarget | null;
    preventDefault: () => void;
}

export interface DragDataTransfer {
    dataType: string;
    data: string;
}

export interface DragState {
    isMouseDown: boolean;
    lastPosition: Position | null;
    selectedItem: CanvasItem | null;
    button: MouseButton | null;
    itemId?: string;
}

export interface CellDimensions {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

export interface CanvasCoordinate {
    x: number;
    y: number;
}

export interface CanvasContainerConfig {
    position: string;
    width: string;
    height: string;
}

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

export interface EditionCanvasLayers {
    tilesCanvas: HTMLCanvasElement;
    itemsCanvas: HTMLCanvasElement;
    interactionCanvas: HTMLCanvasElement;
}
