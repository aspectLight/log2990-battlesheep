import { HttpClient, HttpHeaders } from '@angular/common/http';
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
    private readonly baseUrl: string;

    constructor(private readonly http: HttpClient) {
        this.baseUrl = environment.serverUrl;
    }

    getGamesDisplay(visibility?: Visibility): Observable<DisplayGameDto[]> {
        const headers = visibility ? new HttpHeaders().set('visibility', visibility) : undefined;
        return this.http.get<DisplayGameDto[]>(`${this.baseUrl}${API_PATHS.games}/displays`, { headers });
    }

    getGame(gameId: string): Observable<GameDto> {
        return this.http.get<GameDto>(`${this.baseUrl}${API_PATHS.games}/${gameId}`);
    }

    createGame(game: CreateGameDto): Observable<void> {
        return this.http.post<void>(`${this.baseUrl}${API_PATHS.games}`, game);
    }

    updateGame(gameId: string, game: UpdateGameDto): Observable<void> {
        return this.http.patch<void>(`${this.baseUrl}${API_PATHS.games}/${gameId}`, game);
    }

    deleteGame(gameId: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}${API_PATHS.games}/${gameId}`);
    }

    toggleVisibility(gameId: string, newVisibility: boolean): Observable<{ visibility: boolean }> {
        return this.http.patch<{ visibility: boolean }>(`${this.baseUrl}${API_PATHS.games}/${gameId}/visibility`, null, {
            params: { visibility: newVisibility.toString() },
        });
    }

    getGameVisibility(gameId: string): Observable<boolean> {
        return this.http.get<boolean>(`${this.baseUrl}${API_PATHS.games}/${gameId}/visibility`);
    }

    verifyGameExists(gameId: string): Observable<void> {
        return this.http.head<void>(`${this.baseUrl}${API_PATHS.games}/${gameId}`);
    }
}
