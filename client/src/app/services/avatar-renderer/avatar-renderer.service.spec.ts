// import { NgZone, provideZoneChangeDetection } from '@angular/core';
// import { TestBed } from '@angular/core/testing';
// import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
// import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
// import { Position } from '@app/interfaces/game.interface';
// import { Player } from '@app/interfaces/player.interface';
// import { BoardStateService } from '@app/services/board-state.service';
// import { GamePlayerService } from '@app/services/game-player.service';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { AvatarRendererService } from '../avatar-renderer.service';

// class MockBaseRenderer {
//     canvas: HTMLCanvasElement | null = null;
//     private readonly imageCacheMap: Map<string, HTMLImageElement> = new Map();

//     initializeCanvas = jasmine.createSpy('initializeCanvas').and.callFake((canvas: HTMLCanvasElement) => {
//         this.canvas = canvas;
//     });

//     destroy = jasmine.createSpy('destroy');

//     validateInitialization = jasmine.createSpy('validateInitialization');

//     validatePosition = jasmine.createSpy('validatePosition');

//     clearCellAtPosition = jasmine.createSpy('clearCellAtPosition');

//     drawImageAtPosition = jasmine.createSpy('drawImageAtPosition');

//     loadImage = jasmine.createSpy('loadImage').and.callFake(async () => {
//         return Promise.resolve(new Image());
//     });

//     isImageCached = jasmine.createSpy('isImageCached').and.callFake((url: string) => {
//         return this.imageCacheMap.has(url);
//     });

//     getCachedImage = jasmine.createSpy('getCachedImage').and.callFake((url: string) => {
//         return this.imageCacheMap.get(url);
//     });

//     setCachedImage = jasmine.createSpy('setCachedImage').and.callFake((url: string, image: HTMLImageElement) => {
//         this.imageCacheMap.set(url, image);
//     });

//     get canvas_() {
//         return this.canvas;
//     }
// }

// describe('AvatarRendererService', () => {
//     let service: AvatarRendererService;
//     let gamePlayerService: jasmine.SpyObj<GamePlayerService>;
//     let boardStateService: jasmine.SpyObj<BoardStateService>;
//     let ngZone: jasmine.SpyObj<NgZone>;
//     let baseRendererMock: MockBaseRenderer;

//     const mockPlayerPosition: Position = { row: 1, col: 1 };
//     const mockPlayer: Player = {
//         id: '1',
//         name: 'Player 1',
//         avatar: Avatar.BluePawn,
//         spawnPoint: { row: 0, col: 0 },
//         attributeModifier: Attribute.Health,
//         attributes: {
//             [Attribute.Health]: 10,
//             [Attribute.Attack]: 5,
//             [Attribute.Defense]: 5,
//             [Attribute.Speed]: 3,
//         },
//         maxAttributes: {
//             [Attribute.Health]: 10,
//             [Attribute.Attack]: 5,
//             [Attribute.Defense]: 5,
//             [Attribute.Speed]: 3,
//         },
//         combatsWon: 0,
//         hasAbandoned: false,
//         position: mockPlayerPosition,
//         actionsPerRound: 1,
//     };

//     beforeEach(() => {
//         baseRendererMock = new MockBaseRenderer();

//         gamePlayerService = jasmine.createSpyObj('GamePlayerService', ['getPlayers', 'getDirtyPositions', 'clearDirtyPositions']);

//         boardStateService = jasmine.createSpyObj('BoardStateService', ['isInitialized', 'gameSize']);

//         ngZone = jasmine.createSpyObj('NgZone', ['runOutsideAngular']);

//         let positions = new Set<Position>([]);
//         gamePlayerService.getDirtyPositions.and.callFake(() => positions);

//         (gamePlayerService as unknown).triggerDirtyPositionsChange = (newPositions: Set<Position>) => {
//             positions = newPositions;
//             gamePlayerService.getDirtyPositions.and.returnValue(positions);
//         };

//         gamePlayerService.getPlayers.and.returnValue([mockPlayer]);
//         boardStateService.isInitialized.and.returnValue(true);
//         boardStateService.gameSize.and.returnValue(GameSize.Small);

