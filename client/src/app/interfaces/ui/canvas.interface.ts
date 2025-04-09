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
