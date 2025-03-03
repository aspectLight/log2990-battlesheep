import { GameService } from '@app/services/game.service';
import { CreateGameDto, GameDto } from '@common/interfaces/dto/game.dto';
import { Body, ConflictException, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { MongoError } from 'mongodb';

const MONGO_DUPLICATE_KEY_ERROR = 11000;

@Controller('games')
export class GameController {
    constructor(private readonly gameService: GameService) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    async createGame(@Body() createGameDto: CreateGameDto): Promise<GameDto> {
        try {
            return await this.gameService.createGame(createGameDto);
        } catch (error) {
            if (error instanceof MongoError && error.code === MONGO_DUPLICATE_KEY_ERROR) {
                throw new ConflictException('A game with this name already exists');
            }
            throw error;
        }
    }

    @Get(':id')
    async getGame(@Param('id') id: string): Promise<GameDto | null> {
        return this.gameService.getGame(id);
    }
}
