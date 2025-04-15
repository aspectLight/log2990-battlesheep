import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_PATHS } from '@common/constants/api-paths';
import { CreateGameDto, DisplayGameDto, GameDto, UpdateGameDto } from '@common/dtos';
import { Visibility } from '@common/enums/visibility.enum';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class GameManagerService {
    private readonly baseUrl: string = environment.serverUrl;
    private readonly http = inject(HttpClient);

    getGamesDisplay(visibility?: Visibility): Observable<DisplayGameDto[]> {
        const headers = visibility ? { visibility: visibility.toString() } : undefined;
        return this.http.get<DisplayGameDto[]>(`${this.baseUrl}${API_PATHS.games.displays}`, { headers });
    }

    getGame(gameId: string): Observable<GameDto> {
        return this.http.get<GameDto>(`${this.baseUrl}${API_PATHS.games.byId(gameId)}`);
    }

    createGame(game: CreateGameDto): Observable<void> {
        return this.http.post<void>(`${this.baseUrl}${API_PATHS.games.base}`, game);
    }

    updateGame(gameId: string, game: UpdateGameDto): Observable<void> {
        return this.http.patch<void>(`${this.baseUrl}${API_PATHS.games.byId(gameId)}`, game);
    }

    deleteGame(gameId: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}${API_PATHS.games.byId(gameId)}`);
    }

    toggleVisibility(gameId: string, newVisibility: boolean): Observable<{ visibility: boolean }> {
        const params = new HttpParams().set(API_PATHS.queryParams.visibility, newVisibility.toString());
        return this.http.patch<{ visibility: boolean }>(`${this.baseUrl}${API_PATHS.games.visibility(gameId)}`, null, { params });
    }

    getGameVisibility(gameId: string): Observable<boolean> {
        return this.http.get<boolean>(`${this.baseUrl}${API_PATHS.games.visibility(gameId)}`);
    }

    verifyGameExists(gameId: string): Observable<void> {
        return this.http.head<void>(`${this.baseUrl}${API_PATHS.games.byId(gameId)}`);
    }
}
