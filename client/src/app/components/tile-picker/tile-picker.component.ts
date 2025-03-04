import { Component, inject } from '@angular/core';
import { TileSelectionService } from '@app/services/game-edition/tile-selection.service';
import { TILE_BUTTON_LABELS, TILE_BUTTON_TITLES } from '@app/shared/constants/assets/labels.constants';
import { TileType } from '@common/enums/tile.enum';

@Component({
    selector: 'app-tile-picker',
    templateUrl: './tile-picker.component.html',
    styleUrls: ['./tile-picker.component.scss'],
})
export class TilePickerComponent {
    readonly tileTypes = TileType;
    readonly labels = TILE_BUTTON_LABELS;
    readonly titles = TILE_BUTTON_TITLES;
    readonly availableTiles = [TileType.Water, TileType.Door, TileType.Wall, TileType.Ice, TileType.Grass];

    private readonly tileSelectionService = inject(TileSelectionService);

    onSelectTile(tile: TileType): void {
        this.tileSelectionService.selectTile(tile);
    }
}
