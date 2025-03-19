import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { STATE_PARAMS } from '@app/constants/game-state.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { DraggableItemListComponent } from '@app/directives/components/draggable-item-list/draggable-item-list.component';
import { EditionCanvasComponent } from '@app/directives/components/edition-canvas/edition-canvas.component';
import { EditorMetadataFormComponent } from '@app/directives/components/editor-metadata-form/editor-metadata-form.component';
import { EditorTilePickerComponent } from '@app/directives/components/editor-tile-picker/editor-tile-picker.component';
import { EditorValidationComponent } from '@app/directives/components/editor-validation/editor-validation.component';
import { GameEditionPageMode } from '@app/enums/game.enum';
import { EditionPageInitializerService } from '@app/services/edition-page-initializer/edition-page-initializer.service';
import { GameCreationService } from '@app/services/game-creation/game-creation.service';
import { GameManagerService } from '@app/services/game-manager/game-manager.service';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { catchError, EMPTY, Observable, of, tap } from 'rxjs';

@Component({
    selector: 'app-game-edition-page',
    imports: [
        CommonModule,
        EditorMetadataFormComponent,
        EditionCanvasComponent,
        EditorTilePickerComponent,
        DraggableItemListComponent,
        EditorValidationComponent,
    ],
    templateUrl: './game-edition-page.component.html',
    styleUrls: ['./game-edition-page.component.scss'],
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
                catchError(() => EMPTY),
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
        const { gameMode, gameSize } = this.extractGameParams();

        if (!this.areGameParamsValid(gameMode, gameSize)) {
            this.navigateToHome();
            return;
        }

        await this.editionPageInitializerService.initializeNewGame(gameMode, gameSize);
    }

    private extractGameParams(): { gameMode: GameMode; gameSize: GameSize } {
        const params = this.route.snapshot.queryParams;
        return {
            gameMode: params[STATE_PARAMS.game.mode] as GameMode,
            gameSize: params[STATE_PARAMS.game.size] as GameSize,
        };
    }

    private areGameParamsValid(gameMode: GameMode, gameSize: GameSize): boolean {
        return Boolean(gameMode) && Boolean(gameSize);
    }

    private initializeExistingGame(): void {
        const gameId = this.route.snapshot.queryParams[STATE_PARAMS.game.id];

        if (!gameId) {
            this.navigateToHome();
            return;
        }

        this.editionPageInitializerService.setGameId(gameId);
        this.loadExistingGame(gameId).subscribe();
    }

    private loadExistingGame(gameId: string): Observable<void> {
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
