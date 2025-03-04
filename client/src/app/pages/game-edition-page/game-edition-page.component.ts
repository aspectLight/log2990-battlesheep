import { CommonModule } from '@angular/common';
import { HttpStatusCode } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DraggableItemListComponent } from '@app/components/draggable-item-list/draggable-item-list.component';
import { EditionCanvasComponent } from '@app/components/edition-canvas/edition-canvas.component';
import { GameEditionValidationComponent } from '@app/components/game-edition-validation/game-edition-validation.component';
import { GameMetadataFormComponent } from '@app/components/game-metadata-form/game-metadata-form.component';
import { TilePickerComponent } from '@app/components/tile-picker/tile-picker.component';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { GameManagerService } from '@app/services/communication/game-manager.service';
import { EditionPageInitializerService } from '@app/services/game-edition/edition-page-initializer.service';
import { GameMetadataService } from '@app/services/game-edition/game-metadata.service';
import { GameValidationService } from '@app/services/game-edition/game-validation.service';
import { CanvasRendererService } from '@app/services/rendering/canvas-renderer.service';
import { GameEditionPageMode } from '@app/shared/enums/page-mode.enum';
import { CreateGameDto } from '@common/dto/game.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';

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
export class GameEditionPageComponent implements OnInit {
    private readonly editionPageInitializerService = inject(EditionPageInitializerService);
    private readonly boardValidationService = inject(GameValidationService);
    private readonly boardStateService = inject(BoardStateService);
    private readonly gameMetadataService = inject(GameMetadataService);
    private readonly gameManagerService = inject(GameManagerService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly canvasRendererService = inject(CanvasRendererService);

    ngOnInit(): void {
        const navigation = this.router.getCurrentNavigation();
        const pageMode = navigation?.extras?.state?.['pageMode'] as GameEditionPageMode;

        // !Remove this
        this.editionPageInitializerService.setGameId('67c5c7f781b0d0e088f7d264');
        this.editionPageInitializerService.reloadExistingGame();

        if (!pageMode) {
            this.router.navigate(['/']);
            return;
        }

        this.initializeGame(pageMode);
    }

    onResetGame(): void {
        const navigation = this.router.getCurrentNavigation();
        const pageMode = navigation?.extras?.state?.['pageMode'] as GameEditionPageMode;
        this.initializeGame(pageMode);

        // !Remove this
        this.editionPageInitializerService.setGameId('67c5c7f781b0d0e088f7d264');
        this.editionPageInitializerService.reloadExistingGame();
    }

    saveGame(): void {
        this.boardValidationService.validate();
        const validation = this.boardValidationService.currentValidation();

        if (!validation?.isValid) {
            return;
        }

        const boardState = this.boardStateService.getStateSnapshot();
        const boardConfig = this.boardStateService.getConfigSnapshot();
        const metadata = this.gameMetadataService.getCurrentMetadata();
        this.canvasRendererService.captureCanvasAsImage().then((imageData: string) => {
            const gameData: CreateGameDto = {
                mode: boardConfig.gameMode,
                size: boardConfig.gameSize,
                name: metadata.name,
                description: metadata.description,
                tiles: boardState.tiles,
                items: boardState.items,
                image: imageData,
            };
            this.gameManagerService.createGame(gameData).subscribe({
                next: () => {
                    this.router.navigate(['/game-edition-page']);
                },
                error: (error) => {
                    if (error.status === HttpStatusCode.Conflict) {
                        this.boardValidationService.currentValidation.set({
                            isValid: false,
                            errors: ['A game with this name already exists'],
                        });
                    }
                },
            });
        });
    }

    private initializeGame(pageMode: GameEditionPageMode): void {
        if (pageMode === GameEditionPageMode.Creating) {
            const gameMode = this.route.snapshot.queryParams['gameMode'] as GameMode;
            const gameSize = this.route.snapshot.queryParams['gameSize'] as GameSize;

            if (!gameMode || !gameSize) {
                this.router.navigate(['/']);
                return;
            }

            this.editionPageInitializerService.initializeNewGame(gameMode, gameSize);
        } else {
            const gameId = this.route.snapshot.queryParams['id'];

            if (!gameId) {
                this.router.navigate(['/']);
                return;
            }

            this.editionPageInitializerService.setGameId(gameId);
            this.editionPageInitializerService.reloadExistingGame();
        }
    }
}
