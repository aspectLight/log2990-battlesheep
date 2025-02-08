import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_PATHS } from '@app/constants/api-paths.constants';
import { Game } from '@app/interfaces/game';
import { AccessRole } from '@common/enums/access-role.enum';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class GameManagementService {
    private baseUrl = `${environment.serverUrl}${API_PATHS.games}`;

    constructor(private http: HttpClient) {}

    getAllGamesBlueprints(isAdmin: boolean): Observable<Game[]> {
        const role = isAdmin ? AccessRole.ADMIN : AccessRole.USER;
        const headers = new HttpHeaders().set('role', role);
        return this.http.get<Game[]>(this.baseUrl, { headers });
    }

    deleteGameBlueprint(gameId: string): Observable<Game[]> {
        return this.http.delete<Game[]>(`${this.baseUrl}/${gameId}`);
    }

    toggleVisibility(gameId: string, visibility: boolean): Observable<boolean> {
        return this.http.put<boolean>(`${this.baseUrl}/${gameId}?visibility=${visibility}`, {});
    }

    checkIfGameExists(gameId: string): Observable<boolean> {
        return this.http.get<boolean>(`${this.baseUrl}/${gameId}/exists`);

    }
    
    checkGameAttribute<T extends keyof Game>(gameId: string, attribute: T): Observable<Game[T]> {
        return this.http.get<Game[T]>(`${this.baseUrl}/${gameId}/attribute/${attribute}`);
    }
}
