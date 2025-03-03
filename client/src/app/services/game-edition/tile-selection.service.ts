import { Injectable, signal, Signal } from '@angular/core';
import { TileType } from '@common/enums/tile.enum';
import { NO_SELECTION, TileSelection } from '@shared/interfaces/tile-selection.interface';

@Injectable({
    providedIn: 'root',
})
export class TileSelectionService {
    private readonly selectedTileSignal = signal<TileSelection>(NO_SELECTION);

    getSelectedTile(): Signal<TileSelection> {
        return this.selectedTileSignal.asReadonly();
    }

    selectTile(tileType: TileType | null): void {
        this.selectedTileSignal.set(tileType);
    }
}
