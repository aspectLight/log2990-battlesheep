import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BOARD_SIZES, SPAWN_POINTS_REQUIREMENTS_BY_SIZE } from '@app/constants/game-board-editor.constants';
import { STATE_DEFAULTS, STATE_PARAMS } from '@app/constants/game-state.constants';
import { GAME_MODE_META, GAME_SIZE_META } from '@app/constants/game-ui.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { GameEditionPageMode } from '@app/enums/game.enum';
import { GameSizeConverter } from '@app/utils/game-size.converter';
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

    readonly disabledModes = [GameMode.CaptureTheFlag];

    readonly gameMode = new FormControl<GameMode>(GameMode.Classic, { nonNullable: true });
    readonly gameSize = new FormControl<GameSize>(STATE_DEFAULTS.form.gameSize, { nonNullable: true });

    private readonly router = inject(Router);

    selectGameMode(mode: GameMode): void {
        if (!this.isModeDisabled(mode)) {
            this.gameMode.setValue(mode);
        }
    }

    selectGameSize(size: GameSize): void {
        this.gameSize.setValue(size);
    }

    getModeIcon(mode: GameMode): string {
        const modeKey = mode.toLowerCase() as keyof typeof GAME_MODE_META;
        return GAME_MODE_META[modeKey]?.icon;
    }

    getModeDescription(mode: GameMode): string {
        const modeKey = mode.toLowerCase() as keyof typeof GAME_MODE_META;
        return GAME_MODE_META[modeKey]?.description;
    }

    getSizeIcon(size: GameSize): string {
        const sizeKey = size.toLowerCase() as keyof typeof GAME_SIZE_META;
        return GAME_SIZE_META[sizeKey]?.icon;
    }

    getSizeDescription(size: GameSize): string {
        const gridSize = GameSizeConverter.toNumber(size);
        return `Plateau de ${gridSize}x${gridSize}`;
    }

    getMaxPlayersForSize(size: GameSize): number {
        return SPAWN_POINTS_REQUIREMENTS_BY_SIZE[size][0].stock;
    }

    getRequiredItemsForSize(size: GameSize): number {
        return BOARD_SIZES[size].requiredItems;
    }

    isModeDisabled(mode: GameMode): boolean {
        return this.disabledModes.includes(mode);
    }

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
