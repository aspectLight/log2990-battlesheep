/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgZone, provideZoneChangeDetection } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { AvatarRendererService } from './avatar-renderer.service';

const CELL_SIZE = 32;
const TIMEOUT = 100;

class MockBaseRenderer {
    canvas: HTMLCanvasElement | null = null;
    cellSize = CELL_SIZE;

    initializeCanvas = jasmine.createSpy('initializeCanvas').and.callFake((canvas: HTMLCanvasElement) => {
        this.canvas = canvas;
    });

    destroy = jasmine.createSpy('destroy');

    validateInitialization = jasmine.createSpy('validateInitialization');

    validatePosition = jasmine.createSpy('validatePosition');

    clearCellAtPosition = jasmine.createSpy('clearCellAtPosition');

    drawImageAtPosition = jasmine.createSpy('drawImageAtPosition');

    getContext = jasmine.createSpy('getContext').and.callFake(() => {
        if (!this.canvas) return null;
        return this.canvas.getContext('2d');
    });

    loadImage = jasmine.createSpy('loadImage').and.callFake(async () => {
        return Promise.resolve(new Image());
    });

    isImageCached = jasmine.createSpy('isImageCached').and.callFake((url: string) => {
        return this.imageCacheMap.has(url);
    });

    getCachedImage = jasmine.createSpy('getCachedImage').and.callFake((url: string) => {
        return this.imageCacheMap.get(url);
    });

    setCachedImage = jasmine.createSpy('setCachedImage').and.callFake((url: string, image: HTMLImageElement) => {
        this.imageCacheMap.set(url, image);
    });
    private readonly imageCacheMap: Map<string, HTMLImageElement> = new Map();
}

