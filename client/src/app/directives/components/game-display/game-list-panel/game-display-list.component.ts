import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { GameCardAdminComponent } from '@app/directives/components/game-display/game-card-admin/game-card-admin.component';
import { GameCardUserComponent } from '@app/directives/components/game-display/game-card-user/game-card-user.component';
import { GameDisplayService } from '@app/services/game/management/game-display.service';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { UserRoleService } from '@app/services/user/user-role.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { GameError } from '@app/shared/enums/game-state.enum';
import { GameEditionPageMode } from '@app/shared/enums/page-mode.enum';
import { GameDisplay, GameVisibilityAction } from '@app/shared/interfaces/game-edition/game.communication';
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
    private readonly gameSessionService = inject(GameSessionService);
    private readonly userRoleService = inject(UserRoleService);

    private readonly gameErrors = signal<Map<string, GameError>>(new Map());

    ngOnInit(): void {
        this.loadGames();
    }

    onCreateSession(gameId: string): void {
        this.gameDisplayService.getGameVisibility(gameId).subscribe({
            next: () => {
                this.gameSessionService.setGameId(gameId);
                this.userRoleService.setCreator();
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
