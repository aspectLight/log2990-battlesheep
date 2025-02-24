import { Component } from '@angular/core';
import { CanvasComponent } from '@app/components/canvas/canvas.component';
import { DraggableItemListComponent } from '@app/components/draggable-item-list/draggable-item-list.component';
import { GameMetadataFormComponent } from '@app/components/game-metadata-form/game-metadata-form.component';
import { TilePickerComponent } from '@app/components/tile-picker/tile-picker.component';
import { BoardContainerMediator } from '@app/services/board-container-mediator.service';
import { mockBoardConfig } from '@app/shared/constants/test';
import { GameEditionConfig } from '@app/shared/interfaces/game-edition.interface';

@Component({
    selector: 'app-game-edition-page',
    standalone: true,
    imports: [GameMetadataFormComponent, CanvasComponent, TilePickerComponent, DraggableItemListComponent],
    templateUrl: './game-edition-page.component.html',
    styleUrl: './game-edition-page.component.scss',
})
export class GameEditionPageComponent {
    constructor(private readonly boardContainerMediator: BoardContainerMediator) {
        const config: GameEditionConfig = {
            gameMode: mockBoardConfig.gameMode,
            gameSize: mockBoardConfig.gameSize,
            tiles: mockBoardConfig.tiles,
            items: mockBoardConfig.items,
        };
        this.boardContainerMediator.initialize(config);
    }
}
