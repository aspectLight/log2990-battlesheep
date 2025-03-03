import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { BoardValidationService } from '@app/services/game-edition/board-validation.service';
@Component({
    selector: 'app-game-edition-validation',
    imports: [CommonModule],
    templateUrl: './game-edition-validation.component.html',
    styleUrl: './game-edition-validation.component.scss',
})
export class GameEditionValidationComponent {
    protected readonly validationService = inject(BoardValidationService);
}
