import { Injectable, OnDestroy, inject } from '@angular/core';
import { MouseButton } from '@app/shared/enums/mouse-button.enum';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { Subject } from 'rxjs';
import { GameService } from './game.service';

@Injectable({
    providedIn: 'root',
})
export class GameplayCanvasControllerService implements OnDestroy {
    private readonly gameService = inject(GameService);
    private readonly destroy$ = new Subject<void>();

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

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
        // Right-click handling will be implemented later
    }
}
