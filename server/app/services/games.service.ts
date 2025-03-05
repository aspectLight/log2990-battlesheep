import { DATABASE_ERRORS } from '@app/enums/database/database-error.enum';
import { Game, GameDocument } from '@app/model/database/game.schema';
import { BaseUpdateGameDto, CreateGameDto, DisplayGameDto } from '@common/dtos/game.dto';
import { GameVisibility } from '@common/enums/game';
import { BadRequestException, Injectable, InternalServerErrorException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class GamesService {
    constructor(@InjectModel(Game.name) private gameModel: Model<GameDocument>) {}

    async getGames(visibility: string): Promise<DisplayGameDto[]> {
        if (visibility !== GameVisibility.ADMIN && visibility !== GameVisibility.USER) {
            throw new BadRequestException('Invalid visibility header.');
        }

        try {
            let filter = {};
            if (visibility === GameVisibility.USER) {
                filter = { visibility: true };
            }

            const projection = {
                _id: 1,
                name: 1,
                mode: 1,
                mapSize: 1,
                description: 1,
                lastModified: 1,
                mapImageUrl: 1,
                visibility: 1,
            };

            const games = await this.gameModel.find(filter, projection).lean().exec();

            return games.map(({ _id, ...game }) => ({ id: _id.toString(), ...game }));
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

    async saveGame(game: GameDocument): Promise<void> {
        try {
            await game.save();
        } catch (error) {
            const errorMapping: Record<string | number, () => void> = {
                [DATABASE_ERRORS.CAST_ERROR]: () => {
                    throw new BadRequestException('Invalid data format: Unexpected field value type.');
                },
                [DATABASE_ERRORS.VALIDATION_ERROR]: () => {
                    throw new BadRequestException('Invalid game data: Missing or invalid field.');
                },
                [DATABASE_ERRORS.DUPLICATE_KEY]: () => {
                    throw new BadRequestException('A game with the same name already exists.');
                },
            };

            const handleError =
                errorMapping[error.name || error.code] ||
                (() => {
                    throw new InternalServerErrorException('Unexpected error while saving game.');
                });

            handleError();
        }
    }

    async deleteGame(id: string, visibility: string): Promise<DisplayGameDto[]> {
        let deletedGame: GameDocument | null;
        try {
            deletedGame = await this.gameModel.findByIdAndDelete(id).exec();
        } catch (error) {
            throw new InternalServerErrorException('Unexpected error while deleting game.');
        }

        if (!deletedGame) {
            throw new NotFoundException('Game not found.');
        }

        if (visibility !== GameVisibility.ADMIN && visibility !== GameVisibility.USER) {
            throw new BadRequestException('Invalid visibility header.');
        }

        try {
            const filter = visibility === GameVisibility.USER ? { visibility: GameVisibility.USER } : {};

            const projection = {
                _id: 1,
                name: 1,
                mode: 1,
                mapSize: 1,
                description: 1,
                lastModified: 1,
                mapImageUrl: 1,
                visibility: 1,
            };

            const games = await this.gameModel.find(filter, projection).lean().exec();

            return games.map(({ _id, ...game }) => ({ id: _id.toString(), ...game }));
        } catch (error) {
            throw new InternalServerErrorException('Error retrieving updated list of games.');
        }
    }

    async toggleVisibility(gameId: string, visibility: boolean): Promise<Game> {
        const game = await this.gameModel.findById(gameId).select('visibility');
        if (!game) {
            throw new NotFoundException('Game not found');
        }

        if (game.visibility === visibility) {
            throw new UnauthorizedException('Visibility is already set to the provided value');
        }

        game.visibility = visibility;
        return game.save();
    }

    async checkIfGameExists(gameId: string): Promise<boolean> {
        try {
            const game = await this.gameModel.findById(gameId).exec();
            return !!game;
        } catch (error) {
            throw new InternalServerErrorException('Error checking game existence.');
        }
    }
}
