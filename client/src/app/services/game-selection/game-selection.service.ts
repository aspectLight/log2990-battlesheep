import { Injectable, signal } from '@angular/core';

@Injectable({
    providedIn: 'root',
})
export class GameSelectionService {
    private readonly selectedGameIdSignal = signal<string | null>(null);

    selectGame(gameId: string): void {
        this.selectedGameIdSignal.set(gameId);
    }

    clearSelection(): void {
        this.selectedGameIdSignal.set(null);
    }

    getSelectedGameId(): string {
        const gameId = this.selectedGameIdSignal();
        if (!gameId) {
            throw new Error('No game template has been selected');
        }
        return gameId;
    }
}
