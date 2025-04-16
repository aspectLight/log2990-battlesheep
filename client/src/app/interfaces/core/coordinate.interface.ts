/**
 * This file defines various coordinate-related interfaces that appear similar but serve distinct purposes:
 *
 * The separation of these interfaces provides several benefits:
 * 1. Type safety - Prevents accidentally using one coordinate type where another is expected
 * 2. Semantic clarity - Makes the code more readable by explicitly showing the coordinate system in use
 * 3. Flexibility - Allows different coordinate systems to evolve independently
 * 4. Domain modeling - Represents the different coordinate spaces used in the application (grid/logical vs. canvas/pixel)
 *
 * For example, mixing up grid coordinates (row/col) with canvas coordinates (x/y) would cause
 * calculation errors, but TypeScript will prevent this if we use separate interfaces.
 */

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
