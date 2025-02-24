import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CreateGameDto, GameDto } from '@app/shared/interfaces/game.interface';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

const apiRoutes = {
    games: `${environment.serverUrl}/games`,
} as const;

@Injectable({
    providedIn: 'root',
})
export class GameManagerService {
    constructor(private readonly http: HttpClient) {}

    getGame(gameId: string): Observable<GameDto> {
        return this.http.get<GameDto>(`${apiRoutes.games}/${gameId}`);
    }

    createGame(game: CreateGameDto): Observable<GameDto> {
        return this.http.post<GameDto>(apiRoutes.games, game);
    }

    updateGame(gameId: string, game: Partial<CreateGameDto>): Observable<GameDto> {
        return this.http.patch<GameDto>(`${apiRoutes.games}/${gameId}`, game);
    }

    deleteGame(gameId: string): Observable<void> {
        return this.http.delete<void>(`${apiRoutes.games}/${gameId}`);
    }
}
