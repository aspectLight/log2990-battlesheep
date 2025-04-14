import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { GAME_CREATION_ERRORS } from '@app/constants/game-validation-messages.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { EditionBoardService } from '@app/services/edition-board/edition-board.service';
import { EditionCanvasRendererService } from '@app/services/edition-canvas-renderer/edition-canvas-renderer.service';
import { EditionPageInitializerService } from '@app/services/edition-page-initializer/edition-page-initializer.service';
import { GameManagerService } from '@app/services/game-manager/game-manager.service';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { GameValidationService } from '@app/services/game-validation/game-validation.service';
import { CreateGameDto, UpdateGameDto } from '@common/dtos/game.dto';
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
            catchError((error) => this.handleCreationError(error)),
        );
    }

    private handleGameCreation(imageData: string): Observable<void> {
        const gameData = this.buildGameData(imageData);
        return this.gameManagerService.createGame(gameData).pipe(
            map(() => undefined),
            catchError((error) => this.handleCreationError(error)),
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

    private handleCreationError(error: HttpErrorResponse): Observable<never> {
        if (error.status === HttpStatusCode.Conflict) {
            this.boardValidationService.setValidation({
                isValid: false,
                errors: [GAME_CREATION_ERRORS.nameAlreadyExists],
            });
        }
        return throwError(() => error);
    }
}
