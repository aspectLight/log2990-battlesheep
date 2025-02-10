import { Component } from '@angular/core';
import { TileSelection } from '@app/classes/tile-selection';
import { TileType } from '@app/constants/edition-view.constant';

@Component({
    selector: 'app-tile-picker',
    imports: [],
    templateUrl: './tile-picker.component.html',
    styleUrl: './tile-picker.component.scss',
})
export class TilePickerComponent {
    constructor(private tileSelection: TileSelection) {}

    selectTile(tile: TileType): void {
        this.tileSelection.setSelectedTile(tile);
    }
}
