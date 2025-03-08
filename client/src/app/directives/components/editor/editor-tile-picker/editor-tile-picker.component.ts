import { Component, inject } from '@angular/core';
import { TileSelectionService } from '@app/services/editor/ui-control/tile-selection.service';
import { TILE_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { TILE_BUTTON_LABELS, TILE_BUTTON_TITLES } from '@app/shared/constants/assets/labels.constants';
import { TileType } from '@common/enums/tile.enum';

@Component({
    selector: 'app-editor-tile-picker',
    templateUrl: './editor-tile-picker.component.html',
    styleUrls: ['./editor-tile-picker.component.scss'],
})
export class EditorTilePickerComponent {
    readonly tileTypes = TileType;
    readonly labels = TILE_BUTTON_LABELS;
    readonly titles = TILE_BUTTON_TITLES;
    readonly availableTiles = [TileType.Water, TileType.Door, TileType.Wall, TileType.Ice];
    readonly tileImages = TILE_IMAGES_PATHS;

    private readonly tileSelectionService = inject(TileSelectionService);

    onSelectTile(tile: TileType): void {
        this.tileSelectionService.selectTile(tile);
    }

    isSelected(tile: TileType): boolean {
        return this.tileSelectionService.getSelectedTile()() === tile;
    }

    getTileImagePath(tile: TileType): string {
        const imagePath = this.tileImages[tile];
        if (typeof imagePath === 'string') {
            return imagePath;
        }
        return imagePath.closed;
    }
}
