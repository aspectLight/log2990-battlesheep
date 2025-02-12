import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { GameCardComponent } from '@app/components/game-card/game-card.component';
import { GAME_CARD_ERROR_MESSAGES } from '@app/constants/error-messages.constant';
import { GameManagementService } from '@app/services/game-management.service';
import { DisplayGameDto } from '@common/dto/game.dto';

@Component({
    selector: 'app-game-card-user',
    imports: [GameCardComponent, ErrorMessageComponent],
    templateUrl: './game-card-user.component.html',
    styleUrl: './game-card-user.component.scss',
})
export class GameCardUserComponent {
    @Input() gameBlueprint: DisplayGameDto;
    @Output() createSession = new EventEmitter<string>();
    isAdmin: boolean = false;
    isGameDeleted: boolean = false;
    isGameInvisible: boolean = false;

    errorMessages = GAME_CARD_ERROR_MESSAGES.user;

    constructor(private gameManagementService: GameManagementService) {}

    onCreateSession(): void {
        this.checkGameVisibilityAndExistence();
    }

    private checkGameVisibilityAndExistence(): void {
        this.gameManagementService.getGame(this.gameBlueprint.id).subscribe({
            next: (game) => {
                this.handleVisibilityResponse(game.visibility);
            },
            error: () => this.markGameAsDeleted(),
        });
    }

    private handleVisibilityResponse(visibility: boolean | { visibility: boolean }): void {
        const isVisible = this.extractVisibility(visibility);

        if (isVisible) {
            this.emitCreateSession();
        } else {
            this.setGameInvisible();
        }
    }

    private extractVisibility(visibility: boolean | { visibility: boolean }): boolean {
        return typeof visibility === 'object' ? visibility.visibility : visibility;
    }

    private setGameInvisible(): void {
        this.isGameInvisible = true;
    }

    private markGameAsDeleted(): void {
        this.isGameDeleted = true;
    }

    private emitCreateSession(): void {
        console.log(this.gameBlueprint.id);
        this.createSession.emit(this.gameBlueprint.id);
    }
}
