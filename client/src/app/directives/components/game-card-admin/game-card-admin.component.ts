import { CommonModule } from '@angular/common';
import { Component, Signal, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GAME_CARD_ERROR_MESSAGES } from '@app/constants/error-messages.constants';
import { ErrorMessageComponent } from '@app/directives/components/error-message/error-message.component';
import { GameCardComponent } from '@app/directives/components/game-card/game-card.component';
import { GameError } from '@app/enums/game-state.enum';
import { GameDisplay, GameVisibilityAction } from '@app/interfaces/game.communication';

const VISIBILITY_ICON = {
    visible: 'visibility',
    hidden: 'visibility_off',
} as const;

@Component({
    selector: 'app-game-card-admin',
    imports: [CommonModule, GameCardComponent, MatIconModule, ErrorMessageComponent],
    templateUrl: './game-card-admin.component.html',
    styleUrl: './game-card-admin.component.scss',
})
export class GameCardAdminComponent {
    readonly gameDisplay = input.required<GameDisplay>();
    readonly error = input<GameError>();

    readonly delete = output<string>();
    readonly edit = output<string>();
    readonly toggleVisibility = output<GameVisibilityAction>();

    readonly errorMessages = GAME_CARD_ERROR_MESSAGES.admin;
    readonly isButtonsDisabled: Signal<boolean>;
    readonly isVisible: Signal<boolean>;
    readonly visibilityIcon: Signal<string>;
    readonly errorMessage: Signal<string | undefined>;

    constructor() {
        this.isButtonsDisabled = computed(() => Boolean(this.error()));
        this.isVisible = computed(() => this.gameDisplay().visibility);
        this.visibilityIcon = computed(() => (this.isVisible() ? VISIBILITY_ICON.visible : VISIBILITY_ICON.hidden));
        this.errorMessage = computed(() => {
            const currentError = this.error();
            if (!currentError) return undefined;
            return this.errorMessages[currentError];
        });
    }

    onDeleteGame(): void {
        this.delete.emit(this.gameDisplay().id);
    }

    onToggleVisibility(): void {
        this.toggleVisibility.emit({
            gameId: this.gameDisplay().id,
            currentVisibility: this.gameDisplay().visibility,
        });
    }

    onEditGame(): void {
        this.edit.emit(this.gameDisplay().id);
    }
}
