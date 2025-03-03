import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas.interface';
import { CreateGame, Game } from '@app/shared/interfaces/game';
import { CreateGameDto, GameDto, ItemDto, TileDto } from '@common/interfaces/dto/game.dto';
import { Observable, map } from 'rxjs';
import { environment } from 'src/environments/environment';

const apiRoutes = {
    games: `${environment.serverUrl}/games`,
} as const;

@Injectable({
    providedIn: 'root',
})
export class GameManagerService {
    constructor(private readonly http: HttpClient) {}

    getGame(gameId: string): Observable<Game> {
        return this.http.get<GameDto>(`${apiRoutes.games}/${gameId}`).pipe(
            map((game) => ({
                ...game,
                tiles: game.tiles.map((row) => row.map((tile) => this.convertFromTileDto(tile))),
                items: game.items.map((item) => this.convertFromItemDto(item)),
            })),
        );
    }

    createGame(game: CreateGame): Observable<Game> {
        const gameDto: CreateGameDto = {
            ...game,
            tiles: game.tiles.map((row) => row.map((tile) => this.convertToTileDto(tile))),
            items: game.items.map((item) => this.convertToItemDto(item)),
        };
        return this.http.post<GameDto>(apiRoutes.games, gameDto).pipe(
            map((response) => ({
                ...response,
                tiles: response.tiles.map((row) => row.map((tile) => this.convertFromTileDto(tile))),
                items: response.items.map((item) => this.convertFromItemDto(item)),
            })),
        );
    }

    updateGame(gameId: string, game: Partial<CreateGame>): Observable<Game> {
        const gameDto = {
            ...game,
            tiles: game.tiles?.map((row) => row.map((tile) => this.convertToTileDto(tile))),
            items: game.items?.map((item) => this.convertToItemDto(item)),
        };
        return this.http.patch<GameDto>(`${apiRoutes.games}/${gameId}`, gameDto).pipe(
            map((response) => ({
                ...response,
                tiles: response.tiles.map((row) => row.map((tile) => this.convertFromTileDto(tile))),
                items: response.items.map((item) => this.convertFromItemDto(item)),
            })),
        );
    }

    deleteGame(gameId: string): Observable<void> {
        return this.http.delete<void>(`${apiRoutes.games}/${gameId}`);
    }

    private convertFromTileDto(tile: TileDto): CanvasTile {
        return { ...tile };
    }

    private convertFromItemDto(item: ItemDto): CanvasItem {
        return { ...item };
    }

    private convertToTileDto(tile: CanvasTile): TileDto {
        return { ...tile };
    }

    private convertToItemDto(item: CanvasItem): ItemDto {
        return { ...item };
    }
}
