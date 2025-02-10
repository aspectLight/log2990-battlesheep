import { Injectable } from '@angular/core';
import { TileType } from '@app/constants/edition-view.constant';

@Injectable({
    providedIn: 'root',
})
export class TileSelection {
    private selectedTile: TileType | null = null;

    setSelectedTile(tile: TileType | null): void {
        if (this.selectedTile === tile) {
            this.selectedTile = null;
        } else {
            this.selectedTile = tile;
        }
    }

    getSelectedTile(): TileType | null {
        return this.selectedTile;
    }
}