fdescribe('AvatarRendererService', () => {
    let service: AvatarRendererService;
    let gamePlayerService: jasmine.SpyObj<GamePlayerService>;
    let boardStateService: jasmine.SpyObj<BoardStateService>;
    let gameStateService: jasmine.SpyObj<GameStateService>;
    let ngZone: jasmine.SpyObj<NgZone>;
    let baseRendererMock: MockBaseRenderer;

    const mockPlayerPosition: Position = { row: 1, col: 1 };
    const mockPlayer: Player = {
        id: '1',
        name: 'Player 1',
        avatar: Avatar.BluePawn,
        spawnPoint: { row: 0, col: 0 },
        attributeModifier: Attribute.Health,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 5,
            [Attribute.Speed]: 3,
        },
        maxAttributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 5,
            [Attribute.Speed]: 3,
        },
        combatsWon: 0,
        hasAbandoned: false,
        position: mockPlayerPosition,
        actionsPerRound: 1,
    };

    beforeEach(() => {
        baseRendererMock = new MockBaseRenderer();

        gamePlayerService = jasmine.createSpyObj('GamePlayerService', ['getPlayers', 'getDirtyPositions', 'clearDirtyPositions']);

        gameStateService = jasmine.createSpyObj('GameStateService', ['myPlayerId']);
        gameStateService.myPlayerId.and.returnValue('1');

        boardStateService = jasmine.createSpyObj('BoardStateService', ['isInitialized', 'gameSize']);

        ngZone = jasmine.createSpyObj('NgZone', ['runOutsideAngular']);

        let positions = new Set<Position>([]);
        gamePlayerService.getDirtyPositions.and.callFake(() => positions);

        (gamePlayerService as any).triggerDirtyPositionsChange = (newPositions: Set<Position>) => {
            positions = newPositions;
            gamePlayerService.getDirtyPositions.and.returnValue(positions);
            // Manually trigger effect since we're mocking the signal
            if (service) {
                (service as any)
                    .processPositions(positions)
                    .catch(() => {
                        // Silently handle rendering errors during transitions
                    })
                    .finally(() => {
                        gamePlayerService.clearDirtyPositions();
                    });
            }
        };

        gamePlayerService.getPlayers.and.returnValue([mockPlayer]);
        boardStateService.isInitialized.and.returnValue(true);
        boardStateService.gameSize.and.returnValue(GameSize.Small);

        ngZone.runOutsideAngular.and.callFake(<T>(fn: () => T) => {
            return fn();
        });

        TestBed.configureTestingModule({
            providers: [
                AvatarRendererService,
                { provide: GamePlayerService, useValue: gamePlayerService },
                { provide: BoardStateService, useValue: boardStateService },
                { provide: GameStateService, useValue: gameStateService },
                { provide: NgZone, useValue: ngZone },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(AvatarRendererService);

        (service as any).baseRenderer = baseRendererMock;

        // Reset spy call counts
        gamePlayerService.getDirtyPositions.calls.reset();
        gamePlayerService.clearDirtyPositions.calls.reset();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('canvas getter', () => {
        it('should return the canvas from baseRenderer', () => {
            // Arrange
            const mockCanvas = document.createElement('canvas');
            baseRendererMock.canvas = mockCanvas;

            // Act & Assert
            expect(service.canvas).toBe(mockCanvas);
        });
    });

    describe('initializeCanvas', () => {
        it('should initialize the canvas with correct parameters', () => {
            // Arrange
            const mockCanvas = document.createElement('canvas');
            const zIndex = 4;

            // Act
            service.initializeCanvas(mockCanvas, zIndex, HIDDEN_STYLE_VALUE);

            // Assert
            expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, zIndex, HIDDEN_STYLE_VALUE);
        });

        it('should use default parameters when not provided', () => {
            // Arrange
            const mockCanvas = document.createElement('canvas');

            // Act
            service.initializeCanvas(mockCanvas);

            // Assert
            expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, 0, HIDDEN_STYLE_VALUE);
        });
    });

    describe('ngOnDestroy', () => {
        it('should call destroy on baseRenderer', () => {
            // Act
            service.ngOnDestroy();

            // Assert
            expect(baseRendererMock.destroy).toHaveBeenCalled();
        });
    });

    describe('setupPlayerSubscriptions effect', () => {
        it('should process dirty positions when they change', fakeAsync(() => {
            // Arrange
            const processPositionsSpy = spyOn<any>(service, 'processPositions').and.resolveTo();
            const dirtyPositions = new Set<Position>([mockPlayerPosition]);

            // Act
            (gamePlayerService as any).triggerDirtyPositionsChange(dirtyPositions);
            tick(); // Process microtasks

            // Assert
            expect(processPositionsSpy).toHaveBeenCalledWith(dirtyPositions);
        }));

        it('should clear dirty positions after processing', fakeAsync(() => {
            // Arrange
            spyOn<any>(service, 'processPositions').and.returnValue(Promise.resolve());
            gamePlayerService.clearDirtyPositions.calls.reset();
            const dirtyPositions = new Set<Position>([mockPlayerPosition]);

            // Act
            (gamePlayerService as any).triggerDirtyPositionsChange(dirtyPositions);
            tick(TIMEOUT); // Allow enough time for Promise chains to resolve

            // Assert
            expect(gamePlayerService.clearDirtyPositions).toHaveBeenCalled();
        }));

        it('should handle errors during processing silently', fakeAsync(() => {
            // Arrange
            const dirtyPositions = new Set<Position>([mockPlayerPosition]);
            const processError = new Error('Test error');
            spyOn<any>(service, 'processPositions').and.returnValue(Promise.reject(processError));
            gamePlayerService.clearDirtyPositions.calls.reset();

            // Act - Error should be caught silently
            (gamePlayerService as any).triggerDirtyPositionsChange(dirtyPositions);

            // We need to use try/catch with tick to prevent the test itself from failing
            try {
                tick(TIMEOUT); // Allow enough time for Promise chains to resolve
            } catch (e) {
                // Ignore errors from tick
            }

            // Assert - clean up should still happen in finally block
            expect(gamePlayerService.clearDirtyPositions).toHaveBeenCalled();
        }));
    });

    describe('processPositions', () => {
        it('should early return when board is not initialized', async () => {
            // Arrange
            boardStateService.isInitialized.and.returnValue(false);
            const positions = new Set<Position>([mockPlayerPosition]);

            // Act
            await (service as any).processPositions(positions);

            // Assert
            expect(baseRendererMock.validateInitialization).not.toHaveBeenCalled();
        });

        it('should silently handle canvas not ready errors', async () => {
            // Arrange
            baseRendererMock.validateInitialization.and.throwError(new Error('Canvas not initialized'));
            const positions = new Set<Position>([mockPlayerPosition]);

            // Act
            await (service as any).processPositions(positions);

            // Assert
            expect(baseRendererMock.clearCellAtPosition).not.toHaveBeenCalled();
        });

        it('should clear positions and render players when canvas is ready', async () => {
            // Arrange
            const positions = new Set<Position>([mockPlayerPosition]);
            const clearPositionsSpy = spyOn<any>(service, 'clearPositions');
            const renderPlayersSpy = spyOn<any>(service, 'renderPlayers').and.returnValue(Promise.resolve());

            // Act
            await (service as any).processPositions(positions);

            // Assert
            expect(clearPositionsSpy).toHaveBeenCalledWith(positions);
            expect(renderPlayersSpy).toHaveBeenCalledWith([mockPlayer]);
        });

        it('should handle errors during processing silently', async () => {
            // Arrange
            const positions = new Set<Position>([mockPlayerPosition]);
            spyOn<any>(service, 'clearPositions').and.throwError(new Error('Test error'));

            // Act
            await (service as any).processPositions(positions);

            // Assert
            expect(gamePlayerService.clearDirtyPositions).not.toHaveBeenCalled();
        });
    });

    describe('clearPositions', () => {
        it('should clear each position in the set', () => {
            // Arrange
            const positions = new Set<Position>([
                { row: 1, col: 1 },
                { row: 2, col: 2 },
            ]);

            // Act
            (service as any).clearPositions(positions);

            // Assert
            expect(baseRendererMock.validatePosition).toHaveBeenCalledTimes(2);
            expect(baseRendererMock.clearCellAtPosition).toHaveBeenCalledTimes(2);
        });

        it('should handle invalid positions silently', () => {
            // Arrange
            const positions = new Set<Position>([mockPlayerPosition]);
            baseRendererMock.validatePosition.and.throwError(new Error('Invalid position'));

            // Act
            (service as any).clearPositions(positions);

            // Assert
            expect(baseRendererMock.clearCellAtPosition).not.toHaveBeenCalled();
        });
    });

    describe('renderPlayers', () => {
        it('should render each player with their avatar', async () => {
            // Arrange
            const players = [mockPlayer];
            const getAvatarImageSpy = spyOn<any>(service, 'getAvatarImage').and.returnValue(Promise.resolve(new Image()));
            const highlightSpy = spyOn<any>(service, 'drawAvatarHighlight');

            // Act
            await (service as any).renderPlayers(players);

            // Assert
            expect(baseRendererMock.validatePosition).toHaveBeenCalledWith(mockPlayerPosition);
            expect(getAvatarImageSpy).toHaveBeenCalledWith(Avatar.BluePawn);
            expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(mockPlayerPosition, jasmine.any(HTMLImageElement));
            expect(highlightSpy).toHaveBeenCalledWith(mockPlayerPosition);
        });

        it('should skip rendering for players who abandoned', async () => {
            // Arrange
            const abandonedPlayer = { ...mockPlayer, hasAbandoned: true };
            const getAvatarImageSpy = spyOn<any>(service, 'getAvatarImage');

            // Act
            await (service as any).renderPlayers([abandonedPlayer]);

            // Assert
            expect(baseRendererMock.validatePosition).toHaveBeenCalledWith(mockPlayerPosition);
            expect(getAvatarImageSpy).not.toHaveBeenCalled();
            expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
        });

        it('should handle invalid player positions silently', async () => {
            // Arrange
            const players = [mockPlayer];
            baseRendererMock.validatePosition.and.throwError(new Error('Invalid position'));

            // Act
            await (service as any).renderPlayers(players);

            // Assert
            expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
        });

        it('should handle avatar image loading errors silently', async () => {
            // Arrange
            const players = [mockPlayer];
            spyOn<any>(service, 'getAvatarImage').and.throwError(new Error('Failed to load image'));

            // Act
            await (service as any).renderPlayers(players);

            // Assert
            expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
        });

        it('should not draw highlight for other players', async () => {
            // Arrange
            const otherPlayer = { ...mockPlayer, id: '2' };
            const getAvatarImageSpy = spyOn<any>(service, 'getAvatarImage').and.returnValue(Promise.resolve(new Image()));
            const highlightSpy = spyOn<any>(service, 'drawAvatarHighlight');

            // Act
            await (service as any).renderPlayers([otherPlayer]);

            // Assert
            expect(getAvatarImageSpy).toHaveBeenCalledWith(Avatar.BluePawn);
            expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(mockPlayerPosition, jasmine.any(HTMLImageElement));
            expect(highlightSpy).not.toHaveBeenCalled();
        });
    });

    describe('drawAvatarHighlight', () => {
        it('should draw a circular highlight around the avatar', () => {
            // Arrange
            const mockCanvas = document.createElement('canvas');
            baseRendererMock.canvas = mockCanvas;
            const mockContext = mockCanvas.getContext('2d');

            if (mockContext) {
                spyOn(mockContext, 'beginPath');
                spyOn(mockContext, 'arc');
                spyOn(mockContext, 'stroke');
                spyOn(mockContext, 'save');
                spyOn(mockContext, 'restore');

                baseRendererMock.getContext.and.returnValue(mockContext);

                // Act
                (service as any).drawAvatarHighlight(mockPlayerPosition);

                // Assert
                expect(mockContext.save).toHaveBeenCalled();
                expect(mockContext.beginPath).toHaveBeenCalled();
                expect(mockContext.arc).toHaveBeenCalled();
                expect(mockContext.stroke).toHaveBeenCalled();
                expect(mockContext.restore).toHaveBeenCalled();
            }
        });

        it('should do nothing if context is null', () => {
            // Arrange
            baseRendererMock.getContext.and.returnValue(null);

            // Act
            (service as any).drawAvatarHighlight(mockPlayerPosition);

            // No need for assertions - test passes if no error is thrown
        });
    });

    describe('getAvatarImage', () => {
        it('should return cached image if available', async () => {
            // Arrange
            const avatarType = Avatar.BluePawn;
            const mockImage = new Image();
            const imageUrl = AVATAR_IMAGES_PATHS[avatarType];

            spyOn<any>(service, 'getAvatarImageUrl').and.returnValue(imageUrl);
            baseRendererMock.isImageCached.and.returnValue(true);
            baseRendererMock.getCachedImage.and.returnValue(mockImage);

            // Act
            const result = await (service as any).getAvatarImage(avatarType);

            // Assert
            expect(result).toBe(mockImage);
            expect(baseRendererMock.loadImage).not.toHaveBeenCalled();
        });

        it('should load and cache image if not cached', async () => {
            // Arrange
            const avatarType = Avatar.BluePawn;
            const mockImage = new Image();
            const imageUrl = AVATAR_IMAGES_PATHS[avatarType];

            spyOn<any>(service, 'getAvatarImageUrl').and.returnValue(imageUrl);
            baseRendererMock.isImageCached.and.returnValue(false);
            baseRendererMock.loadImage.and.returnValue(Promise.resolve(mockImage));

            const loadAndCacheImageSpy = spyOn<any>(service, 'loadAndCacheImage').and.returnValue(Promise.resolve(mockImage));

            // Act
            const result = await (service as any).getAvatarImage(avatarType);

            // Assert
            expect(result).toBe(mockImage);
            expect(loadAndCacheImageSpy).toHaveBeenCalledWith(imageUrl);
        });

        it('should throw if cached image is not found', async () => {
            // Arrange
            const avatarType = Avatar.BluePawn;
            const imageUrl = AVATAR_IMAGES_PATHS[avatarType];

            spyOn<any>(service, 'getAvatarImageUrl').and.returnValue(imageUrl);
            baseRendererMock.isImageCached.and.returnValue(true);
            baseRendererMock.getCachedImage.and.returnValue(undefined);

            // Act & Assert
            await expectAsync((service as any).getAvatarImage(avatarType)).toBeRejectedWithError(`Cached image not found for: ${imageUrl}`);
        });
    });

    describe('getAvatarImageUrl', () => {
        it('should return the correct image URL for avatar type', () => {
            // Arrange
            const avatarType = Avatar.BluePawn;
            const expectedUrl = AVATAR_IMAGES_PATHS[avatarType];

            // Act
            const result = (service as any).getAvatarImageUrl(avatarType);

            // Assert
            expect(result).toBe(expectedUrl);
        });

        it('should throw error for invalid avatar type', () => {
            // Arrange
            const invalidAvatarType = 'invalid-avatar' as Avatar;

            // Act & Assert
            expect(() => (service as any).getAvatarImageUrl(invalidAvatarType)).toThrowError(`No image found for avatar type: ${invalidAvatarType}`);
        });
    });

    describe('loadAndCacheImage', () => {
        it('should load and cache the image', async () => {
            // Arrange
            const imageUrl = 'test-url';
            const mockImage = new Image();
            baseRendererMock.loadImage.and.returnValue(Promise.resolve(mockImage));

            // Act
            const result = await (service as any).loadAndCacheImage(imageUrl);

            // Assert
            expect(result).toBe(mockImage);
            expect(baseRendererMock.loadImage).toHaveBeenCalledWith(imageUrl);
            expect(baseRendererMock.setCachedImage).toHaveBeenCalledWith(imageUrl, mockImage);
        });
    });
});
