import { Injectable } from '@angular/core';
import { TileType } from '@common/interfaces/map-grid.interface';

@Injectable({
    providedIn: 'root',
})
export class TileSelection {
    private selectedTile: TileType | null = null;

    setSelectedTile(tile: TileType | null): void {
        this.selectedTile = tile;
    }

    getSelectedTile(): TileType | null {
        return this.selectedTile;
    }
}
