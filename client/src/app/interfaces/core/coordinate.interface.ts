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

export interface BaseCoordinate {
    row: number;
    col: number;
}

export interface Position extends BaseCoordinate {}

export interface GridCoordinate extends BaseCoordinate {}

export interface CanvasCoordinate extends BaseXYCoordinate {}

export interface CanvasEvent extends BaseClientCoordinate {
    target: EventTarget | null;
    preventDefault: () => void;
}

export interface LineParameters extends BaseDeltaCoordinate {
    distance: number;
    dotCount: number;
}
