import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';

import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { GameEditionPageMode } from '@app/shared/enums/page-mode.enum';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
@Component({
    selector: 'app-game-edition-setup-page',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './game-edition-setup-page.component.html',
    styleUrl: './game-edition-setup-page.component.scss',
})
export class GameEditionSetupPageComponent {
    readonly gameModes = Object.values(GameMode);
    readonly gameSizes = Object.values(GameSize);

    readonly gameMode = new FormControl(GameMode.Classic, { nonNullable: true });
    readonly gameSize = new FormControl(GameSize.Medium, { nonNullable: true });

    private readonly router = inject(Router);

    onSubmit(): void {
        this.router.navigate([ROUTES.admin.createGame], {
            queryParams: {
                gameMode: this.gameMode.value,
                gameSize: this.gameSize.value,
            },
            state: {
                pageMode: GameEditionPageMode.Creating,
            },
        });
    }

    returnToGames(): void {
        this.router.navigate([ROUTES.admin.games]);
    }
}
