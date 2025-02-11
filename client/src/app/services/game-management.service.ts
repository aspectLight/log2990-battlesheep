import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_PATHS } from '@common/constants/api-paths';
import { DisplayGameDto, GameDto } from '@common/dto/game.dto';
import { GameVisibility } from '@common/enums/game';
import { catchError, map, Observable, of } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class GameManagementService {
    private baseUrl = `${environment.serverUrl}${API_PATHS.games}`;

    constructor(private http: HttpClient) {}

    getAllGamesBlueprints(isAdmin: boolean): Observable<DisplayGameDto[]> {
        const role = isAdmin ? GameVisibility.ADMIN : GameVisibility.USER;
        const headers = new HttpHeaders().set('visibility', role);
        return this.http.get<DisplayGameDto[]>(`${this.baseUrl}/displays`, { headers });
    }

    deleteGameBlueprint(gameId: string, isAdmin: boolean): Observable<DisplayGameDto[]> {
        const role = isAdmin ? GameVisibility.ADMIN : GameVisibility.USER;
        const headers = new HttpHeaders().set('visibility', role);
        return this.http.delete<DisplayGameDto[]>(`${this.baseUrl}/${gameId}`, { headers });
    }

    getGame(gameId: string): Observable<GameDto> {
        return this.http.get<GameDto>(`${this.baseUrl}/${gameId}`);
    }

    toggleVisibility(gameId: string, visibility: boolean): Observable<boolean> {
        return this.http.put<boolean>(`${this.baseUrl}/${gameId}?visibility=${visibility}`, {});
    }

    checkIfGameExists(gameId: string): Observable<boolean> {
        return this.http.head(`${this.baseUrl}/${gameId}`).pipe(
            map(() => true),
            catchError(() => of(false)),
        );
    }

    checkGameAttribute<T extends keyof DisplayGameDto>(gameId: string, attribute: T): Observable<DisplayGameDto[T]> {
        return this.http.get<DisplayGameDto[T]>(`${this.baseUrl}/${gameId}/attribute/${attribute}`);
    }
}
