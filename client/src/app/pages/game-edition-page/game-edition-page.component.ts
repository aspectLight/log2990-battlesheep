import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CanvasComponent } from '@app/components/canvas/canvas.component';
import { DraggableItemListComponent } from '@app/components/draggable-item-list/draggable-item-list.component';
import { GameEditionValidationComponent } from '@app/components/game-edition-validation/game-edition-validation.component';
import { GameMetadataFormComponent } from '@app/components/game-metadata-form/game-metadata-form.component';
import { TilePickerComponent } from '@app/components/tile-picker/tile-picker.component';
import { BoardValidationService } from '@app/services/board-validation.service';
import { EditionPageInitializerService } from '@app/services/edition-page-initializer.service';
import { GameMode } from '@app/shared/enums/game-mode.enum';
import { GameSize } from '@app/shared/enums/game-size.enum';
import { GameEditionPageMode } from '@app/shared/enums/page-mode.enum';

@Component({
    selector: 'app-game-edition-page',
    standalone: true,
    imports: [
        CommonModule,
        GameMetadataFormComponent,
        CanvasComponent,
        TilePickerComponent,
        DraggableItemListComponent,
        GameEditionValidationComponent,
    ],
    templateUrl: './game-edition-page.component.html',
    styleUrl: './game-edition-page.component.scss',
})
export class GameEditionPageComponent implements OnInit {
    constructor(
        private readonly editionPageInitializerService: EditionPageInitializerService,
        private readonly boardValidationService: BoardValidationService,
        private readonly route: ActivatedRoute,
        private readonly router: Router,
    ) {}

    ngOnInit(): void {
        const navigation = this.router.getCurrentNavigation();
        const pageMode = navigation?.extras?.state?.['pageMode'] as GameEditionPageMode;

        this.editionPageInitializerService.loadTestGame(); // !Remove this

        if (!pageMode) {
            this.router.navigate(['/']);
            return;
        }

        this.initializeGame(pageMode);
    }

    validateBoard(): void {
        this.boardValidationService.validateBoard();
    }

    onResetGame(): void {
        const navigation = this.router.getCurrentNavigation();
        const pageMode = navigation?.extras?.state?.['pageMode'] as GameEditionPageMode;
        this.initializeGame(pageMode);
        this.editionPageInitializerService.loadTestGame();
    }

    redirectToNewPage(): void {
        this.router.navigate(['/game-edition-page']);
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
