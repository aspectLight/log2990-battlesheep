import { Injectable, Signal, signal } from '@angular/core';

/**
 * Service to manage the selected game template ID across the application
 */
@Injectable({
    providedIn: 'root',
})
export class GameSelectionService {
    readonly selectedGameId: Signal<string | null>;

    private readonly selectedGameIdSignal = signal<string | null>(null);

    constructor() {
        this.selectedGameId = this.selectedGameIdSignal.asReadonly();
    }

    /**
     * Sets the selected game template ID
     * @param gameId The game template ID to select
     */
    selectGame(gameId: string): void {
        this.selectedGameIdSignal.set(gameId);
    }

    /**
     * Clears the selected game template ID
     */
    clearSelection(): void {
        this.selectedGameIdSignal.set(null);
    }

    /**
     * Gets the current selected game template ID
     * @returns The selected game template ID or null if none selected
     * @throws Error if no game is selected
     */
    getSelectedGameId(): string {
        const gameId = this.selectedGameIdSignal();
        if (!gameId) {
            throw new Error('No game template has been selected');
        }
        return gameId;
    }
}
