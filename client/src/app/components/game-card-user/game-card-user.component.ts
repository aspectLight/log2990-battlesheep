import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Game } from '@app/interfaces/game';
import { GameManagementService } from '@app/services/game-management.service';
import { ErrorMessageComponent } from '../error-message/error-message.component';
import { GameCardComponent } from '../game-card/game-card.component';

@Component({
    selector: 'app-game-card-user',
    imports: [GameCardComponent, ErrorMessageComponent],
    templateUrl: './game-card-user.component.html',
    styleUrl: './game-card-user.component.scss',
})
export class GameCardUserComponent {
    @Input() gameBlueprint: Game;
    @Output() createSession = new EventEmitter<string>();
    isAdmin: boolean = false;
    isGameDeleted: boolean = false;
    isGameInvisible: boolean = false;

    constructor(private gameManagementService: GameManagementService) {}

    onCreateSession(): void {
        this.checkGameVisibilityAndExistence();
    }

    private checkGameVisibilityAndExistence(): void {
        this.gameManagementService.checkGameAttribute(this.gameBlueprint.id, 'visibility').subscribe({
            next: (visibility) => {
                this.handleVisibilityResponse(visibility);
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
        console.log('setGameInvisible');
        this.isGameInvisible = true;
    }

    private emitCreateSession(): void {
        this.createSession.emit(this.gameBlueprint.id);
    }

    private markGameAsDeleted(): void {
        this.isGameDeleted = true;
    }
}
