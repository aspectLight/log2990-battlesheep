import { Injectable, signal } from '@angular/core';
import { Position } from '@app/shared/interfaces/common/position.interface';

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

    setSelectedPosition(position: Position | null): void {
        if (this.isSelectionLocked()) return;
        this.lockSelection();

        try {
            this.updatePositions(position);
        } finally {
            this.unlockSelection();
        }
    }

    getSelectedPosition() {
        return this.selectedPosition;
    }

    getLastSelectedPosition() {
        return this.lastSelectedPosition;
    }

    getLastSelectedPositionValue(): Position | null {
        return this.lastSelectedPosition();
    }

    clearSelection(): void {
        if (this.isSelectionLocked()) return;
        this.lockSelection();

        try {
            this.clearAllSelections();
        } finally {
            this.unlockSelection();
        }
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

    private clearAllSelections(): void {
        this.clearCurrentSelection();
        this.clearLastSelection();
    }

    private selectNewPosition(position: Position): void {
        this.selectedPosition.set(position);
        this.updateLastPosition(position);
    }

    private updateLastPosition(position: Position): void {
        this.lastSelectedPosition.set({ ...position });
    }

    private updatePositions(position: Position | null): void {
        this.selectedPosition.set(position);
        if (position) {
            this.updateLastPosition(position);
        } else {
            this.clearLastSelection();
        }
    }
}
