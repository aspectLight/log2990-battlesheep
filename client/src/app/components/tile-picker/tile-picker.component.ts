import { Component } from '@angular/core';
import { TileSelectionService } from '@app/services/tile-selection.service';
import { TILE_BUTTON_LABELS, TILE_BUTTON_TITLES } from '@app/shared/constants/assets/edition-page.constants';
import { TileType } from '@app/shared/enums/tile.enum';

@Component({
    selector: 'app-tile-picker',
    templateUrl: './tile-picker.component.html',
    styleUrls: ['./tile-picker.component.scss'],
})
export class TilePickerComponent {
    readonly tileTypes = TileType;
    readonly labels = TILE_BUTTON_LABELS;
    readonly titles = TILE_BUTTON_TITLES;

    constructor(private readonly tileSelectionService: TileSelectionService) {}

    onSelectTile(tile: TileType): void {
        this.tileSelectionService.selectTile(tile);
    }
}
