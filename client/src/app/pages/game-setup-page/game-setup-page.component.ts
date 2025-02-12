import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GameMode, GameSize } from '@common/enums/game';

@Component({
    selector: 'app-game-setup-page',
    standalone: true, // Marquer comme autonome
    imports: [CommonModule, ReactiveFormsModule], // Importer ReactiveFormsModule
    templateUrl: './game-setup-page.component.html',
    styleUrls: ['./game-setup-page.component.scss'],
})
export class GameSetupPageComponent {
    setupForm: FormGroup;

    gameModes = [
        { label: 'Classique', value: GameMode.CLASSIC },
        { label: 'Capture The Flag', value: GameMode.CAPTURE_THE_FLAG },
    ];

    gameSizes = [
        { label: '10x10', value: GameSize.SMALL_10x10 },
        { label: '15x15', value: GameSize.MEDIUM_15x15 },
        { label: '20x20', value: GameSize.LARGE_20x20 },
    ];

    constructor(
        private fb: FormBuilder,
        private router: Router,
    ) {
        this.setupForm = this.fb.group({
            mode: [GameMode.CLASSIC],
            size: [GameSize.SMALL_10x10],
        });
    }

    onSubmit(): void {
        const selectedMode = this.setupForm.value.mode;
        const selectedSize = this.setupForm.value.size;
        this.router.navigate(['admin/create-game'], { queryParams: { mode: selectedMode, size: selectedSize } });
    }

    trackByFn(index: number, item: any): any {
        return item.value;
    }
}
