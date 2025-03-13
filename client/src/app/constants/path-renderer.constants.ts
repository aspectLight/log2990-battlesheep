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

export const PATH_RENDERER_CONFIG: PathRendererConfig = {
    fillColor: 'white',
    strokeColor: 'black',
    dotRadius: 3,
    turnDotRadius: 4,
    dotSpacing: 10,
    half: 0.5,
    fullCircle: Math.PI * 2,
    minTurnPathLength: 3,
    innerDotRatio: 0.7,
    lineWidth: 1,
};

export interface CanvasCoordinate {
    x: number;
    y: number;
}

export interface LineParameters {
    dx: number;
    dy: number;
    distance: number;
    dotCount: number;
}
