import { Component, computed, input, output } from '@angular/core';
import { GAME_CARD_ERROR_MESSAGES } from '@app/constants/error-messages.constants';
import { ErrorMessageComponent } from '@app/directives/components/error-message/error-message.component';
import { GameCardComponent } from '@app/directives/components/game-card/game-card.component';
import { GameError } from '@app/enums/game-state.enum';
import { GameDisplay } from '@app/interfaces/game.communication';

@Component({
    selector: 'app-game-card-user',
    imports: [ErrorMessageComponent, GameCardComponent],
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