//         ngZone.runOutsideAngular.and.callFake(<T>(fn: () => T) => {
//             return fn();
//         });

//         TestBed.configureTestingModule({
//             providers: [
//                 AvatarRendererService,
//                 { provide: GamePlayerService, useValue: gamePlayerService },
//                 { provide: BoardStateService, useValue: boardStateService },
//                 { provide: NgZone, useValue: ngZone },
//                 provideZoneChangeDetection({ eventCoalescing: false }),
//             ],
//         });

//         service = TestBed.inject(AvatarRendererService);

//         (service as unknown).baseRenderer = baseRendererMock;

//         gamePlayerService.getDirtyPositions.calls.reset();
//         gamePlayerService.clearDirtyPositions.calls.reset();
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('canvas getter', () => {
//         it('should return the canvas from baseRenderer', () => {
//             const mockCanvas = document.createElement('canvas');
//             baseRendererMock.canvas = mockCanvas;

//             expect(service.canvas).toBe(mockCanvas);
//         });
//     });

//     describe('initializeCanvas', () => {
//         it('should initialize the canvas with correct parameters', () => {
//             const mockCanvas = document.createElement('canvas');
//             const zIndex = 4;

//             service.initializeCanvas(mockCanvas, zIndex, HIDDEN_STYLE_VALUE);

//             expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, zIndex, HIDDEN_STYLE_VALUE);
//         });

//         it('should use default parameters when not provided', () => {
//             const mockCanvas = document.createElement('canvas');

//             service.initializeCanvas(mockCanvas);

//             expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, 0, HIDDEN_STYLE_VALUE);
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should call destroy on baseRenderer', () => {
//             service.ngOnDestroy();

//             expect(baseRendererMock.destroy).toHaveBeenCalled();
//         });
//     });

//     describe('setupPlayerSubscriptions', () => {
//         it('should set up an effect that monitors dirty positions', () => {
//             const effectSpy = jasmine.createSpy('effect');

//             const setupSubscriptions = () => {
//                 effectSpy(() => {
//                     const positions = gamePlayerService.getDirtyPositions();
//                     if (positions.size > 0) {
//                         ngZone.runOutsideAngular(async () => {
//                             try {
//                                 await (service as unknown).processPositions(positions);
//                             } catch (error) {
//                                 // Silently handle errors
//                             } finally {
//                                 gamePlayerService.clearDirtyPositions();
//                             }
//                         });
//                     }
//                 });
//             };

//             setupSubscriptions();

//             expect(effectSpy).toHaveBeenCalled();

//             const dirtyPositions = new Set<Position>([mockPlayerPosition]);
//             gamePlayerService.getDirtyPositions.and.returnValue(dirtyPositions);

//             const processPositionsSpy = spyOn<unknown>(service, 'processPositions').and.resolveTo();

//             ngZone.runOutsideAngular.calls.reset();

//             effectSpy.calls.mostRecent().args[0]();

//             expect(ngZone.runOutsideAngular).toHaveBeenCalled();

//             const runOutsideAngularCallback = ngZone.runOutsideAngular.calls.mostRecent().args[0];
//             runOutsideAngularCallback();

//             expect(processPositionsSpy).toHaveBeenCalledWith(dirtyPositions);
//         });

//         it('should not call ngZone.runOutsideAngular when no dirty positions', () => {
//             const effectSpy = jasmine.createSpy('effect');

//             const setupSubscriptions = () => {
//                 effectSpy(() => {
//                     const positions = gamePlayerService.getDirtyPositions();
//                     if (positions.size > 0) {
//                         ngZone.runOutsideAngular(async () => {
//                             try {
//                                 await (service as unknown).processPositions(positions);
//                             } catch (error) {
//                                 // Silently handle errors
//                             } finally {
//                                 gamePlayerService.clearDirtyPositions();
//                             }
//                         });
//                     }
//                 });
//             };

//             setupSubscriptions();

//             gamePlayerService.getDirtyPositions.and.returnValue(new Set<Position>());

//             ngZone.runOutsideAngular.calls.reset();

//             effectSpy.calls.mostRecent().args[0]();

//             expect(ngZone.runOutsideAngular).not.toHaveBeenCalled();
//         });

//         it('should handle errors silently and still call clearDirtyPositions', async () => {
//             const dirtyPositions = new Set<Position>([mockPlayerPosition]);

//             spyOn<unknown>(service, 'processPositions').and.rejectWith(new Error('Test error'));

//             gamePlayerService.clearDirtyPositions.calls.reset();

//             await ngZone.runOutsideAngular(async () => {
//                 try {
//                     await (service as unknown).processPositions(dirtyPositions);
//                 } catch (error) {
//                     // Silently handle errors
//                 } finally {
//                     gamePlayerService.clearDirtyPositions();
//                 }
//             });

//             expect(gamePlayerService.clearDirtyPositions).toHaveBeenCalled();
//         });
//     });

//     describe('processPositions', () => {
//         it('should early return when board is not initialized', async () => {
//             boardStateService.isInitialized.and.returnValue(false);

//             const positions = new Set<Position>([mockPlayerPosition]);
//             await (service as unknown).processPositions(positions);

//             expect(baseRendererMock.validateInitialization).not.toHaveBeenCalled();
//         });

//         it('should silently handle canvas not ready errors', async () => {
//             baseRendererMock.validateInitialization.and.throwError(new Error('Canvas not initialized'));

//             const positions = new Set<Position>([mockPlayerPosition]);
//             await (service as unknown).processPositions(positions);

//             expect(baseRendererMock.clearCellAtPosition).not.toHaveBeenCalled();
//         });

//         it('should clear positions and render players when canvas is ready', async () => {
//             const positions = new Set<Position>([mockPlayerPosition]);

//             const clearPositionsSpy = spyOn<unknown>(service, 'clearPositions');
//             const renderPlayersSpy = spyOn<unknown>(service, 'renderPlayers').and.returnValue(Promise.resolve());

//             await (service as unknown).processPositions(positions);

//             expect(clearPositionsSpy).toHaveBeenCalledWith(positions);
//             expect(renderPlayersSpy).toHaveBeenCalledWith([mockPlayer]);
//         });

//         it('should handle errors during processing silently', async () => {
//             const positions = new Set<Position>([mockPlayerPosition]);

//             spyOn<unknown>(service, 'clearPositions').and.throwError(new Error('Test error'));

//             await (service as unknown).processPositions(positions);

//             expect(gamePlayerService.clearDirtyPositions).not.toHaveBeenCalled();
//         });
//     });

//     describe('clearPositions', () => {
//         it('should clear each position in the set', () => {
//             const positions = new Set<Position>([
//                 { row: 1, col: 1 },
//                 { row: 2, col: 2 },
//             ]);

//             (service as unknown).clearPositions(positions);

//             expect(baseRendererMock.validatePosition).toHaveBeenCalledTimes(2);
//             expect(baseRendererMock.clearCellAtPosition).toHaveBeenCalledTimes(2);
//         });

//         it('should handle invalid positions silently', () => {
//             const positions = new Set<Position>([mockPlayerPosition]);
//             baseRendererMock.validatePosition.and.throwError(new Error('Invalid position'));

//             (service as unknown).clearPositions(positions);

//             expect(baseRendererMock.clearCellAtPosition).not.toHaveBeenCalled();
//         });
//     });

//     describe('renderPlayers', () => {
//         it('should render each player with their avatar', async () => {
//             const players = [mockPlayer];
//             const getAvatarImageSpy = spyOn<unknown>(service, 'getAvatarImage').and.returnValue(Promise.resolve(new Image()));

//             await (service as unknown).renderPlayers(players);

//             expect(baseRendererMock.validatePosition).toHaveBeenCalledWith(mockPlayerPosition);
//             expect(getAvatarImageSpy).toHaveBeenCalledWith(Avatar.BluePawn);
//             expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(mockPlayerPosition, jasmine.any(HTMLImageElement));
//         });

//         it('should skip rendering for players who abandoned', async () => {
//             const abandonedPlayer = { ...mockPlayer, hasAbandoned: true };
//             const getAvatarImageSpy = spyOn<unknown>(service, 'getAvatarImage');

//             await (service as unknown).renderPlayers([abandonedPlayer]);

//             expect(baseRendererMock.validatePosition).toHaveBeenCalledWith(mockPlayerPosition);
//             expect(getAvatarImageSpy).not.toHaveBeenCalled();
//             expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
//         });

//         it('should handle invalid player positions silently', async () => {
//             const players = [mockPlayer];
//             baseRendererMock.validatePosition.and.throwError(new Error('Invalid position'));

//             await (service as unknown).renderPlayers(players);

//             expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
//         });

//         it('should handle avatar image loading errors silently', async () => {
//             const players = [mockPlayer];
//             spyOn<unknown>(service, 'getAvatarImage').and.throwError(new Error('Failed to load image'));

//             await (service as unknown).renderPlayers(players);

//             expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
//         });
//     });

//     describe('getAvatarImage', () => {
//         it('should return cached image if available', async () => {
//             const avatarType = Avatar.BluePawn;
//             const mockImage = new Image();
//             const imageUrl = AVATAR_IMAGES_PATHS[avatarType];

//             spyOn<unknown>(service, 'getAvatarImageUrl').and.returnValue(imageUrl);
//             baseRendererMock.isImageCached.and.returnValue(true);
//             baseRendererMock.getCachedImage.and.returnValue(mockImage);

//             const result = await (service as unknown).getAvatarImage(avatarType);

//             expect(result).toBe(mockImage);
//             expect(baseRendererMock.loadImage).not.toHaveBeenCalled();
//         });

//         it('should load and cache image if not cached', async () => {
//             const avatarType = Avatar.BluePawn;
//             const mockImage = new Image();
//             const imageUrl = AVATAR_IMAGES_PATHS[avatarType];

//             spyOn<unknown>(service, 'getAvatarImageUrl').and.returnValue(imageUrl);
//             baseRendererMock.isImageCached.and.returnValue(false);
//             baseRendererMock.loadImage.and.returnValue(Promise.resolve(mockImage));

//             const loadAndCacheImageSpy = spyOn<unknown>(service, 'loadAndCacheImage').and.returnValue(Promise.resolve(mockImage));

//             const result = await (service as unknown).getAvatarImage(avatarType);

//             expect(result).toBe(mockImage);
//             expect(loadAndCacheImageSpy).toHaveBeenCalledWith(imageUrl);
//         });

//         it('should throw if cached image is not found', async () => {
//             const avatarType = Avatar.BluePawn;
//             const imageUrl = AVATAR_IMAGES_PATHS[avatarType];

//             spyOn<unknown>(service, 'getAvatarImageUrl').and.returnValue(imageUrl);
//             baseRendererMock.isImageCached.and.returnValue(true);
//             baseRendererMock.getCachedImage.and.returnValue(undefined);

//             await expectAsync((service as unknown).getAvatarImage(avatarType)).toBeRejectedWithError(`Cached image not found for: ${imageUrl}`);
//         });
//     });

//     describe('getAvatarImageUrl', () => {
//         it('should return the correct image URL for avatar type', () => {
//             const avatarType = Avatar.BluePawn;
//             const expectedUrl = AVATAR_IMAGES_PATHS[avatarType];

//             const result = (service as unknown).getAvatarImageUrl(avatarType);

//             expect(result).toBe(expectedUrl);
//         });

//         it('should throw error for invalid avatar type', () => {
//             const invalidAvatarType = 'invalid-avatar' as Avatar;

//             expect(() => (service as unknown).getAvatarImageUrl(invalidAvatarType)).toThrowError(
//                 `No image found for avatar type: ${invalidAvatarType}`,
//             );
//         });
//     });

//     describe('loadAndCacheImage', () => {
//         it('should load and cache the image', async () => {
//             const imageUrl = 'test-url';
//             const mockImage = new Image();

//             baseRendererMock.loadImage.and.returnValue(Promise.resolve(mockImage));

//             const result = await (service as unknown).loadAndCacheImage(imageUrl);

//             expect(result).toBe(mockImage);
//             expect(baseRendererMock.loadImage).toHaveBeenCalledWith(imageUrl);
//             expect(baseRendererMock.setCachedImage).toHaveBeenCalledWith(imageUrl, mockImage);
//         });
//     });
// });
