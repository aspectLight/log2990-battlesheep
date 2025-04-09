import { Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { GameCardComponent } from '@app/components/game-card/game-card.component';
import { GAME_CARD_ERROR_MESSAGES } from '@app/constants/game-state.constants';
import { GameError } from '@app/enums/game.enum';
import { GameDisplay } from '@app/interfaces/game/game-state.interface';

@Component({
    selector: 'app-game-card-user',
    imports: [ErrorMessageComponent, GameCardComponent, MatIconModule],
    templateUrl: './game-card-user.component.html',
    styleUrl: './game-card-user.component.scss',
})
export class GameCardUserComponent {
    readonly gameDisplay = input.required<GameDisplay>();
    readonly error = input<GameError>();

    readonly createSession = output<string>();

    readonly errorMessages = GAME_CARD_ERROR_MESSAGES.user;

    readonly errorMessage = computed(() => {
        const currentError = this.error();
        if (!currentError) return undefined;
        return this.errorMessages[currentError];
    });

    readonly isButtonDisabled = computed(() => Boolean(this.error()));

    onCreateSession(): void {
        this.createSession.emit(this.gameDisplay().id);
    }
}
