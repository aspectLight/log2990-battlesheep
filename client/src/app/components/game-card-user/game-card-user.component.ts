import { Component, computed, input, output } from '@angular/core';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { GameCardComponent } from '@app/components/game-card/game-card.component';
import { GAME_CARD_ERROR_MESSAGES } from '@app/shared/constants/game-card/error-messages.constants';
import { GameError } from '@app/shared/enums/game-state.enum';
import { GameDisplay } from '@app/shared/interfaces/game-edition/game.communication';

@Component({
    selector: 'app-game-card-user',
    imports: [ErrorMessageComponent, GameCardComponent],
    templateUrl: './game-card-user.component.html',
    styleUrl: './game-card-user.component.scss',
})
export class GameCardUserComponent {
    gameDisplay = input.required<GameDisplay>();
    createSession = output<string>();
    error = input<GameError>();

    readonly errorMessages = GAME_CARD_ERROR_MESSAGES.user;

    protected readonly errorMessage = computed(() => {
        const currentError = this.error();
        if (!currentError) return undefined;

        return this.errorMessages[currentError];
    });

    protected readonly isButtonDisabled = computed(() => Boolean(this.error()));

    onCreateSession(): void {
        this.createSession.emit(this.gameDisplay().id);
    }
}
