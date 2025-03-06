import { Injectable, inject } from '@angular/core';
import { MouseButton } from '@app/shared/enums/mouse-button.enum';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { GameService } from './game.service';

@Injectable({
    providedIn: 'root',
})
export class GameplayCanvasControllerService {
    private readonly gameService = inject(GameService);
    // private readonly selectedTileService = inject(SelectedTileService);

    async onMouseDown(event: MouseEvent, position: Position): Promise<void> {
        if (event.button === MouseButton.Left) {
            await this.handleLeftClick(position);
        }
        if (event.button === MouseButton.Right) {
            await this.handleRightClick();
        }
    }

    private async handleLeftClick(position: Position): Promise<void> {
        this.gameService.updatePlayerPosition(position);
        return void 0;
    }

    private async handleRightClick(): Promise<void> {
        // this.selectedTileService.setSelectedPosition(position);
        return void 0;
    }
}
