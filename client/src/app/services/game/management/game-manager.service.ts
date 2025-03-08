import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_PATHS } from '@common/constants/api-paths';
import { CreateGameDto, DisplayGameDto, GameDto, UpdateGameDto } from '@common/dto/game.dto';
import { Visibility } from '@common/enums/visibility.enum';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class GameManagerService {
    private readonly baseUrl: string = environment.serverUrl;
    private readonly gamesEndpoint: string = `${this.baseUrl}${API_PATHS.games.base}`;

    constructor(private readonly http: HttpClient) {}

    getGamesDisplay(visibility?: Visibility): Observable<DisplayGameDto[]> {
        const params = visibility ? new HttpParams().set(API_PATHS.games.queryParams.visibility, visibility) : undefined;
        return this.http.get<DisplayGameDto[]>(this.gamesEndpoint, { params });
    }

    getGame(gameId: string): Observable<GameDto> {
        return this.http.get<GameDto>(`${this.gamesEndpoint}/${gameId}`);
    }

    createGame(game: CreateGameDto): Observable<void> {
        return this.http.post<void>(this.gamesEndpoint, game);
    }

    updateGame(gameId: string, game: UpdateGameDto): Observable<void> {
        return this.http.patch<void>(`${this.gamesEndpoint}/${gameId}`, game);
    }

    deleteGame(gameId: string): Observable<void> {
        return this.http.delete<void>(`${this.gamesEndpoint}/${gameId}`);
    }

    toggleVisibility(gameId: string, newVisibility: boolean): Observable<{ visibility: boolean }> {
        const params = new HttpParams().set(API_PATHS.games.queryParams.visibility, newVisibility.toString());
        return this.http.patch<{ visibility: boolean }>(`${this.gamesEndpoint}/${gameId}/${API_PATHS.games.visibility}`, null, { params });
    }

    getGameVisibility(gameId: string): Observable<boolean> {
        return this.http.get<boolean>(`${this.gamesEndpoint}/${gameId}/${API_PATHS.games.visibility}`);
    }

    verifyGameExists(gameId: string): Observable<void> {
        return this.http.head<void>(`${this.gamesEndpoint}/${gameId}`);
    }
}
