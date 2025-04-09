import { BaseXYCoordinate } from './coordinate.interface';

export interface BaseDimensions {
    width: number;
    height: number;
}

export interface CellDimensions extends BaseXYCoordinate {
    readonly width: number;
    readonly height: number;
}

export interface BaseStringDimensions {
    width: string;
    height: string;
}

export interface CanvasContainerConfig extends BaseStringDimensions {
    position: string;
}
