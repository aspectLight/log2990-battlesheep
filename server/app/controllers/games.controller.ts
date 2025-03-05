import { GameDocument } from '@app/model/database/game.schema';
import { ValidateIdFormatPipe } from '@app/pipes/validate-id-format.pipe';
import { GamesService } from '@app/services/games.service';
import { CreateGameDto, DisplayGameDto } from '@common/dtos/game.dto';
import {
    Body,
    Controller,
    Delete,
    Get,
    Head,
    Headers,
    HttpStatus,
    NotFoundException,
    Param,
    Post,
    Put,
    Query,
    Res,
    UnauthorizedException,
} from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { Response } from 'express';

@Controller('games')
export class GamesController {
    constructor(private readonly gamesService: GamesService) {}

    @Get('displays')
    @ApiHeader({
        name: 'visibility',
        description: 'Filter games by { visibility: "admin" or "user" }',
        required: false,
    })
    async getGames(@Headers('visibility') visibility: string): Promise<DisplayGameDto[]> {
        return this.gamesService.getGames(visibility);
    }

    @Get(':id')
    async getGame(@Param('id', ValidateIdFormatPipe) id: string): Promise<GameDocument> {
        return this.gamesService.getGame(id);
    }

    @Post()
    async createGame(@Body() dto: CreateGameDto): Promise<void> {
        await this.gamesService.createGame(dto);
    }

    @Delete(':id')
    @ApiHeader({
        name: 'visibility',
        description: 'Filter remaining games by { visibility: "admin" or "user" }',
        required: false,
    })
    async deleteGame(@Param('id') id: string, @Headers('visibility') visibility: string): Promise<DisplayGameDto[]> {
        return this.gamesService.deleteGame(id, visibility);
    }

    @Put('/:id')
    async toggleVisibility(@Param('id') id: string, @Query('visibility') visibility: string, @Res() response: Response) {
        const visibilityBoolean = visibility === 'true';

        try {
            const updatedGame = await this.gamesService.toggleVisibility(id, visibilityBoolean);
            response.status(HttpStatus.OK).json({ visibility: updatedGame.visibility });
        } catch (error) {
            if (error instanceof UnauthorizedException) {
                response.status(HttpStatus.UNAUTHORIZED).send(error.message);
            } else if (error instanceof NotFoundException) {
                response.status(HttpStatus.NOT_FOUND).send(error.message);
            } else {
                response.status(HttpStatus.INTERNAL_SERVER_ERROR).send('Unexpected error occurred');
            }
        }
    }

    @Head(':id')
    async checkIfGameExists(@Param('id') gameId: string, @Res() response: Response) {
        try {
            const gameExists = await this.gamesService.checkIfGameExists(gameId);
            if (gameExists) {
                return response.status(HttpStatus.OK).json({ exists: true });
            } else {
                return response.status(HttpStatus.NOT_FOUND).json({ exists: false });
            }
        } catch (error) {
            return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
                message: 'Error occurred while checking game existence',
            });
        }
    }
}
