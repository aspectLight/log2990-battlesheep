import { Injectable, signal } from '@angular/core';
import { GameDisplay } from '@app/shared/interfaces/game-display/game.display';
import { Visibility } from '@common/enums/visibility.enum';
import { Observable, from } from 'rxjs';
import { tap } from 'rxjs/operators';
import { GameManagerService } from './communication/game-manager.service';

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
        this.gameManager.getGamesDisplay(visibility).subscribe((games) => {
            this.gameDisplays.set(games);
        });
    }

    deleteGame(gameId: string): void {
        this.gameManager.deleteGame(gameId).subscribe(() => {
            this.gameDisplays.update((games) => games.filter((game) => game.id !== gameId));
        });
    }

    toggleVisibility(gameId: string, visibility: boolean): Observable<boolean> {
        return from(this.gameManager.toggleVisibility(gameId, visibility)).pipe(
            tap((newVisibility) => this.updateGameVisibility(gameId, newVisibility)),
        );
    }

    private updateGameVisibility(gameId: string, newVisibility: boolean): void {
        this.gameDisplays.update((games) => games.map((game) => (game.id === gameId ? { ...game, visibility: newVisibility } : game)));
    }
}
