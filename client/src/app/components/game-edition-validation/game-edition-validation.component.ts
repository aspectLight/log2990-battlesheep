import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { GameValidationService } from '@app/services/editor/validation/game-validation.service';

@Component({
    selector: 'app-game-edition-validation',
    imports: [CommonModule],
    templateUrl: './game-edition-validation.component.html',
    styleUrl: './game-edition-validation.component.scss',
})
export class GameEditionValidationComponent implements OnInit {
    protected readonly validationService = inject(GameValidationService);
    private lastValidationTimestamp = 0;
    private readonly debounceTime = 100;

    ngOnInit(): void {
        this.validationService.validate();
    }

    protected onValidationUpdate(): void {
        const now = Date.now();

        if (now - this.lastValidationTimestamp < this.debounceTime) {
            return;
        }

        this.lastValidationTimestamp = now;
    }
}
