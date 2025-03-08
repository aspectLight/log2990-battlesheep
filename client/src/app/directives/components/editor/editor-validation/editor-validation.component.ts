import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GameValidationService } from '@app/services/editor/validation/game-validation.service';
import { debounceTime, Subject } from 'rxjs';

const DEBOUNCE_TIME_MS = 100;

@Component({
    selector: 'app-editor-validation',
    imports: [CommonModule],
    templateUrl: './editor-validation.component.html',
    styleUrl: './editor-validation.component.scss',
})
export class EditorValidationComponent implements OnInit {
    protected readonly validationService = inject(GameValidationService);
    protected readonly destroyRef = inject(DestroyRef);

    private readonly validationUpdates = new Subject<void>();

    ngOnInit(): void {
        this.validationService.validate();

        this.validationUpdates.pipe(debounceTime(DEBOUNCE_TIME_MS), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            this.validationService.validate();
        });
    }

    protected onValidationUpdate(): void {
        this.validationUpdates.next();
    }
}
