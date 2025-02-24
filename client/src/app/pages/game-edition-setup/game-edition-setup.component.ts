import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { GameMode } from '@app/shared/enums/game-mode.enum';
import { GameSize } from '@app/shared/enums/game-size.enum';

@Component({
    selector: 'app-game-edition-setup',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './game-edition-setup.component.html',
    styleUrl: './game-edition-setup.component.scss',
})
export class GameEditionSetupComponent {
    readonly gameModes = Object.values(GameMode);
    readonly gameSizes = Object.values(GameSize);

    readonly gameMode = new FormControl(GameMode.Classic, { nonNullable: true });
    readonly gameSize = new FormControl(GameSize.Medium, { nonNullable: true });

    constructor(private readonly router: Router) {}

    onSubmit(): void {
        void this.router.navigate([ROUTES.admin.createGame], {
            queryParams: {
                gameMode: this.gameMode.value,
                gameSize: this.gameSize.value,
            },
        });
    }
}
