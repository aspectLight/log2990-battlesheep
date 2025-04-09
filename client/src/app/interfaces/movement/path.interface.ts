import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';

export interface BasePath {
    path: GridCoordinate[];
    cost: number;
}

export interface PathCost extends BasePath {}

export interface PathResult extends BasePath {}

export interface MovementPathValidationResult {
    valid: boolean;
    path?: GridCoordinate[];
    cost?: number;
    newMovementPoints?: number;
}

export interface PathValidationParams {
    path: GridCoordinate[];
    availablePoints: number;
    pathCost: number;
}

export interface DestinationValidationParams {
    destination: GridCoordinate;
    validDestinations: GridCoordinate[];
}
