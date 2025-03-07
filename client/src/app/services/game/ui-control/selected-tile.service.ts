import { Injectable, signal } from '@angular/core';
import { Position } from '@app/shared/interfaces/common/position.interface';

@Injectable({
    providedIn: 'root',
})
export class SelectedTileService {
    private readonly selectedPosition = signal<Position | null>(null);

    setSelectedPosition(position: Position | null): void {
        this.selectedPosition.set(position);
    }

    getSelectedPosition() {
        return this.selectedPosition;
    }
}
