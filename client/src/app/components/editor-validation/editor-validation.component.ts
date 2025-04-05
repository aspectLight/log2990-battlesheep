import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { VALIDATION_TIMING } from '@app/constants/network-socket.constants';
import { GameValidationService } from '@app/services/game-validation/game-validation.service';
import { debounceTime, Subject } from 'rxjs';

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

        this.validationUpdates.pipe(debounceTime(VALIDATION_TIMING.debounceTimeMs), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            this.validationService.validate();
        });
    }

    protected onValidationUpdate(): void {
        this.validationUpdates.next();
    }
}
