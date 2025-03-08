import { Game, GameDocument } from '@app/model/database/game.schema';
import { ImageService } from '@app/services/image/image.service';
import { getProjection } from '@app/shared/utils/database/mongo.utils';
import { GAME_SIZE_TO_MAX_PLAYERS } from '@common/constants/game-size.constants';
import { CreateGameDto, DisplayGameDto, GameDto, UpdateGameDto, UpdateGameVisibilityDto } from '@common/dto/game.dto';
import { GameSize } from '@common/enums/game-size.enum';
import { Visibility } from '@common/enums/visibility.enum';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

@Injectable()
export class GameService {
    constructor(
        @InjectModel(Game.name) private readonly gameModel: Model<GameDocument>,
        private readonly imageService: ImageService,
    ) {}

    async createGame(createGameDto: CreateGameDto): Promise<void> {
        await this.gameModel.create(createGameDto);
    }

    async getGame(id: string): Promise<GameDto> {
        const game = await this.gameModel.findById(id, getProjection('gameDto')).lean();
        if (!game) throw new NotFoundException('Game not found');
        const { _id, ...gameWithoutId } = game;
        return {
            ...gameWithoutId,
            id: (_id as Types.ObjectId).toHexString(),
        } as GameDto;
    }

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

    async updateGame(id: string, updateGameDto: UpdateGameDto): Promise<void> {
        const game = await this.gameModel.findById(id);
        if (!game) {
            throw new NotFoundException('Game not found');
        }

        const mapImageUrl = await this.imageService.saveImage(updateGameDto.image, game.mapImageUrl);
        await this.gameModel.findByIdAndUpdate(id, { ...updateGameDto, mapImageUrl }).lean();
    }

    async getGameVisibility(id: string): Promise<UpdateGameVisibilityDto> {
        const game = await this.gameModel.findById(id, getProjection('visibilityDto')).lean();
        if (!game) {
            throw new NotFoundException('Game not found');
        }
        return { visibility: game.visibility };
    }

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

    async checkIfGameExists(id: string): Promise<boolean> {
        try {
            const exists = await this.gameModel.findById(id, { _id: 1 }).lean();
            return !!exists;
        } catch (error) {
            return false;
        }
    }

    async getGameMaxPlayer(id: string): Promise<number> {
        if (!id || !Types.ObjectId.isValid(id)) {
            throw new BadRequestException('Invalid game ID');
        }

        const game = await this.gameModel.findById(id, { size: 1 }).lean();
        if (!game) {
            throw new NotFoundException('Game not found');
        }
        const size = game.size as GameSize;
        return GAME_SIZE_TO_MAX_PLAYERS[size];
    }
}
