import { MOCK_GAME_EXAMPLE } from '@app/shared/constants/game/static/game-documentation.constants';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Visibility } from '@common/enums/visibility.enum';
import { HttpStatus } from '@nestjs/common';

export const gameDocumentation = {
    getGamesDisplay: {
        summary: 'Get all games with display information',
        description:
            'Retrieves a list of all games with their display information. ' +
            'The visibility parameter determines which games are returned based on admin/user access.',
        header: {
            name: 'visibility',
            description: 'Filter games by visibility. Use "admin" to see all games, "user" to see only visible games.',
            required: false,
            enum: Object.values(Visibility),
        },
        response: {
            status: 200,
            description: 'List of games successfully retrieved',
            schema: {
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', description: 'Unique identifier of the game' },
                        name: { type: 'string', description: 'Name of the game', example: MOCK_GAME_EXAMPLE.name },
                        mode: {
                            type: 'string',
                            enum: Object.values(GameMode),
                            description: 'Game mode - classic or Capture The Flag',
                            example: MOCK_GAME_EXAMPLE.mode,
                        },
                        size: {
                            type: 'string',
                            enum: Object.values(GameSize),
                            description: 'Size of the game map',
                            example: MOCK_GAME_EXAMPLE.size,
                        },
                        description: { type: 'string', description: 'Description of the game', example: MOCK_GAME_EXAMPLE.description },
                        mapImageUrl: { type: 'string', description: 'URL to the game map preview image', example: MOCK_GAME_EXAMPLE.mapImageUrl },
                        lastModified: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Last modification timestamp',
                        },
                        visibility: {
                            type: 'boolean',
                            description: 'Whether the game is visible to regular users',
                        },
                    },
                },
            },
        },
    },

    getGame: {
        summary: 'Get a game by ID',
        description: 'Retrieves detailed game information including map tiles and items configuration.',
        responses: {
            success: {
                status: 200,
                description: 'Game details successfully retrieved',
                schema: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', description: 'Unique identifier of the game' },
                        mode: {
                            type: 'string',
                            enum: Object.values(GameMode),
                            description: 'Game mode - classic or Capture The Flag',
                            example: MOCK_GAME_EXAMPLE.mode,
                        },
                        size: {
                            type: 'string',
                            enum: Object.values(GameSize),
                            description: 'Size of the game map',
                            example: MOCK_GAME_EXAMPLE.size,
                        },
                        name: { type: 'string', description: 'Name of the game', example: MOCK_GAME_EXAMPLE.name },
                        description: { type: 'string', description: 'Description of the game', example: MOCK_GAME_EXAMPLE.description },
                        mapImageUrl: { type: 'string', description: 'URL to the game map preview image', example: MOCK_GAME_EXAMPLE.mapImageUrl },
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
                                        description: 'Position of the item on the map',
                                        properties: {
                                            row: { type: 'number', description: 'Row coordinate' },
                                            col: { type: 'number', description: 'Column coordinate' },
                                        },
                                    },
                                },
                            },
                            example: MOCK_GAME_EXAMPLE.items,
                        },
                    },
                },
            },
            notFound: { status: 404, description: 'Game not found' },
        },
    },

    getGameVisibility: {
        summary: 'Get game visibility status',
        description: 'Retrieve the visibility status of a specific game',
        responses: {
            success: {
                status: 200,
                description: 'Game visibility retrieved successfully',
                schema: {
                    type: 'object',
                    properties: {
                        visibility: {
                            type: 'boolean',
                            description: 'Visibility status of the game',
                        },
                    },
                },
            },
            notFound: { status: 404, description: 'Game not found' },
        },
    },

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

    checkIfGameExists: {
        summary: 'Check if a game exists',
        description: 'Checks whether a game with the specified ID exists in the database.',
        responses: {
            success: {
                status: HttpStatus.OK,
                description: 'Game exists',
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
} as const;
