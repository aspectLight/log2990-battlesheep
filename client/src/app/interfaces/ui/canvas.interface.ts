import { CanvasCoordinate } from '@app/interfaces/core/coordinate.interface';

export interface BaseCanvasLayers {
    tilesCanvas: HTMLCanvasElement;
    itemsCanvas: HTMLCanvasElement;
    interactionCanvas: HTMLCanvasElement;
}

export interface CanvasLayers extends BaseCanvasLayers {
    highlightCanvas: HTMLCanvasElement;
    edgeHighlightCanvas: HTMLCanvasElement;
    pathCanvas: HTMLCanvasElement;
    avatarCanvas: HTMLCanvasElement;
}

export interface EditionCanvasLayers extends BaseCanvasLayers {}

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

export interface CanvasCellDimensions extends CanvasCoordinate {
    cellSize: number;
}
