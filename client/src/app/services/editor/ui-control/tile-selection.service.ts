import { Injectable, signal, Signal, WritableSignal } from '@angular/core';
import { NO_SELECTION, TileSelection } from '@app/shared/interfaces/game-edition/tile-selection.interface';
import { TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class TileSelectionService {
    private readonly selectedTileSignal: WritableSignal<TileSelection>;

    constructor() {
        this.selectedTileSignal = signal<TileSelection>(NO_SELECTION);
    }

    getSelectedTile(): Signal<TileSelection> {
        return this.selectedTileSignal.asReadonly();
    }

    selectTile(tileType: TileType | null): void {
        this.selectedTileSignal.set(tileType);
    }
}
