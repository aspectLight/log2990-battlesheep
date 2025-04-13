import { Injectable, Signal, signal } from '@angular/core';
import { Position } from '@app/interfaces/core/coordinate.interface';

@Injectable({
    providedIn: 'root',
})
export class SelectedTileService {
    private readonly selectedPosition = signal<Position | null>(null);
    private readonly lastSelectedPosition = signal<Position | null>(null);
    private isSelectionInProgress = false;

    toggleSelectedPosition(position: Position): boolean {
        if (this.isSelectionLocked()) return false;
        this.lockSelection();

        try {
            const currentPosition = this.selectedPosition();
            const isDeselection = this.isPositionEqual(currentPosition, position);

            this.clearCurrentSelection();

            if (isDeselection) {
                this.clearLastSelection();
                return true;
            } else {
                this.selectNewPosition(position);
                return false;
            }
        } finally {
            this.unlockSelection();
        }
    }

    getSelectedPosition(): Signal<Position | null> {
        return this.selectedPosition;
    }

    getLastSelectedPositionValue(): Position | null {
        return this.lastSelectedPosition();
    }

    private isPositionEqual(pos1: Position | null, pos2: Position | null): boolean {
        if (!pos1 || !pos2) return false;
        return pos1.row === pos2.row && pos1.col === pos2.col;
    }

    private isSelectionLocked(): boolean {
        return this.isSelectionInProgress;
    }

    private lockSelection(): void {
        this.isSelectionInProgress = true;
    }

    private unlockSelection(): void {
        this.isSelectionInProgress = false;
    }

    private clearCurrentSelection(): void {
        this.selectedPosition.set(null);
    }

    private clearLastSelection(): void {
        this.lastSelectedPosition.set(null);
    }

    private selectNewPosition(position: Position): void {
        this.selectedPosition.set(position);
        this.updateLastPosition(position);
    }

    private updateLastPosition(position: Position): void {
        this.lastSelectedPosition.set({ ...position });
    }
}
