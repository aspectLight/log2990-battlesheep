import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { GameCardAdminComponent } from '@app/directives/components/game-card-admin/game-card-admin.component';
import { GameCardUserComponent } from '@app/directives/components/game-card-user/game-card-user.component';
import { GameError } from '@app/enums/game-state.enum';
import { GameEditionPageMode } from '@app/enums/page-mode.enum';
import { GameDisplay, GameVisibilityAction } from '@app/interfaces/game.communication';
import { GameDisplayService } from '@app/services/game-display.service';
import { GameSelectionService } from '@app/services/game-selection.service';
import { UserRoleService } from '@app/services/user-role.service';
import { Visibility } from '@common/enums/visibility.enum';

@Component({
    selector: 'app-game-display-list',
    imports: [CommonModule, GameCardAdminComponent, GameCardUserComponent],
    templateUrl: './game-display-list.component.html',
    styleUrl: './game-display-list.component.scss',
})
export class GameDisplayListComponent implements OnInit {
    readonly isAdmin = input<boolean>(false);

    readonly gamesList = computed(() => this.gameDisplayService.displays());

    readonly hasGames = computed(() => this.gamesList().length > 0);

    private readonly gameDisplayService = inject(GameDisplayService);
    private readonly router = inject(Router);
    private readonly userRoleService = inject(UserRoleService);
    private readonly gameSelectionService = inject(GameSelectionService);

    private readonly gameErrors = signal<Map<string, GameError>>(new Map());

    ngOnInit(): void {
        this.loadGames();
    }

    onCreateSession(gameId: string): void {
        this.gameDisplayService.getGameVisibility(gameId).subscribe({
            next: () => {
                this.userRoleService.setCreator();
                this.gameSelectionService.selectGame(gameId);
                this.router.navigate([ROUTES.characterCreation]);
            },
            error: (error: GameError) => this.setGameError(gameId, error),
        });
    }

    onDeleteGame(gameId: string): void {
        this.gameDisplayService.deleteGame(gameId).subscribe({
            error: (error: GameError) => this.setGameError(gameId, error),
        });
    }

    onEditGame(gameId: string): void {
        this.gameDisplayService.checkIfGameExists(gameId).subscribe({
            next: () => {
                this.router.navigate([ROUTES.admin.editGame], {
                    queryParams: { id: gameId },
                    state: {
                        pageMode: GameEditionPageMode.Editing,
                    },
                });
            },
            error: (error: GameError) => this.setGameError(gameId, error),
        });
    }

    onToggleVisibility({ gameId, currentVisibility }: GameVisibilityAction): void {
        this.gameDisplayService.toggleVisibility(gameId, currentVisibility).subscribe({
            error: (error: GameError) => this.setGameError(gameId, error),
        });
    }

    getGameError(game: GameDisplay): GameError | undefined {
        return this.gameErrors().get(game.id);
    }

    private loadGames(): void {
        this.gameDisplayService.getGameDisplays(this.isAdmin() ? Visibility.Admin : Visibility.User);
    }

    private setGameError(gameId: string, error: GameError): void {
        this.gameErrors.update((errors) => {
            const newErrors = new Map(errors);
            newErrors.set(gameId, error);
            return newErrors;
        });
    }
}
