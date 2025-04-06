import { CommonModule } from '@angular/common';
import { AfterViewChecked, AfterViewInit, Component, ElementRef, Signal, ViewChild, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GamePlayerDisplayComponent } from '@app/components/game-player-display/game-player-display.component';
import { Player } from '@app/interfaces/player.interface';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';

@Component({
    selector: 'app-game-players-list',
    imports: [CommonModule, GamePlayerDisplayComponent, MatIconModule],
    templateUrl: './game-players-list.component.html',
    styleUrls: ['./game-players-list.component.scss'],
})
export class GamePlayersListComponent implements AfterViewInit, AfterViewChecked {
    @ViewChild('playersContent') private readonly playersContainer: ElementRef;

    readonly gamePlayerService = inject(GamePlayerService);
    readonly gameState = inject(GameStateService);

    readonly players: Signal<Player[]> = this.gamePlayerService.players;
    readonly currentPlayerId: Signal<string | undefined> = this.gameState.currentPlayerId;
    readonly myPlayerId: Signal<string | null> = this.gameState.myPlayerId;
    readonly adminId: Signal<string | undefined> = this.gameState.adminId;

    ngAfterViewInit(): void {
        this.checkForOverflow();
    }

    ngAfterViewChecked(): void {
        this.checkForOverflow();
    }

    private checkForOverflow(): void {
        if (this.playersContainer) {
            const element = this.playersContainer.nativeElement;
            const isOverflowing = element.scrollHeight > element.clientHeight;

            if (isOverflowing) {
                element.classList.add('overflowing');
            } else {
                element.classList.remove('overflowing');
            }
        }
    }
}
