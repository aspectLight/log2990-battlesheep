import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ErrorMessageComponent } from '@app/components/error-message/error-message.component';
import { GameCardComponent } from '@app/components/game-card/game-card.component';
import { GAME_CARD_ERROR_MESSAGES } from '@app/constants/error-messages.constant';
import { ButtonClickSoundDirective } from '@app/directives/button-click-sound.directive';
import { GameManagementService } from '@app/services/game-management.service';
import { DisplayGameDto } from '@common/dto/game.dto';

@Component({
    selector: 'app-game-card-admin',
    imports: [GameCardComponent, MatIconModule, ErrorMessageComponent, ButtonClickSoundDirective],
    templateUrl: './game-card-admin.component.html',
    styleUrl: './game-card-admin.component.scss',
})
export class GameCardAdminComponent {
    @Input() gameBlueprint: DisplayGameDto;
    @Output() deleteGame = new EventEmitter<string>();
    @Output() editGame = new EventEmitter<string>();

    isAdmin: boolean = true;
    isGameDeleted: boolean = false;
    isVisibilityConflict: boolean = false;

    errorMessages = GAME_CARD_ERROR_MESSAGES.admin;

    constructor(private gameManagementService: GameManagementService) {}

    onDeleteGame(): void {
        this.deleteGame.emit(this.gameBlueprint.id);
    }

    onToggleGameVisibility(): void {
        if (this.gameBlueprint.visibility === undefined || this.isGameDeleted) {
            return;
        }

        this.gameManagementService.toggleVisibility(this.gameBlueprint.id, !this.gameBlueprint.visibility).subscribe({
            next: () => this.updateVisibility(),
            error: (error: HttpErrorResponse) => this.handleVisibilityError(error),
        });
    }

    onEditGame(): void {
        this.checkIfGameExists();
    }

    private updateVisibility(): void {
        this.gameBlueprint = { ...this.gameBlueprint, visibility: !this.gameBlueprint.visibility };
        this.isVisibilityConflict = false;
    }

    private handleVisibilityError(error: HttpErrorResponse): void {
        console.log(error);
        if (error.status === HttpStatusCode.NotFound) {
            this.isGameDeleted = true;
        } else if (error.status === HttpStatusCode.Unauthorized) {
            this.isVisibilityConflict = true;
        }
    }

    private checkIfGameExists(): void {
        this.gameManagementService.checkIfGameExists(this.gameBlueprint.id).subscribe({
            next: (exists) => this.handleGameExistence(exists),
            error: () => this.markGameAsDeleted(),
        });
    }

    private handleGameExistence(exists: boolean): void {
        if (exists) {
            this.editGame.emit(this.gameBlueprint.id);
        } else {
            this.markGameAsDeleted();
        }
    }

    private markGameAsDeleted(): void {
        this.isGameDeleted = true;
    }
}
