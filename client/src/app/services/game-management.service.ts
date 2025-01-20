import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_PATHS } from '@common/constants/api-paths';
import { GameBlueprintDTO } from '@common/dtos/game/game-blueprint.dto';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class GameManagementService {
    private baseUrl = `${environment.serverUrl}${API_PATHS.gameBlueprints}`;

    constructor(private http: HttpClient) {}

    getAllGamesBlueprints(): Observable<GameBlueprintDTO[]> {
        return this.http.get<GameBlueprintDTO[]>(`${this.baseUrl}`);
    }

    softDeleteGameBlueprint(gameId: string): Observable<void> {
        return this.http.patch<void>(`${this.baseUrl}/${gameId}`, { isDeleted: true });
    }

    toggleVisibility(gameId: string): Observable<void> {
        return this.http.patch<void>(`${this.baseUrl}/${gameId}`, {});
    }
}
