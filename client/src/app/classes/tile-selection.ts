import { Injectable } from '@angular/core';
import { TileType } from '@app/constants/edition-view.constant';

@Injectable({
    providedIn: 'root',
})
export class TileSelection {
    private selectedTile: TileType | null = null;

    setSelectedTile(tile: TileType | null): void {
        // On affecte directement la tuile sans vérifier si c'est la même.
        this.selectedTile = tile;
    }

    getSelectedTile(): TileType | null {
        return this.selectedTile;
    }
}
