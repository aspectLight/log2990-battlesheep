import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { GameManagerService } from '@app/services/game/management/game-manager.service';
import { GameError } from '@app/shared/enums/game-state.enum';
import { GameDisplay } from '@app/shared/interfaces/game-edition/game.communication';
import { Visibility } from '@common/enums/visibility.enum';
import { Observable, catchError, map, of, tap, throwError } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameDisplayService {
    private readonly gameDisplays = signal<GameDisplay[]>([]);

    constructor(private readonly gameManager: GameManagerService) {}

    get displays() {
        return this.gameDisplays.asReadonly();
    }

    getGameDisplays(visibility?: Visibility): void {
        this.gameManager
            .getGamesDisplay(visibility)
            .pipe(
                tap((games) => {
                    this.gameDisplays.set(games);
                }),
                catchError(() => {
                    this.gameDisplays.set([]);
                    return of([]);
                }),
            )
            .subscribe();
    }

    deleteGame(gameId: string): Observable<void> {
        return this.gameManager.deleteGame(gameId).pipe(
            tap(() => {
                this.gameDisplays.update((displays) => displays.filter((game) => game.id !== gameId));
            }),
            map(() => void 0),
            catchError((error: HttpErrorResponse) => {
                if (error.status === HttpStatusCode.NotFound) {
                    return throwError(() => GameError.NotFound);
                }
                return throwError(() => GameError.Error);
            }),
        );
    }

    getGameVisibility(gameId: string): Observable<void> {
        return this.gameManager.getGameVisibility(gameId).pipe(
            map(() => void 0),
            catchError((error: HttpErrorResponse) => {
                if (error.status === HttpStatusCode.NotFound) {
                    return throwError(() => GameError.NotFound);
                }
                return throwError(() => GameError.Error);
            }),
        );
    }

    toggleVisibility(gameId: string, newVisibility: boolean): Observable<void> {
        return this.gameManager.toggleVisibility(gameId, newVisibility).pipe(
            map((response: { visibility: boolean }) => {
                const updatedDisplays = this.gameDisplays().map((game) => (game.id === gameId ? { ...game, visibility: response.visibility } : game));
                this.gameDisplays.set(updatedDisplays);
                return void 0;
            }),
            catchError((error) => {
                if (error instanceof HttpErrorResponse) {
                    if (error.status === HttpStatusCode.NotFound) {
                        return throwError(() => GameError.NotFound);
                    }
                    if (error.status === HttpStatusCode.Conflict) {
                        return throwError(() => GameError.VisibilityConflict);
                    }
                }
                return throwError(() => GameError.Error);
            }),
        );
    }

    checkIfGameExists(gameId: string): Observable<void> {
        return this.gameManager.verifyGameExists(gameId).pipe(
            map(() => void 0),
            catchError((error: HttpErrorResponse) => {
                if (error.status === HttpStatusCode.NotFound) {
                    return throwError(() => GameError.NotFound);
                }
                return throwError(() => GameError.Error);
            }),
        );
    }
}
