import { getProjection } from '@app/module-utils/mongo.utils';
import { GAME_SIZE_TO_MAX_PLAYERS } from '@app/modules/game/constants/game-size-capacity.constants';
import { Game, GameDocument } from '@app/modules/game/models/game.schema';
import { CreateGameDto, DisplayGameDto, GameDto, UpdateGameDto, UpdateGameVisibilityDto } from '@common/dtos/game.dto';
import { Visibility } from '@common/enums/visibility.enum';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ImageService } from './image.service';

/**
 * Service responsible for managing game operations
 * Handles CRUD operations, visibility settings, and other game-related functionality
 */
@Injectable()
export class GameService {
    constructor(
        @InjectModel(Game.name) private readonly gameModel: Model<GameDocument>,
        private readonly imageService: ImageService,
    ) {}

    /**
     * Creates a new game in the database
     *
     * @param createGameDto - Data transfer object containing game creation data
     * @returns Promise that resolves when the game is created
     * @throws {MongoError} If a database error occurs (e.g., duplicate name)
     */
    async createGame(createGameDto: CreateGameDto): Promise<void> {
        const { image, ...gameData } = createGameDto;
        const mapImageUrl = await this.imageService.saveImage(image);
        await this.gameModel.create({
            ...gameData,
            mapImageUrl,
        });
    }

    /**
     * Retrieves a game by its ID
     *
     * @param id - Unique identifier of the game to retrieve
     * @returns Promise with the game data
     * @throws {NotFoundException} If the game with the specified ID is not found
     */
    async getGame(id: string): Promise<GameDto> {
        const game = await this.gameModel.findById(id, getProjection('gameDto')).lean();
        if (!game) throw new NotFoundException('Game not found');
        const { _id, ...gameWithoutId } = game;
        return {
            ...gameWithoutId,
            id: (_id as Types.ObjectId).toHexString(),
        } as GameDto;
    }

    /**
     * Retrieves all games formatted for display purposes
     * Can filter games based on visibility settings
     *
     * @param visibility - Optional visibility filter ('user' for only visible games)
     * @returns Promise with an array of games formatted for display
     */
    async getGamesDisplay(visibility?: string): Promise<DisplayGameDto[]> {
        const query = visibility === Visibility.User ? { visibility: true } : {};
        const games = await this.gameModel.find(query, getProjection('displayGameDto')).lean();
        return games.map((game) => {
            const { _id, ...gameWithoutId } = game;
            return {
                ...gameWithoutId,
                id: (_id as Types.ObjectId).toHexString(),
                mapImageUrl: this.imageService.getImageUrl(gameWithoutId.mapImageUrl),
            } as DisplayGameDto;
        });
    }

    /**
     * Deletes a game by its ID
     * Also removes associated map image
     *
     * @param id - Unique identifier of the game to delete
     * @returns Promise with boolean indicating whether the deletion was successful
     */
    async deleteGame(id: string): Promise<boolean> {
        const game = await this.gameModel.findById(id, { mapImageUrl: 1 }).lean();
        if (!game) return false;

        const result = await this.gameModel.deleteOne({ _id: id });
        if (result.deletedCount > 0) {
            await this.imageService.deleteImage(game.mapImageUrl);
            return true;
        }
        return false;
    }

    /**
     * Updates a game with new data
     * Handles image upload/replacement if a new image is provided
     *
     * @param id - Unique identifier of the game to update
     * @param updateGameDto - Data transfer object containing the updated game data
     * @throws {NotFoundException} If the game with the specified ID is not found
     */
    async updateGame(id: string, updateGameDto: UpdateGameDto): Promise<void> {
        const game = await this.gameModel.findById(id);
        if (!game) {
            throw new NotFoundException('Game not found');
        }

        const mapImageUrl = await this.imageService.saveImage(updateGameDto.image, game.mapImageUrl);
        await this.gameModel.findByIdAndUpdate(id, { ...updateGameDto, mapImageUrl }).lean();
    }

    /**
     * Retrieves the visibility status of a game
     *
     * @param id - Unique identifier of the game
     * @returns Promise with the current visibility status
     * @throws {NotFoundException} If the game with the specified ID is not found
     */
    async getGameVisibility(id: string): Promise<UpdateGameVisibilityDto> {
        const game = await this.gameModel.findById(id, getProjection('visibilityDto')).lean();
        if (!game) {
            throw new NotFoundException('Game not found');
        }
        return { visibility: game.visibility };
    }

    /**
     * Toggles the visibility status of a game
     * Only toggles if the current visibility matches the expected value
     *
     * @param id - Unique identifier of the game
     * @param currentVisibility - Expected current visibility status
     * @returns Promise with the updated visibility status
     * @throws {NotFoundException} If the game with the specified ID is not found
     * @throws {ConflictException} If the current visibility doesn't match the expected value
     */
    async toggleVisibility(id: string, currentVisibility: boolean): Promise<UpdateGameVisibilityDto> {
        const game = await this.gameModel.findById(id, getProjection('visibilityDto')).lean();
        if (!game) {
            throw new NotFoundException('Game not found');
        }

        if (game.visibility !== currentVisibility) {
            throw new ConflictException('Current visibility status does not match the game state');
        }

        const newVisibility = !currentVisibility;
        const updatedGame = await this.gameModel
            .findByIdAndUpdate(id, { $set: { visibility: newVisibility } }, { new: true, projection: getProjection('visibilityDto') })
            .lean();

        return { visibility: updatedGame.visibility };
    }

    /**
     * Checks if a game exists in the database
     *
     * @param id - Unique identifier of the game to check
     * @returns Promise with boolean indicating whether the game exists
     */
    async checkIfGameExists(id: string): Promise<boolean> {
        try {
            const exists = await this.gameModel.findById(id, { _id: 1 }).lean();
            return !!exists;
        } catch (error) {
            return false;
        }
    }

    /**
     * Gets the maximum number of players allowed for a game based on its size
     *
     * @param id - Unique identifier of the game
     * @returns Promise with the maximum player count
     * @throws {BadRequestException} If the game ID is invalid
     * @throws {NotFoundException} If the game with the specified ID is not found
     */
    async getGameMaxPlayer(id: string): Promise<number> {
        if (!id || !Types.ObjectId.isValid(id)) {
            throw new BadRequestException('Invalid game ID');
        }

        const game = await this.gameModel.findById(id, { size: 1 }).lean();
        if (!game) {
            throw new NotFoundException('Game not found');
        }
        const size = game.size;
        return GAME_SIZE_TO_MAX_PLAYERS[size];
    }
}
