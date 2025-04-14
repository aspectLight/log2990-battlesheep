/* eslint-disable max-lines */
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { GAME_CREATION_ERRORS } from '@app/constants/game-validation-messages.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardState } from '@app/interfaces/game/board.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { EditionBoardService } from '@app/services/edition-board/edition-board.service';
import { EditionCanvasRendererService } from '@app/services/edition-canvas-renderer/edition-canvas-renderer.service';
import { EditionPageInitializerService } from '@app/services/edition-page-initializer/edition-page-initializer.service';
import { GameManagerService } from '@app/services/game-manager/game-manager.service';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { GameValidationService } from '@app/services/game-validation/game-validation.service';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Observable, of, throwError } from 'rxjs';
import { GameCreationService } from './game-creation.service';

fdescribe('GameCreationService', () => {
    let service: GameCreationService;
    let boardValidationServiceSpy: jasmine.SpyObj<GameValidationService>;
    let boardStateServiceSpy: jasmine.SpyObj<BoardStateService>;
    let editionBoardServiceSpy: jasmine.SpyObj<EditionBoardService>;
    let gameMetadataServiceSpy: jasmine.SpyObj<GameMetadataService>;
    let gameManagerServiceSpy: jasmine.SpyObj<GameManagerService>;
    let editionRendererSpy: jasmine.SpyObj<EditionCanvasRendererService>;
    let editionPageInitializerServiceSpy: jasmine.SpyObj<EditionPageInitializerService>;
    let routerSpy: jasmine.SpyObj<Router>;

    const mockImageData = 'data:image/png;base64,mockImageData';
    const mockGameId = 'game-123';
    const mockBoardState: BoardState = {
        tiles: [[{ type: TileType.Wall, position: { row: 0, col: 0 } }]] as CanvasTile[][],
        items: [{ type: ItemType.Potion, position: { row: 1, col: 1 } }] as CanvasItem[],
        dirtyRegions: new Set<Position>(),
    };
    const mockBoardConfig = {
        gameMode: GameMode.Classic,
        gameSize: GameSize.Medium,
    };
    const mockMetadata = {
        name: 'Test Game',
        description: 'Test Description',
    };

    beforeEach(() => {
        boardValidationServiceSpy = jasmine.createSpyObj('GameValidationService', ['validate', 'setValidation'], {
            currentValidation: jasmine.createSpy('currentValidation'),
        });

        boardStateServiceSpy = jasmine.createSpyObj('BoardStateService', ['getStateSnapshot', 'getConfigSnapshot']);

        editionBoardServiceSpy = jasmine.createSpyObj('EditionBoardService', ['isValid']);

        gameMetadataServiceSpy = jasmine.createSpyObj('GameMetadataService', ['isValid', 'getCurrentMetadata']);

        gameManagerServiceSpy = jasmine.createSpyObj('GameManagerService', ['createGame', 'updateGame']);

        editionRendererSpy = jasmine.createSpyObj('EditionCanvasRendererService', ['captureCanvasAsImage']);

        editionPageInitializerServiceSpy = jasmine.createSpyObj('EditionPageInitializerService', ['isEditingMode', 'getCurrentGameId']);

        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        TestBed.configureTestingModule({
            providers: [
                GameCreationService,
                { provide: GameValidationService, useValue: boardValidationServiceSpy },
                { provide: BoardStateService, useValue: boardStateServiceSpy },
                { provide: EditionBoardService, useValue: editionBoardServiceSpy },
                { provide: GameMetadataService, useValue: gameMetadataServiceSpy },
                { provide: GameManagerService, useValue: gameManagerServiceSpy },
                { provide: EditionCanvasRendererService, useValue: editionRendererSpy },
                { provide: EditionPageInitializerService, useValue: editionPageInitializerServiceSpy },
                { provide: Router, useValue: routerSpy },
            ],
        });

        service = TestBed.inject(GameCreationService);

        // Setup default mock returns
        boardStateServiceSpy.getStateSnapshot.and.returnValue(mockBoardState);
        boardStateServiceSpy.getConfigSnapshot.and.returnValue(mockBoardConfig);
        gameMetadataServiceSpy.getCurrentMetadata.and.returnValue(mockMetadata);
        editionRendererSpy.captureCanvasAsImage.and.resolveTo(mockImageData);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('saveGame', () => {
        it('should save the game when board and metadata are valid', (done) => {
            // Arrange
            editionBoardServiceSpy.isValid.and.returnValue(true);
            gameMetadataServiceSpy.isValid.and.returnValue(of(true));
            editionPageInitializerServiceSpy.isEditingMode.and.returnValue(false);
            gameManagerServiceSpy.createGame.and.returnValue(of(void 0));

            // Act
            service.saveGame().subscribe({
                next: () => {
                    // Assert
                    expect(editionBoardServiceSpy.isValid).toHaveBeenCalled();
                    expect(gameMetadataServiceSpy.isValid).toHaveBeenCalled();
                    expect(editionRendererSpy.captureCanvasAsImage).toHaveBeenCalled();
                    expect(gameManagerServiceSpy.createGame).toHaveBeenCalled();
                    done();
                },
                error: (error: Error) => {
                    fail(`Expected to succeed, but got error: ${error}`);
                },
            });
        });

        it('should validate the board when board or metadata is invalid', (done) => {
            // Arrange
            editionBoardServiceSpy.isValid.and.returnValue(false);
            gameMetadataServiceSpy.isValid.and.returnValue(of(true));

            // Act
            service.saveGame().subscribe({
                next: () => {
                    fail('Expected to fail, but succeeded');
                },
                error: (error: Error) => {
                    // Assert
                    expect(boardValidationServiceSpy.validate).toHaveBeenCalled();
                    expect(error.message).toBe('Game validation failed');
                    done();
                },
            });
        });

        it('should validate the board when metadata is invalid', (done) => {
            // Arrange
            editionBoardServiceSpy.isValid.and.returnValue(true);
            gameMetadataServiceSpy.isValid.and.returnValue(of(false));

            // Act
            service.saveGame().subscribe({
                next: () => {
                    fail('Expected to fail, but succeeded');
                },
                error: (error: Error) => {
                    // Assert
                    expect(boardValidationServiceSpy.validate).toHaveBeenCalled();
                    expect(error.message).toBe('Game validation failed');
                    done();
                },
            });
        });
    });

    describe('navigateToAdminGames', () => {
        it('should navigate to admin games page', () => {
            // Act
            service.navigateToAdminGames();

            // Assert
            expect(routerSpy.navigate).toHaveBeenCalledWith([ROUTES.admin.games]);
        });
    });

    describe('captureAndCreateGame', () => {
        it('should capture canvas and prepare game data', (done) => {
            // Arrange
            editionPageInitializerServiceSpy.isEditingMode.and.returnValue(false);
            gameManagerServiceSpy.createGame.and.returnValue(of(void 0));

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).captureAndCreateGame().subscribe({
                next: () => {
                    // Assert
                    expect(editionRendererSpy.captureCanvasAsImage).toHaveBeenCalled();
                    expect(gameManagerServiceSpy.createGame).toHaveBeenCalled();
                    done();
                },
                error: (error: Error) => {
                    fail(`Expected to succeed, but got error: ${error}`);
                },
            });
        });
    });

    describe('prepareAndSendGameData', () => {
        it('should create a new game when not in editing mode', (done) => {
            // Arrange
            editionPageInitializerServiceSpy.isEditingMode.and.returnValue(false);
            gameManagerServiceSpy.createGame.and.returnValue(of(void 0));

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).prepareAndSendGameData(mockImageData).subscribe({
                next: () => {
                    // Assert
                    expect(editionPageInitializerServiceSpy.isEditingMode).toHaveBeenCalled();
                    expect(gameManagerServiceSpy.createGame).toHaveBeenCalledWith({
                        mode: mockBoardConfig.gameMode,
                        size: mockBoardConfig.gameSize,
                        name: mockMetadata.name,
                        description: mockMetadata.description,
                        tiles: mockBoardState.tiles,
                        items: mockBoardState.items,
                        image: mockImageData,
                    });
                    done();
                },
                error: (error: Error) => {
                    fail(`Expected to succeed, but got error: ${error}`);
                },
            });
        });

        it('should update an existing game when in editing mode', (done) => {
            // Arrange
            editionPageInitializerServiceSpy.isEditingMode.and.returnValue(true);
            editionPageInitializerServiceSpy.getCurrentGameId.and.returnValue(mockGameId);
            gameManagerServiceSpy.updateGame.and.returnValue(of(void 0));

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).prepareAndSendGameData(mockImageData).subscribe({
                next: () => {
                    // Assert
                    expect(editionPageInitializerServiceSpy.isEditingMode).toHaveBeenCalled();
                    expect(editionPageInitializerServiceSpy.getCurrentGameId).toHaveBeenCalled();
                    expect(gameManagerServiceSpy.updateGame).toHaveBeenCalledWith(mockGameId, {
                        mode: mockBoardConfig.gameMode,
                        size: mockBoardConfig.gameSize,
                        name: mockMetadata.name,
                        description: mockMetadata.description,
                        tiles: mockBoardState.tiles,
                        items: mockBoardState.items,
                        image: mockImageData,
                    });
                    done();
                },
                error: (error: Error) => {
                    fail(`Expected to succeed, but got error: ${error}`);
                },
            });
        });

        it('should throw an error when in editing mode but no game ID is available', (done) => {
            // Arrange
            editionPageInitializerServiceSpy.isEditingMode.and.returnValue(true);
            editionPageInitializerServiceSpy.getCurrentGameId.and.returnValue(null);

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).prepareAndSendGameData(mockImageData).subscribe({
                next: () => {
                    fail('Expected to fail, but succeeded');
                },
                error: (error: Error) => {
                    // Assert
                    expect(error.message).toBe('No game ID available for editing');
                    done();
                },
            });
        });

        it('should handle HTTP conflict error when creating a game', (done) => {
            // Arrange
            editionPageInitializerServiceSpy.isEditingMode.and.returnValue(false);
            const conflictError = new HttpErrorResponse({
                status: HttpStatusCode.Conflict,
                statusText: 'Conflict',
            });
            gameManagerServiceSpy.createGame.and.returnValue(throwError(() => conflictError));

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).prepareAndSendGameData(mockImageData).subscribe({
                next: () => {
                    fail('Expected to fail, but succeeded');
                },
                error: (error: HttpErrorResponse) => {
                    // Assert
                    expect(error).toBe(conflictError);
                    expect(boardValidationServiceSpy.setValidation).toHaveBeenCalledWith({
                        isValid: false,
                        errors: [GAME_CREATION_ERRORS.nameAlreadyExists],
                    });
                    done();
                },
            });
        });

        it('should handle other HTTP errors when creating a game', (done) => {
            // Arrange
            editionPageInitializerServiceSpy.isEditingMode.and.returnValue(false);
            const serverError = new HttpErrorResponse({
                status: HttpStatusCode.InternalServerError,
                statusText: 'Internal Server Error',
            });
            gameManagerServiceSpy.createGame.and.returnValue(throwError(() => serverError));

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).prepareAndSendGameData(mockImageData).subscribe({
                next: () => {
                    fail('Expected to fail, but succeeded');
                },
                error: (error: HttpErrorResponse) => {
                    // Assert
                    expect(error).toBe(serverError);
                    expect(boardValidationServiceSpy.setValidation).not.toHaveBeenCalled();
                    done();
                },
            });
        });
    });

    describe('buildGameData', () => {
        it('should build game data with correct properties', () => {
            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).buildGameData(mockImageData);

            // Assert
            expect(result).toEqual({
                mode: mockBoardConfig.gameMode,
                size: mockBoardConfig.gameSize,
                name: mockMetadata.name,
                description: mockMetadata.description,
                tiles: mockBoardState.tiles,
                items: mockBoardState.items,
                image: mockImageData,
            });
            expect(boardStateServiceSpy.getStateSnapshot).toHaveBeenCalled();
            expect(boardStateServiceSpy.getConfigSnapshot).toHaveBeenCalled();
            expect(gameMetadataServiceSpy.getCurrentMetadata).toHaveBeenCalled();
        });
    });

    describe('handleCreationError', () => {
        it('should set validation error for conflict status', () => {
            // Arrange
            const conflictError = new HttpErrorResponse({
                status: HttpStatusCode.Conflict,
                statusText: 'Conflict',
            });

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).handleCreationError(conflictError);

            // Assert
            expect(result).toBeInstanceOf(Observable);
            expect(boardValidationServiceSpy.setValidation).toHaveBeenCalledWith({
                isValid: false,
                errors: [GAME_CREATION_ERRORS.nameAlreadyExists],
            });
        });

        it('should not set validation error for non-conflict status', () => {
            // Arrange
            const serverError = new HttpErrorResponse({
                status: HttpStatusCode.InternalServerError,
                statusText: 'Internal Server Error',
            });

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).handleCreationError(serverError);

            // Assert
            expect(result).toBeInstanceOf(Observable);
            expect(boardValidationServiceSpy.setValidation).not.toHaveBeenCalled();
        });

        it('should return an Observable that emits the error when subscribed to', (done) => {
            // Arrange
            const serverError = new HttpErrorResponse({
                status: HttpStatusCode.InternalServerError,
                statusText: 'Internal Server Error',
            });

            // Act & Assert
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).handleCreationError(serverError).subscribe({
                next: () => fail('Expected to fail, but succeeded'),
                error: (error: HttpErrorResponse) => {
                    expect(error).toBe(serverError);
                    done();
                },
            });
        });
    });

    describe('handleGameUpdate', () => {
        it('should update game with the provided data', (done) => {
            // Arrange
            editionPageInitializerServiceSpy.getCurrentGameId.and.returnValue(mockGameId);
            gameManagerServiceSpy.updateGame.and.returnValue(of(void 0));

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).handleGameUpdate(mockImageData).subscribe({
                next: () => {
                    // Assert
                    expect(editionPageInitializerServiceSpy.getCurrentGameId).toHaveBeenCalled();
                    expect(gameManagerServiceSpy.updateGame).toHaveBeenCalledWith(mockGameId, {
                        mode: mockBoardConfig.gameMode,
                        size: mockBoardConfig.gameSize,
                        name: mockMetadata.name,
                        description: mockMetadata.description,
                        tiles: mockBoardState.tiles,
                        items: mockBoardState.items,
                        image: mockImageData,
                    });
                    done();
                },
                error: (error: Error) => {
                    fail(`Expected to succeed, but got error: ${error}`);
                },
            });
        });

        it('should handle error when updating game', (done) => {
            // Arrange
            editionPageInitializerServiceSpy.getCurrentGameId.and.returnValue(mockGameId);
            const serverError = new HttpErrorResponse({
                status: HttpStatusCode.InternalServerError,
                statusText: 'Internal Server Error',
            });
            gameManagerServiceSpy.updateGame.and.returnValue(throwError(() => serverError));
            spyOn(service as any, 'handleCreationError').and.callThrough();

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).handleGameUpdate(mockImageData).subscribe({
                next: () => {
                    fail('Expected to fail, but succeeded');
                },
                error: (error: HttpErrorResponse) => {
                    // Assert
                    expect(error).toBe(serverError);
                    expect((service as any).handleCreationError).toHaveBeenCalledWith(serverError);
                    done();
                },
            });
        });
    });

    describe('handleGameCreation', () => {
        it('should create game with the provided data', (done) => {
            // Arrange
            gameManagerServiceSpy.createGame.and.returnValue(of(void 0));

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).handleGameCreation(mockImageData).subscribe({
                next: () => {
                    // Assert
                    expect(gameManagerServiceSpy.createGame).toHaveBeenCalledWith({
                        mode: mockBoardConfig.gameMode,
                        size: mockBoardConfig.gameSize,
                        name: mockMetadata.name,
                        description: mockMetadata.description,
                        tiles: mockBoardState.tiles,
                        items: mockBoardState.items,
                        image: mockImageData,
                    });
                    done();
                },
                error: (error: Error) => {
                    fail(`Expected to succeed, but got error: ${error}`);
                },
            });
        });

        it('should handle error when creating game', (done) => {
            // Arrange
            const serverError = new HttpErrorResponse({
                status: HttpStatusCode.InternalServerError,
                statusText: 'Internal Server Error',
            });
            gameManagerServiceSpy.createGame.and.returnValue(throwError(() => serverError));
            spyOn(service as any, 'handleCreationError').and.callThrough();

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).handleGameCreation(mockImageData).subscribe({
                next: () => {
                    fail('Expected to fail, but succeeded');
                },
                error: (error: HttpErrorResponse) => {
                    // Assert
                    expect(error).toBe(serverError);
                    expect((service as any).handleCreationError).toHaveBeenCalledWith(serverError);
                    done();
                },
            });
        });
    });

    describe('isEditingMode', () => {
        it('should return true when in editing mode', () => {
            // Arrange
            editionPageInitializerServiceSpy.isEditingMode.and.returnValue(true);

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).isEditingMode();

            // Assert
            expect(result).toBeTrue();
            expect(editionPageInitializerServiceSpy.isEditingMode).toHaveBeenCalled();
        });

        it('should return false when not in editing mode', () => {
            // Arrange
            editionPageInitializerServiceSpy.isEditingMode.and.returnValue(false);

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).isEditingMode();

            // Assert
            expect(result).toBeFalse();
            expect(editionPageInitializerServiceSpy.isEditingMode).toHaveBeenCalled();
        });
    });
});
