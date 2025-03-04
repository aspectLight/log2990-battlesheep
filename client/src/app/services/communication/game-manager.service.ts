import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { apiRoutes } from '@app/shared/constants/api/http.constants';
import { CreateGameDto, DisplayGameDto, GameDto, UpdateGameDto } from '@common/dto/game.dto';
import { Visibility } from '@common/enums/visibility.enum';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameManagerService {
    constructor(private readonly http: HttpClient) {}

    getGamesDisplay(visibility?: Visibility): Observable<DisplayGameDto[]> {
        const headers = visibility ? new HttpHeaders().set('visibility', visibility) : undefined;
        return this.http.get<DisplayGameDto[]>(apiRoutes.games + '/displays', { headers });
    }

    getGame(gameId: string): Observable<GameDto> {
        return this.http.get<GameDto>(`${apiRoutes.games}/${gameId}`);
    }

    createGame(game: CreateGameDto): Observable<void> {
        return this.http.post<void>(apiRoutes.games, game);
    }

    updateGame(gameId: string, game: UpdateGameDto): Observable<void> {
        return this.http.patch<void>(`${apiRoutes.games}/${gameId}`, game);
    }

    deleteGame(gameId: string): Observable<void> {
        return this.http.delete<void>(`${apiRoutes.games}/${gameId}`);
    }

    toggleVisibility(gameId: string, newVisibility: boolean): Observable<{ visibility: boolean }> {
        return this.http.patch<{ visibility: boolean }>(`${apiRoutes.games}/${gameId}/visibility`, null, {
            params: { visibility: newVisibility.toString() },
        });
    }

    getGameVisibility(gameId: string): Observable<boolean> {
        return this.http.get<boolean>(`${apiRoutes.games}/${gameId}/visibility`);
    }

    verifyGameExists(gameId: string): Observable<void> {
        return this.http.head<void>(`${apiRoutes.games}/${gameId}`);
    }
}
