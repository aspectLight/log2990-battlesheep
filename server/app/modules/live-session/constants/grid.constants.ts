import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';

// Cardinal directions (North, East, South, West)
export const CARDINAL_DIRECTIONS: GridCoordinate[] = [
    { row: -1, col: 0 }, // North
    { row: 0, col: 1 }, // East
    { row: 1, col: 0 }, // South
    { row: 0, col: -1 }, // West
];

// All adjacent positions (Cardinal + Diagonal)
export const ADJACENT_POSITIONS: GridCoordinate[] = [
    // Cardinal
    { row: -1, col: 0 }, // North
    { row: 1, col: 0 }, // South
    { row: 0, col: -1 }, // West
    { row: 0, col: 1 }, // East
    // Diagonal
    { row: -1, col: -1 }, // Northwest
    { row: -1, col: 1 }, // Northeast
    { row: 1, col: -1 }, // Southwest
    { row: 1, col: 1 }, // Southeast
];

// Default position for when no adjacent positions are available
export const DEFAULT_FALLBACK_POSITION: GridCoordinate = { row: 2, col: 2 };
