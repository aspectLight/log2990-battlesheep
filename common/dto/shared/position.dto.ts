/**
 * Position Data Transfer Object
 *
 * Represents a position on a 2D grid using row and column coordinates.
 * Used throughout the application to represent locations on the game board.
 */
export interface PositionDto {
    /**
     * Row coordinate (vertical position)
     */
    readonly row: number;

    /**
     * Column coordinate (horizontal position)
     */
    readonly col: number;
}
