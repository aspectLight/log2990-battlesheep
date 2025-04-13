import { BaseXYCoordinate } from './coordinate.interface';

export interface BaseDimensions {
    width: number;
    height: number;
}

export interface CellDimensions extends BaseXYCoordinate, BaseDimensions {}

export interface BaseStringDimensions {
    width: string;
    height: string;
}

export interface CanvasContainerConfig extends BaseStringDimensions {
    position: string;
}
