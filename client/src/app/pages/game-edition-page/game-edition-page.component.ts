import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DraggableItemListComponent } from '@app/components/draggable-item-list/draggable-item-list.component';
import { EditionCanvasComponent } from '@app/components/edition-canvas/edition-canvas.component';
import { GameEditionValidationComponent } from '@app/components/game-edition-validation/game-edition-validation.component';
import { GameMetadataFormComponent } from '@app/components/game-metadata-form/game-metadata-form.component';
import { TilePickerComponent } from '@app/components/tile-picker/tile-picker.component';
import { GameCreationService } from '@app/services/editor/core/game-creation.service';
import { GameMetadataService } from '@app/services/editor/metadata/game-metadata.service';
import { EditionPageInitializerService } from '@app/services/editor/state/edition-page-initializer.service';
import { GameManagerService } from '@app/services/game/management/game-manager.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { GameEditionPageMode } from '@app/shared/enums/page-mode.enum';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { catchError, EMPTY, Observable, of, tap } from 'rxjs';

@Component({
    selector: 'app-game-edition-page',
    imports: [
        CommonModule,
        GameMetadataFormComponent,
        EditionCanvasComponent,
        TilePickerComponent,
        DraggableItemListComponent,
        GameEditionValidationComponent,
    ],
    templateUrl: './game-edition-page.component.html',
    styleUrl: './game-edition-page.component.scss',
})
export class GameEditionPageComponent implements OnInit, OnDestroy {
    private readonly gameCreationService = inject(GameCreationService);
    private readonly editionPageInitializerService = inject(EditionPageInitializerService);
    private readonly gameManagerService = inject(GameManagerService);
    private readonly gameMetadataService = inject(GameMetadataService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);

    private pageMode: GameEditionPageMode | null = null;

    ngOnInit(): void {
        this.pageMode = history.state.pageMode as GameEditionPageMode;

        if (!this.pageMode) {
            this.navigateToHome();
            return;
        }

        this.initializeGame(this.pageMode).catch(() => this.navigateToHome());
    }

    ngOnDestroy(): void {
        this.gameMetadataService.reset();
    }

    async onResetGame(): Promise<void> {
        if (!this.pageMode) {
            this.pageMode = history.state.pageMode as GameEditionPageMode;
        }

        if (this.pageMode) {
            await this.initializeGame(this.pageMode);
        }
    }

    saveGame(): void {
        this.gameCreationService
            .saveGame()
            .pipe(
                tap(() => this.gameCreationService.navigateToAdminGames()),
                catchError(() => {
                    return EMPTY;
                }),
            )
            .subscribe();
    }

    private async initializeGame(pageMode: GameEditionPageMode): Promise<void> {
        this.editionPageInitializerService.setEditionMode(pageMode);

        if (pageMode === GameEditionPageMode.Creating) {
            await this.initializeNewGame();
        } else {
            this.initializeExistingGame();
        }
    }

    private async initializeNewGame(): Promise<void> {
        const gameMode = this.route.snapshot.queryParams['gameMode'] as GameMode;
        const gameSize = this.route.snapshot.queryParams['gameSize'] as GameSize;

        if (!this.validateNewGameParams(gameMode, gameSize)) {
            this.navigateToHome();
            return;
        }

        await this.editionPageInitializerService.initializeNewGame(gameMode, gameSize);
    }

    private validateNewGameParams(gameMode: GameMode, gameSize: GameSize): boolean {
        return !!gameMode && !!gameSize;
    }

    private initializeExistingGame(): void {
        const gameId = this.route.snapshot.queryParams['id'];

        if (!gameId) {
            this.navigateToHome();
            return;
        }

        this.editionPageInitializerService.setGameId(gameId);
        this.verifyAndLoadGame(gameId).subscribe();
    }

    private verifyAndLoadGame(gameId: string): Observable<void> {
        return this.gameManagerService.verifyGameExists(gameId).pipe(
            tap(() => this.editionPageInitializerService.reloadExistingGame()),
            catchError(() => {
                this.navigateToHome();
                return of(undefined);
            }),
        );
    }

    private navigateToHome(): void {
        this.router.navigate([ROUTES.home]);
    }
}
