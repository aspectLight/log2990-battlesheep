import { Game } from '@app/schemas/game.schema';
import { CreateGameDto, GameDto } from '@common/interfaces/dto/game.dto';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { plainToInstance } from 'class-transformer';
import { Model } from 'mongoose';

@Injectable()
export class GameService {
    constructor(@InjectModel(Game.name) private readonly gameModel: Model<Game>) {}

    async createGame(createGameDto: CreateGameDto): Promise<GameDto> {
        const createdGame = await this.gameModel.create(createGameDto);
        return plainToInstance(Game, createdGame.toObject()) as GameDto;
    }

    async getGame(id: string): Promise<GameDto | null> {
        const game = await this.gameModel.findById(id).lean();
        return game ? (plainToInstance(Game, game) as GameDto) : null;
    }
}
