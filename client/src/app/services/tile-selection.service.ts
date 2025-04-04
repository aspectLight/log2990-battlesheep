/**
 * Service used for the editor in the container to track the selected tile
 */
import { Injectable, signal, Signal, WritableSignal } from '@angular/core';
import { NO_SELECTION } from '@app/constants/canvas-selection.constants';
import { TileSelection } from '@app/types/canvas.type';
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
