import { Injectable, inject } from '@angular/core';
import { GameService } from '@app/services/game/state/game.service';
import { SelectedTileService } from '@app/services/game/ui-control/selected-tile.service';
import { MouseButton } from '@app/shared/enums/mouse-button.enum';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { PlayerState } from '@app/shared/interfaces/sprint2';

@Injectable({
    providedIn: 'root',
})
export class GameplayCanvasControllerService {
    private readonly gameService = inject(GameService);
    private readonly selectedTileService = inject(SelectedTileService);

    async onMouseDown(event: MouseEvent, position: Position): Promise<void> {
        // Don't process clicks during movement animation
        if (this.gameService.playerState() === PlayerState.MOVING) {
            return;
        }

        if (event.button === MouseButton.Left) {
            await this.handleLeftClick(position);
        }
        if (event.button === MouseButton.Right) {
            await this.handleRightClick(position);
        }
    }

    private async handleLeftClick(position: Position): Promise<void> {
        // Use the GameService to handle player movement
        this.gameService.movePlayer(position).subscribe({
            error: (err) => {
                throw new Error(`Move request failed: ${err}`);
            },
        });
    }

    private async handleRightClick(position: Position): Promise<void> {
        // Delegate the toggle logic to the SelectedTileService
        this.selectedTileService.toggleSelectedPosition(position);
        return void 0;
    }
}
