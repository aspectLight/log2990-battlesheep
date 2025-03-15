import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { STATE_DEFAULTS, STATE_PARAMS } from '@app/constants/game-state.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { GameEditionPageMode } from '@app/enums/game.enum';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';

@Component({
    selector: 'app-game-edition-setup-page',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './game-edition-setup-page.component.html',
    styleUrls: ['./game-edition-setup-page.component.scss'],
})
export class GameEditionSetupPageComponent {
    readonly gameModes = Object.values(GameMode);
    readonly gameSizes = Object.values(GameSize);

    readonly gameMode = new FormControl(STATE_DEFAULTS.form.gameMode, { nonNullable: true });
    readonly gameSize = new FormControl(STATE_DEFAULTS.form.gameSize, { nonNullable: true });

    private readonly router = inject(Router);

    onSubmit(): void {
        this.router.navigate([ROUTES.admin.createGame], {
            queryParams: {
                [STATE_PARAMS.game.mode]: this.gameMode.value,
                [STATE_PARAMS.game.size]: this.gameSize.value,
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
