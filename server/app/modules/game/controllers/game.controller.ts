import { MONGO_DUPLICATE_KEY_ERROR } from '@app/common/constants/database/mongo-error.constants';
import { gameDocumentation } from '@app/modules/game/constants/swagger';
import { GameService } from '@app/modules/game/services/game.service';
import { ImageService } from '@app/modules/game/services/image.service';
import { CreateGameDto, DisplayGameDto, GameDto, UpdateGameDto, UpdateGameVisibilityDto } from '@common/dto/game/game.dto';
import {
    Body,
    ConflictException,
    Controller,
    Delete,
    Get,
    Head,
    Headers,
    HttpCode,
    HttpStatus,
    NotFoundException,
    Param,
    Patch,
    Post,
    Query,
} from '@nestjs/common';
import { ApiBody, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { MongoError } from 'mongodb';

/**
 * Controller responsible for managing game-related operations
 * Handles CRUD operations for games, visibility settings, and game displays
 *
 * Endpoints:
 * - GET    /games/displays - Get all games for display
 * - GET    /games/:id - Get a specific game
 * - POST   /games - Create a new game
 * - DELETE /games/:id - Delete a game
 * - PATCH  /games/:id - Update a game
 * - GET    /games/:id/visibility - Get game visibility
 * - PATCH  /games/:id/visibility - Toggle game visibility
 * - HEAD   /games/:id - Check if game exists
 */
@ApiTags('Games')
@Controller('games')
export class GameController {
    constructor(
        private readonly gameService: GameService,
        private readonly imageService: ImageService,
    ) {}

    /**
     * Retrieves a list of games formatted for display
     * Filters games based on visibility settings
     *
     * @param visibility - Visibility filter ('public' or 'private')
     * @returns Array of games with display-specific information
     * @throws {NotFoundException} If no games are found matching the criteria
     */
    @Get('displays')
    @ApiOperation(gameDocumentation.getGamesDisplay)
    @ApiHeader(gameDocumentation.getGamesDisplay.header)
    @ApiResponse(gameDocumentation.getGamesDisplay.response)
    async getGamesDisplay(@Headers('visibility') visibility: string): Promise<DisplayGameDto[]> {
        return this.gameService.getGamesDisplay(visibility);
    }

    /**
     * Retrieves detailed information for a specific game
     *
     * @param id - Unique identifier of the game
     * @returns Complete game information including map data
     * @throws {NotFoundException} If the game is not found
     */
    @Get(':id')
    @ApiOperation(gameDocumentation.getGame)
    @ApiResponse(gameDocumentation.getGame.responses.success)
    @ApiResponse(gameDocumentation.getGame.responses.notFound)
    async getGame(@Param('id') id: string): Promise<GameDto> {
        const game = await this.gameService.getGame(id);
        if (!game) {
            throw new NotFoundException('Game not found');
        }
        return game;
    }

    /**
     * Creates a new game with provided data and map image
     *
     * @param createGameDto - Data for creating the new game
     * @throws {ConflictException} If a game with the same name already exists
     * @throws {BadRequestException} If the provided data is invalid
     */
    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation(gameDocumentation.createGame)
    @ApiBody(gameDocumentation.createGame.body)
    @ApiResponse(gameDocumentation.createGame.responses.success)
    @ApiResponse(gameDocumentation.createGame.responses.conflict)
    @ApiResponse(gameDocumentation.createGame.responses.badRequest)
    async createGame(@Body() createGameDto: CreateGameDto): Promise<void> {
        try {
            const mapImageUrl = await this.imageService.saveImage(createGameDto.image);
            const gameData = {
                ...createGameDto,
                mapImageUrl,
            };
            await this.gameService.createGame(gameData);
        } catch (error) {
            if (error instanceof MongoError && error.code === MONGO_DUPLICATE_KEY_ERROR) {
                throw new ConflictException('A game with this name already exists');
            }
            throw error;
        }
    }

    /**
     * Deletes a specific game by ID
     *
     * @param id - Unique identifier of the game to delete
     * @throws {NotFoundException} If the game is not found
     */
    @Delete(':id')
    @ApiOperation(gameDocumentation.deleteGame)
    @ApiResponse(gameDocumentation.deleteGame.responses.success)
    @ApiResponse(gameDocumentation.deleteGame.responses.notFound)
    async deleteGame(@Param('id') id: string): Promise<void> {
        const deleted = await this.gameService.deleteGame(id);
        if (!deleted) {
            throw new NotFoundException('Game not found');
        }
    }

    /**
     * Updates a specific game's information
     *
     * @param id - Unique identifier of the game to update
     * @param updateGameDto - Data for updating the game
     * @throws {NotFoundException} If the game is not found
     * @throws {BadRequestException} If the provided data is invalid
     */
    @Patch(':id')
    @ApiOperation(gameDocumentation.updateGame)
    @ApiBody(gameDocumentation.updateGame.body)
    @ApiResponse(gameDocumentation.updateGame.responses.success)
    @ApiResponse(gameDocumentation.updateGame.responses.notFound)
    @ApiResponse(gameDocumentation.updateGame.responses.badRequest)
    async updateGame(@Param('id') id: string, @Body() updateGameDto: UpdateGameDto): Promise<void> {
        await this.gameService.updateGame(id, updateGameDto);
    }

    /**
     * Retrieves the visibility settings for a specific game
     *
     * @param id - Unique identifier of the game
     * @returns Current visibility settings
     * @throws {NotFoundException} If the game is not found
     */
    @Get(':id/visibility')
    @ApiOperation(gameDocumentation.getGameVisibility)
    @ApiResponse(gameDocumentation.getGameVisibility.responses.success)
    @ApiResponse(gameDocumentation.getGameVisibility.responses.notFound)
    async getGameVisibility(@Param('id') id: string): Promise<UpdateGameVisibilityDto> {
        return this.gameService.getGameVisibility(id);
    }

    /**
     * Toggles the visibility setting for a specific game
     *
     * @param id - Unique identifier of the game
     * @param visibility - New visibility setting ('true' or 'false')
     * @returns Updated visibility settings
     * @throws {NotFoundException} If the game is not found
     * @throws {ConflictException} If visibility cannot be updated
     */
    @Patch(':id/visibility')
    @ApiOperation(gameDocumentation.toggleVisibility)
    @ApiResponse(gameDocumentation.toggleVisibility.responses.success)
    @ApiResponse(gameDocumentation.toggleVisibility.responses.notFound)
    @ApiResponse(gameDocumentation.toggleVisibility.responses.conflict)
    async toggleVisibility(@Param('id') id: string, @Query('visibility') visibility: string): Promise<UpdateGameVisibilityDto> {
        const visibilityBoolean: boolean = visibility === 'true';
        return this.gameService.toggleVisibility(id, visibilityBoolean);
    }

    /**
     * Checks if a game exists without returning its data
     * Useful for quick existence checks without data transfer
     *
     * @param id - Unique identifier of the game to check
     * @throws {NotFoundException} If the game is not found
     */
    @Head(':id')
    @HttpCode(HttpStatus.OK)
    @ApiOperation(gameDocumentation.checkIfGameExists)
    @ApiResponse(gameDocumentation.checkIfGameExists.responses.success)
    @ApiResponse(gameDocumentation.checkIfGameExists.responses.notFound)
    async checkIfGameExists(@Param('id') id: string): Promise<void> {
        const exists = await this.gameService.checkIfGameExists(id);
        if (!exists) {
            throw new NotFoundException('Game not found');
        }
    }
}
