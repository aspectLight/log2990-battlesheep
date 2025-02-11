import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_PATHS } from '@common/constants/api-paths';
import { GameDisplayDto, GameDto } from '@common/dto/game.dto';
import { AccessRole } from '@common/enums/access-role.enum';
import { catchError, map, Observable, of } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class GameManagementService {
    private baseUrl = `${environment.serverUrl}${API_PATHS.games}`;

    constructor(private http: HttpClient) {}

    getAllGamesBlueprints(isAdmin: boolean): Observable<GameDisplayDto[]> {
        const role = isAdmin ? AccessRole.ADMIN : AccessRole.USER;
        const headers = new HttpHeaders().set('visibility', role);
        return this.http.get<GameDisplayDto[]>(`${this.baseUrl}/displays`, { headers });
    }

    getGame(gameId: string): Observable<GameDto> {
        return this.http.get<GameDto>(`${this.baseUrl}/${gameId}`);
    }

    deleteGameBlueprint(gameId: string): Observable<GameDisplayDto[]> {
        return this.http.delete<GameDisplayDto[]>(`${this.baseUrl}/${gameId}`);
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

    checkGameAttribute<T extends keyof GameDisplayDto>(gameId: string, attribute: T): Observable<GameDisplayDto[T]> {
        return this.http.get<GameDisplayDto[T]>(`${this.baseUrl}/${gameId}/attribute/${attribute}`);
    }
}
