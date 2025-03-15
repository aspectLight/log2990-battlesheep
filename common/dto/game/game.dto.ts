import { PositionDto } from '@common/dto/shared/position.dto';
import { GameMode } from '../../enums/game-mode.enum';
import { GameSize } from '../../enums/game-size.enum';
import { ItemType } from '../../enums/item.enum';
import { DoorState, TileType } from '../../enums/tile.enum';

/**
 * Data transfer object for a tile on the game grid
 *
 * Represents a single cell in the game's grid system.
 * Contains information about the tile's position and characteristics.
 */
export interface TileDto {
    /**
     * The position coordinates of the tile on the grid
     */
    readonly position: PositionDto;

    /**
     * The type of terrain or special feature this tile represents
     */
    readonly type: TileType;

    /**
     * Optional state for door-type tiles (open/closed)
     * Only relevant for tiles that can function as doors
     */
    readonly doorState?: DoorState;
}

/**
 * Data transfer object for an item on the game grid
 *
 * Represents an interactive item or object placed on the game board.
 * Contains information about the item's position and type.
 */
export interface ItemDto {
    /**
     * The position coordinates of the item on the grid
     */
    readonly position: PositionDto;

    /**
     * The type of item (determines its behavior and appearance)
     */
    readonly type: ItemType;
}

/**
 * Data transfer object for a complete game
 *
 * Represents all the information needed to fully define a game.
 * Contains basic metadata along with full grid layout and items.
 */
export interface GameDto {
    /**
     * Unique identifier for the game
     */
    readonly id: string;

    /**
     * The game mode (affects gameplay rules)
     */
    readonly mode: GameMode;

    /**
     * The size/dimensions of the game board
     */
    readonly size: GameSize;

    /**
     * The display name of the game
     */
    readonly name: string;

    /**
     * A detailed description of the game
     */
    readonly description: string;

    /**
     * 2D array of tiles that make up the game board
     * First dimension is rows, second is columns
     */
    readonly tiles: TileDto[][];

    /**
     * Collection of items placed on the game board
     */
    readonly items: ItemDto[];
}

/**
 * Data transfer object for creating a new game
 *
 * Contains all the necessary information to create a new game.
 * Similar to GameDto but without an ID and with an image.
 */
export interface CreateGameDto {
    /**
     * The game mode (affects gameplay rules)
     */
    readonly mode: GameMode;

    /**
     * The size/dimensions of the game board
     */
    readonly size: GameSize;

    /**
     * The display name of the new game
     */
    readonly name: string;

    /**
     * A detailed description of the new game
     */
    readonly description: string;

    /**
     * 2D array of tiles that make up the game board
     * First dimension is rows, second is columns
     */
    readonly tiles: TileDto[][];

    /**
     * Collection of items placed on the game board
     */
    readonly items: ItemDto[];

    /**
     * Base64-encoded image data for the game's map visualization
     */
    readonly image: string;
}

/**
 * Data transfer object for updating an existing game
 *
 * Contains all the information that can be modified for an existing game.
 * The ID is not included as it's specified in the update request path.
 */
export interface UpdateGameDto {
    /**
     * The game mode (affects gameplay rules)
     */
    readonly mode: GameMode;

    /**
     * The size/dimensions of the game board
     */
    readonly size: GameSize;

    /**
     * The updated display name of the game
     */
    readonly name: string;

    /**
     * An updated detailed description of the game
     */
    readonly description: string;

    /**
     * Updated 2D array of tiles that make up the game board
     * First dimension is rows, second is columns
     */
    readonly tiles: TileDto[][];

    /**
     * Updated collection of items placed on the game board
     */
    readonly items: ItemDto[];

    /**
     * Updated base64-encoded image data for the game's map visualization
     */
    readonly image: string;
}

/**
 * Data transfer object for displaying game information
 *
 * A lightweight representation of a game for display in lists or UI.
 * Contains essential metadata without the full board details.
 */
export interface DisplayGameDto {
    /**
     * Unique identifier for the game
     */
    readonly id: string;

    /**
     * The display name of the game
     */
    readonly name: string;

    /**
     * The game mode (affects gameplay rules)
     */
    readonly mode: GameMode;

    /**
     * The size/dimensions of the game board
     */
    readonly size: GameSize;

    /**
     * A detailed description of the game
     */
    readonly description: string;

    /**
     * URL to access the game's map image
     */
    readonly mapImageUrl: string;

    /**
     * When the game was last modified
     */
    readonly lastModified: Date;

    /**
     * Whether the game is publicly visible
     */
    readonly visibility: boolean;
}

/**
 * Data transfer object for updating game visibility
 *
 * A targeted DTO for the specific action of changing a game's visibility.
 * Used when only the visibility state needs to be modified.
 */
export interface UpdateGameVisibilityDto {
    /**
     * The new visibility state (true = public, false = private)
     */
    readonly visibility: boolean;
}
