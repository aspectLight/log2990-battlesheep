import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';

export interface MovementPathValidationResult {
    valid: boolean;
    path?: GridCoordinate[];
    cost?: number;
    newMovementPoints?: number;
}
