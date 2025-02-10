import { Game, GameDocument } from '@app/model/database/game.schema';
import { CreateGameDto } from '@app/model/dto/game/create-game.dto';
import { DisplayGameDto } from '@app/model/dto/game/display-game.dto';
import { BaseUpdateGameDto } from '@app/model/dto/game/update/base-update-game.dto';
import { UpdateGameVisibilityDto } from '@app/model/dto/game/update/update-game-visibility.dto';
import { DatabaseError } from '@common/enums/database/database-error.enum';
import { GameVisibility } from '@common/enums/game/game-visibility.enum';
import { BadRequestException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class GamesService {
    constructor(@InjectModel(Game.name) private gameModel: Model<GameDocument>) {}

    async getGames(visibility: GameVisibility): Promise<DisplayGameDto[]> {
        try {
            const filter = visibility === GameVisibility.USER ? { visibility: GameVisibility.USER } : {};
            const games = await this.gameModel.find(filter).lean().exec();
            return games.map((game) => new DisplayGameDto(game));
        } catch (error) {
            throw new InternalServerErrorException('Error retrieving games.');
        }
    }

    async getGame(id: string): Promise<GameDocument> {
        try {
            const game = await this.gameModel.findById(id).exec();

            if (!game) {
                throw new NotFoundException('Game not found.');
            }

            return game;
        } catch (error) {
            throw new InternalServerErrorException('Unexpected error while retrieving game.');
        }
    }

    async createGame(dto: CreateGameDto): Promise<void> {
        const newGame = new this.gameModel(dto);
        return this.saveGame(newGame);
    }

    async updateGame(game: GameDocument, dto: BaseUpdateGameDto): Promise<void> {
        Object.assign(game, dto);
        return this.saveGame(game);
    }

    async updateGameVisibility(id: string, dto: UpdateGameVisibilityDto): Promise<void> {
        const game = await this.getGame(id);

        if (game.visibility === dto.visibility) {
            throw new BadRequestException(`Game visibility is already set to '${game.visibility}'`);
        }

        return this.updateGame(game, dto);
    }

    async saveGame(game: GameDocument): Promise<void> {
        try {
            await game.save();
        } catch (error) {
            switch (error.name || error.code) {
                case DatabaseError.CAST_ERROR:
                    throw new BadRequestException('Invalid data format: Unexpected field value type.');

                case DatabaseError.VALIDATION_ERROR:
                    throw new BadRequestException('Invalid game data: Missing or invalid field.');

                case DatabaseError.DUPLICATE_KEY:
                    throw new BadRequestException('A game with the same name already exists.');

                default:
                    throw new InternalServerErrorException('Unexpected error while saving game.');
            }
        }
    }

    async deleteGame(id: string): Promise<void> {
        let deletedGame: GameDocument | null;
        try {
            deletedGame = await this.gameModel.findByIdAndDelete(id).exec();
        } catch (error) {
            throw new InternalServerErrorException('Unexpected error while deleting game.');
        }
        if (!deletedGame) {
            throw new NotFoundException('Game not found.');
        }
    }
}
