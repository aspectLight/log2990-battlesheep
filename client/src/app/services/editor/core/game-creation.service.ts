import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { GameManagerService } from '@app/services/game/management/game-manager.service';

import { EditionBoardService } from '@app/services/editor/core/edition-board.service';
import { GameMetadataService } from '@app/services/editor/metadata/game-metadata.service';
import { EditionPageInitializerService } from '@app/services/editor/state/edition-page-initializer.service';
import { GameValidationService } from '@app/services/editor/validation/game-validation.service';
import { EditionCanvasRendererService } from '@app/services/rendering/canvas/edition-canvas-renderer.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { CreateGameDto, UpdateGameDto } from '@common/dto/game.dto';
import { Observable, catchError, from, map, switchMap, take, throwError } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameCreationService {
    private readonly boardValidationService = inject(GameValidationService);
    private readonly boardStateService = inject(BoardStateService);
    private readonly editionBoardService = inject(EditionBoardService);
    private readonly gameMetadataService = inject(GameMetadataService);
    private readonly gameManagerService = inject(GameManagerService);
    private readonly editionRenderer = inject(EditionCanvasRendererService);
    private readonly editionPageInitializerService = inject(EditionPageInitializerService);
    private readonly router = inject(Router);

    saveGame(): Observable<void> {
        const isBoardValid = this.editionBoardService.isValid();

        return this.gameMetadataService.isValid().pipe(
            take(1),
            switchMap((isMetadataValid) => {
                if (isBoardValid && isMetadataValid) {
                    return this.captureAndCreateGame();
                }

                this.boardValidationService.validate();

                return throwError(() => new Error('Game validation failed'));
            }),
        );
    }

    navigateToAdminGames(): void {
        this.router.navigate([ROUTES.admin.games]);
    }

    private captureAndCreateGame(): Observable<void> {
        return from(this.editionRenderer.captureCanvasAsImage()).pipe(switchMap((imageData: string) => this.prepareAndSendGameData(imageData)));
    }

    private prepareAndSendGameData(imageData: string): Observable<void> {
        return this.isEditingMode() ? this.handleGameUpdate(imageData) : this.handleGameCreation(imageData);
    }

    private isEditingMode(): boolean {
        return this.editionPageInitializerService.isEditingMode();
    }

    private handleGameUpdate(imageData: string): Observable<void> {
        const gameId = this.editionPageInitializerService.getCurrentGameId();
        if (!gameId) {
            return throwError(() => new Error('No game ID available for editing'));
        }
        const gameData = this.buildGameData(imageData);
        return this.gameManagerService.updateGame(gameId, gameData).pipe(
            map(() => undefined),
            catchError(this.handleCreationError),
        );
    }

    private handleGameCreation(imageData: string): Observable<void> {
        const gameData = this.buildGameData(imageData);
        return this.gameManagerService.createGame(gameData).pipe(
            map(() => undefined),
            catchError(this.handleCreationError),
        );
    }

    private buildGameData(imageData: string): CreateGameDto & UpdateGameDto {
        const boardState = this.boardStateService.getStateSnapshot();
        const boardConfig = this.boardStateService.getConfigSnapshot();
        const metadata = this.gameMetadataService.getCurrentMetadata();

        return {
            mode: boardConfig.gameMode,
            size: boardConfig.gameSize,
            name: metadata.name,
            description: metadata.description,
            tiles: boardState.tiles,
            items: boardState.items,
            image: imageData,
        };
    }

    private readonly handleCreationError = (error: HttpErrorResponse): Observable<never> => {
        if (error.status === HttpStatusCode.Conflict) {
            this.boardValidationService.setValidation({
                isValid: false,
                errors: ['A game with this name already exists'],
            });
        }
        return throwError(() => error);
    };
}
