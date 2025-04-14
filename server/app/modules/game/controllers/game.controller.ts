import { gameDocumentation } from '@app/modules/game/constants';
import { MONGO_DUPLICATE_KEY_ERROR } from '@app/modules/game/constants/mongo-error.constants';
import { GameService } from '@app/modules/game/services/game.service';
import { ImageService } from '@app/modules/game/services/image.service';
import { CreateGameDto, DisplayGameDto, GameDto, UpdateGameDto, UpdateGameVisibilityDto } from '@common/dtos/game.dto';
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

@ApiTags('Games')
@Controller('games')
export class GameController {
    constructor(
        private readonly gameService: GameService,
        private readonly imageService: ImageService,
    ) {}

    @Get('displays')
    @ApiOperation(gameDocumentation.getGamesDisplay)
    @ApiHeader(gameDocumentation.getGamesDisplay.header)
    @ApiResponse(gameDocumentation.getGamesDisplay.response)
    async getGamesDisplay(@Headers('visibility') visibility: string): Promise<DisplayGameDto[]> {
        return this.gameService.getGamesDisplay(visibility);
    }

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

    @Delete(':id')
    @HttpCode(HttpStatus.OK)
    @ApiOperation(gameDocumentation.deleteGame)
    @ApiResponse(gameDocumentation.deleteGame.responses.success)
    @ApiResponse(gameDocumentation.deleteGame.responses.notFound)
    async deleteGame(@Param('id') id: string): Promise<void> {
        const deleted = await this.gameService.deleteGame(id);
        if (!deleted) {
            throw new NotFoundException('Game not found');
        }
    }

    @Patch(':id')
    @HttpCode(HttpStatus.OK)
    @ApiOperation(gameDocumentation.updateGame)
    @ApiBody(gameDocumentation.updateGame.body)
    @ApiResponse(gameDocumentation.updateGame.responses.success)
    @ApiResponse(gameDocumentation.updateGame.responses.notFound)
    @ApiResponse(gameDocumentation.updateGame.responses.badRequest)
    async updateGame(@Param('id') id: string, @Body() updateGameDto: UpdateGameDto): Promise<void> {
        await this.gameService.updateGame(id, updateGameDto);
    }

    @Get(':id/visibility')
    @ApiOperation(gameDocumentation.getGameVisibility)
    @ApiResponse(gameDocumentation.getGameVisibility.responses.success)
    @ApiResponse(gameDocumentation.getGameVisibility.responses.notFound)
    async getGameVisibility(@Param('id') id: string): Promise<UpdateGameVisibilityDto> {
        return this.gameService.getGameVisibility(id);
    }

    @Patch(':id/visibility')
    @ApiOperation(gameDocumentation.toggleVisibility)
    @ApiResponse(gameDocumentation.toggleVisibility.responses.success)
    @ApiResponse(gameDocumentation.toggleVisibility.responses.notFound)
    @ApiResponse(gameDocumentation.toggleVisibility.responses.conflict)
    async toggleVisibility(@Param('id') id: string, @Query('visibility') visibility: string): Promise<UpdateGameVisibilityDto> {
        const visibilityBoolean: boolean = visibility === 'true';
        return this.gameService.toggleVisibility(id, visibilityBoolean);
    }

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
