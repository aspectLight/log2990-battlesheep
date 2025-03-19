import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { GameAction } from '@app/interfaces/game.interface';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { firstValueFrom } from 'rxjs';

@Component({
    selector: 'app-game-actions',
    imports: [CommonModule],
    templateUrl: './game-actions.component.html',
    styleUrls: ['./game-actions.component.scss'],
})
export class GameActionsComponent {
    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly gameState = inject(GameStateService);
    private readonly router = inject(Router);

    async abandonGame(): Promise<void> {
        await this.handleGameAction(this.gamePlayerService.abandonGame.bind(this.gamePlayerService), true);
    }

    async endTurn(): Promise<void> {
        await this.handleGameAction(this.gamePlayerService.endTurn.bind(this.gamePlayerService));
    }

    isMyTurn(): boolean {
        const myId = this.gameState.myPlayerId();
        const currentId = this.gameState.currentPlayerId();
        return myId !== null && myId === currentId;
    }

    private async handleGameAction(action: GameAction, navigateOnSuccess = false): Promise<void> {
        try {
            await firstValueFrom(action());
            if (navigateOnSuccess) {
                await this.navigateToHome();
            }
        } catch (error) {
            await this.navigateToHome();
        }
    }

    private async navigateToHome(): Promise<void> {
        await this.router.navigate([ROUTES.home]);
    }
}
