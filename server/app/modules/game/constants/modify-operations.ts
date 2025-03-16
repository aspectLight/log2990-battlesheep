import { MOCK_GAME_EXAMPLE } from '@app/modules/game/constants/game-mocks';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { HttpStatus } from '@nestjs/common';

/**
 * Swagger documentation for game modification operations
 */
export const modifyOperationsDoc = {
    createGame: {
        summary: 'Create a new game',
        description: 'Creates a new game with the provided configuration, including map layout and items placement.',
        body: {
            description: 'Game creation payload',
            schema: {
                type: 'object',
                properties: {
                    mode: {
                        type: 'string',
                        enum: Object.values(GameMode),
                        description: 'Game mode - classic or Capture The Flag',
                    },
                    size: {
                        type: 'string',
                        enum: Object.values(GameSize),
                        description: 'Size of the game map',
                    },
                    name: {
                        type: 'string',
                        description: 'Name of the game',
                        example: MOCK_GAME_EXAMPLE.name,
                    },
                    description: {
                        type: 'string',
                        description: 'Description of the game',
                        example: MOCK_GAME_EXAMPLE.description,
                    },
                    mapImageUrl: {
                        type: 'string',
                        description: 'URL to the game map preview image',
                        example: MOCK_GAME_EXAMPLE.mapImageUrl,
                    },
                    tiles: {
                        type: 'array',
                        description: '2D array representing the game map tiles',
                        items: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    type: {
                                        type: 'string',
                                        enum: Object.values(TileType),
                                        description: 'Type of the tile',
                                    },
                                    doorState: {
                                        type: 'string',
                                        enum: Object.values(DoorState),
                                        description: 'State of the door (only for door tiles)',
                                        nullable: true,
                                    },
                                },
                            },
                        },
                        example: MOCK_GAME_EXAMPLE.tiles,
                    },
                    items: {
                        type: 'array',
                        description: 'List of items placed on the game map',
                        items: {
                            type: 'object',
                            properties: {
                                type: {
                                    type: 'string',
                                    enum: Object.values(ItemType),
                                    description: 'Type of the item',
                                },
                                position: {
                                    type: 'object',
                                    properties: {
                                        row: {
                                            type: 'number',
                                            description: 'Row coordinate',
                                        },
                                        col: {
                                            type: 'number',
                                            description: 'Column coordinate',
                                        },
                                    },
                                },
                            },
                        },
                        example: MOCK_GAME_EXAMPLE.items,
                    },
                },
            },
        },
        responses: {
            success: {
                status: 201,
                description: 'Game created successfully',
            },
            conflict: {
                status: 409,
                description: 'Game with this name already exists',
            },
            badRequest: {
                status: 400,
                description: 'Validation failed - missing required fields (mode, size, name, description, mapImageUrl)',
            },
        },
    },

    deleteGame: {
        summary: 'Delete a game',
        description: 'Deletes the specified game',
        responses: {
            success: {
                status: HttpStatus.OK,
                description: 'Game deleted successfully',
            },
            notFound: {
                status: HttpStatus.NOT_FOUND,
                description: 'Game not found',
            },
        },
    },

    updateGame: {
        summary: 'Update a game',
        description: 'Update all attributes of a game. The game ID is provided in the URL.',
        body: {
            type: 'UpdateGameDto',
            description: 'The game data to update',
        },
        responses: {
            success: {
                status: HttpStatus.OK,
                description: 'Game updated successfully',
            },
            notFound: {
                status: HttpStatus.NOT_FOUND,
                description: 'Game not found',
            },
            badRequest: {
                status: HttpStatus.BAD_REQUEST,
                description: 'Invalid game data',
            },
        },
    },

    toggleVisibility: {
        summary: 'Update game visibility',
        description: 'Updates the visibility status of a game. This determines whether the game is visible to regular users.',
        responses: {
            success: {
                status: 200,
                description: 'Visibility updated successfully',
                schema: {
                    type: 'object',
                    properties: {
                        visibility: {
                            type: 'boolean',
                            description: 'New visibility status of the game',
                        },
                    },
                },
            },
            notFound: { status: 404, description: 'Game not found' },
            conflict: { status: 409, description: 'Game already has the requested visibility status' },
        },
    },
} as const;
