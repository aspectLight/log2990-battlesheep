import { CommonModule } from '@angular/common';
import { Component, Signal, computed, inject } from '@angular/core';
import { GameInfoService } from '@app/services/game/state/game-info.service';

@Component({
    selector: 'app-game-timer',
    imports: [CommonModule],
    templateUrl: './game-timer.component.html',
    styleUrls: ['./game-timer.component.scss'],
})
export class GameTimerComponent {
    readonly timer: Signal<number> = computed(() => this.gameInfoService.timer());

    private readonly gameInfoService = inject(GameInfoService);
}
