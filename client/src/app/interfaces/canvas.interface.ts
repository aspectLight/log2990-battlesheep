import { MouseButton } from '@app/enums/game.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Position } from './game.interface';
import { BaseTooltip } from './tooltip.interface';

export interface IdentifiableObject {
    id: string;
}

export interface BaseXYCoordinate {
    x: number;
    y: number;
}

export interface BaseDeltaCoordinate {
    dx: number;
    dy: number;
}

export interface BaseClientCoordinate {
    clientX: number;
    clientY: number;
}

export interface LineParameters extends BaseDeltaCoordinate {
    distance: number;
    dotCount: number;
}

export interface InfoDisplay {
    position: Position;
    timeoutId: number;
}

export interface TooltipInfo extends BaseTooltip, BaseXYCoordinate {
    text: string;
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

export interface BasePositioned {
    position: Position;
}

export interface CanvasTile extends BasePositioned {
    type: TileType;
    doorState?: DoorState;
}

export interface CanvasItem extends IdentifiableObject, BasePositioned {
    type: ItemType;
}

export interface CanvasEvent extends BaseClientCoordinate {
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

export interface BaseDimensions {
    width: number;
    height: number;
}

export interface CellDimensions extends BaseXYCoordinate {
    readonly width: number;
    readonly height: number;
}

export interface CanvasCoordinate extends BaseXYCoordinate {}

export interface BaseStringDimensions {
    width: string;
    height: string;
}

export interface CanvasContainerConfig extends BaseStringDimensions {
    position: string;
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
