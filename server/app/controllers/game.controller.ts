import { GameDocument } from '@app/model/database/game';
import { CreateGameDto } from '@app/model/dto/game/create-game.dto';
import { DisplayGameDto } from '@app/model/dto/game/display-game.dto';
import { UpdateGameVisibilityDto } from '@app/model/dto/game/update/update-game-visibility.dto';
import { ValidateIdFormatPipe } from '@app/pipes/validate-id-format.pipe';
import { GameService } from '@app/providers/game.service';
import { GameVisibility } from '@common/enums/game/game-visibility.enum';
import { Body, Controller, Delete, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';

@Controller('games')
export class GameController {
    constructor(private readonly gameService: GameService) {}
    // READ
    @Get()
    @ApiHeader({
        name: 'visibility',
        description: 'Filter games by visibility (admin/user)',
        required: false,
    })
    async getGames(@Headers('visibility') visibility: GameVisibility = GameVisibility.USER): Promise<DisplayGameDto[]> {
        return this.gameService.getGames(visibility);
    }

    @Get(':id')
    async getGame(@Param('id', ValidateIdFormatPipe) id: string): Promise<GameDocument> {
        return this.gameService.getGame(id);
    }

    // CREATE
    @Post()
    async createGame(@Body() dto: CreateGameDto): Promise<void> {
        await this.gameService.createGame(dto);
    }

    // ✏️ UPDATE
    @Patch(':id/visibility')
    async updateGameVisibility(@Param('id', ValidateIdFormatPipe) id: string, @Body() dto: UpdateGameVisibilityDto): Promise<void> {
        await this.gameService.updateGameVisibility(id, dto);
    }

    // SPECIFIC ACTIONS
    @Post(':id/reset')
    async resetGame(@Param('id', ValidateIdFormatPipe) id: string) {
        return id;
    }

    // DELETE
    @Delete(':id')
    async deleteGame(@Param('id', ValidateIdFormatPipe) id: string): Promise<void> {
        await this.gameService.deleteGame(id);
    }
}
