import { CommonModule } from '@angular/common';
import { Component, Signal, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TIME_FORMAT } from '@app/constants/game-state.constants';
import { GameStateService } from '@app/services/game-state/game-state.service';

@Component({
    selector: 'app-game-timer',
    imports: [CommonModule, MatIconModule],
    templateUrl: './game-timer.component.html',
    styleUrls: ['./game-timer.component.scss'],
})
export class GameTimerComponent {
    readonly isTimerPaused = computed(() => this.gameState.isTimerPaused());

    readonly formattedTime: Signal<string> = computed(() => {
        if (this.isTimerPaused()) {
            return '--:--';
        }

        const seconds = this.timer();
        if (seconds === undefined || seconds === null) return TIME_FORMAT.defaultDisplay;

        const minutes = Math.floor(seconds / TIME_FORMAT.secondsInMinute);
        const remainingSeconds = seconds % TIME_FORMAT.secondsInMinute;

        const formattedMinutes = minutes.toString().padStart(TIME_FORMAT.padding.length, TIME_FORMAT.padding.char);
        const formattedSeconds = remainingSeconds.toString().padStart(TIME_FORMAT.padding.length, TIME_FORMAT.padding.char);

        return `${formattedMinutes}:${formattedSeconds}`;
    });

    private readonly timer: Signal<number> = computed(() => this.gameState.timer());
    private readonly gameState = inject(GameStateService);
}
