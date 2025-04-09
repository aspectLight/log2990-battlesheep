// import { TestBed } from '@angular/core/testing';
// import {
//     CANVAS_DIMENSION_PX,
//     DOM_ELEMENT_TYPES,
//     DYNAMIC_STYLE_VALUE,
//     EXPORT_IMAGE_FORMAT,
//     LAYER_STACK_ORDER,
// } from '@app/constants/canvas-core.constants';
// import { EditionCanvasLayers } from '@app/interfaces/canvas.interface';
// import { Position } from '@app/interfaces/game.interface';
// import { BoardStateService } from '@app/services/board-state.service';
// import { GameSize } from '@common/enums/game-size.enum';
// import { ItemRendererService } from '../item-renderer.service';
// import { TileRendererService } from '../tile-renderer.service';
// import { EditionCanvasRendererService } from './edition-canvas-renderer.service';

// describe('EditionCanvasRendererService', () => {
//     let service: EditionCanvasRendererService;
//     let tileRendererSpy: jasmine.SpyObj<TileRendererService>;
//     let itemRendererSpy: jasmine.SpyObj<ItemRendererService>;
//     let boardServiceSpy: jasmine.SpyObj<BoardStateService>;
//     let mockTilesCanvas: HTMLCanvasElement;
//     let mockItemsCanvas: HTMLCanvasElement;
//     let mockInteractionCanvas: HTMLCanvasElement;
//     let mockCanvasLayers: EditionCanvasLayers;
//     let mockContext: CanvasRenderingContext2D;
//     let toDataURLSpy: jasmine.Spy;

//     // Constants to avoid magic numbers
//     const TEST_CANVAS_DIMENSION = 500;
//     const TEST_CANVAS_POSITION = 0;
//     const TEST_GRID_CENTER_X = 250;
//     const TEST_GRID_CENTER_Y = 250;
//     const TEST_ERROR_POSITION = 10;
//     const TEST_GRID_MIN_VALUE = 2;
//     const TEST_GRID_MAX_VALUE = 7;
//     const TEST_TIMEOUT_MS = 100;

//     beforeEach(() => {
//         // Création des canvas de test
//         mockTilesCanvas = document.createElement('canvas');
//         mockItemsCanvas = document.createElement('canvas');
//         mockInteractionCanvas = document.createElement('canvas');

//         // Définition des dimensions initiales
//         mockTilesCanvas.width = TEST_CANVAS_DIMENSION;
//         mockTilesCanvas.height = TEST_CANVAS_DIMENSION;
//         mockItemsCanvas.width = TEST_CANVAS_DIMENSION;
//         mockItemsCanvas.height = TEST_CANVAS_DIMENSION;
//         mockInteractionCanvas.width = TEST_CANVAS_DIMENSION;
//         mockInteractionCanvas.height = TEST_CANVAS_DIMENSION;

//         mockCanvasLayers = {
//             tilesCanvas: mockTilesCanvas,
//             itemsCanvas: mockItemsCanvas,
//             interactionCanvas: mockInteractionCanvas,
//         };

//         // Création d'un faux contexte de dessin
//         mockContext = jasmine.createSpyObj<CanvasRenderingContext2D>('CanvasRenderingContext2D', {
//             drawImage: undefined,
//         });

//         // Espions sur les services de rendu
//         tileRendererSpy = jasmine.createSpyObj('TileRendererService', ['initializeCanvas', 'getBoardState', 'updateTileView'], {
//             canvas: mockTilesCanvas,
//         });
//         itemRendererSpy = jasmine.createSpyObj('ItemRendererService', ['initializeCanvas', 'updateItemView'], {
//             canvas: mockItemsCanvas,
//         });

//         // Espion sur BoardStateService
//         boardServiceSpy = jasmine.createSpyObj('BoardStateService', [
//             'markAllPositionsDirty',
//             'getTileAt',
//             'findItemAtPosition',
//             'isInitialized',
//             'gameSize',
//         ]);
//         boardServiceSpy.gameSize.and.returnValue(GameSize.Small);
//         boardServiceSpy.isInitialized.and.returnValue(true);
//         boardServiceSpy.markAllPositionsDirty.and.resolveTo();

//         // Espion sur toDataURL
//         toDataURLSpy = spyOn(HTMLCanvasElement.prototype, 'toDataURL').and.returnValue('data:image/png;base64,test');

//         TestBed.configureTestingModule({
//             providers: [
//                 EditionCanvasRendererService,
//                 { provide: TileRendererService, useValue: tileRendererSpy },
//                 { provide: ItemRendererService, useValue: itemRendererSpy },
//                 { provide: BoardStateService, useValue: boardServiceSpy },
//             ],
//         });

//         service = TestBed.inject(EditionCanvasRendererService);

//         // Pour la plupart des tests, on désactive monitorBoardState pour contrôler manuellement l'exécution
//         spyOn<unknown>(service, 'monitorBoardState').and.returnValue(undefined);

//         // Configurer getBoardState pour renvoyer boardServiceSpy (valeur "truthy")
//         tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('initializeCanvasLayers', () => {
//         it('should initialize all canvas layers correctly', async () => {
//             await service.initializeCanvasLayers(mockCanvasLayers);

//             expect(tileRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockTilesCanvas, LAYER_STACK_ORDER.tile, jasmine.any(String));
//             expect(itemRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockItemsCanvas, LAYER_STACK_ORDER.item, jasmine.any(String));

//             expect(mockInteractionCanvas.width).toBe(CANVAS_DIMENSION_PX);
//             expect(mockInteractionCanvas.height).toBe(CANVAS_DIMENSION_PX);
//             expect(mockInteractionCanvas.style.zIndex).toBe(LAYER_STACK_ORDER.highlight.toString());
//             expect(mockInteractionCanvas.style.pointerEvents).toBe(DYNAMIC_STYLE_VALUE);
//         });

//         it('should throw error when interaction canvas context cannot be obtained', async () => {
//             spyOn(mockInteractionCanvas, 'getContext').and.returnValue(null);
//             await expectAsync(service.initializeCanvasLayers(mockCanvasLayers)).toBeRejectedWithError('Could not get canvas context');
//         });

//         it('should call markAllPositionsDirty during initialization process', async () => {
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             expect(boardServiceSpy.markAllPositionsDirty).toHaveBeenCalled();
//         });
//     });

//     describe('getGridIndex', () => {
//         it('should calculate correct grid indices', async () => {
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             boardServiceSpy.gameSize.and.returnValue(GameSize.Small);
//             spyOn(mockInteractionCanvas, 'getBoundingClientRect').and.returnValue({
//                 left: TEST_CANVAS_POSITION,
//                 top: TEST_CANVAS_POSITION,
//                 width: TEST_CANVAS_DIMENSION,
//                 height: TEST_CANVAS_DIMENSION,
//                 right: TEST_CANVAS_DIMENSION,
//                 bottom: TEST_CANVAS_DIMENSION,
//                 x: TEST_CANVAS_POSITION,
//                 y: TEST_CANVAS_POSITION,
//             } as DOMRect);

//             const pos: Position = service.getGridIndex(TEST_GRID_CENTER_X, TEST_GRID_CENTER_Y);
//             expect(pos).toBeDefined();
//             // Vérifie que les valeurs sont dans une plage attendue (pour un jeu 10x10)
//             expect(pos.row).toBeGreaterThanOrEqual(TEST_GRID_MIN_VALUE);
//             expect(pos.row).toBeLessThanOrEqual(TEST_GRID_MAX_VALUE);
//             expect(pos.col).toBeGreaterThanOrEqual(TEST_GRID_MIN_VALUE);
//             expect(pos.col).toBeLessThanOrEqual(TEST_GRID_MAX_VALUE);
//         });

//         it('should throw error when canvas is not initialized', () => {
//             service.cleanup();
//             expect(() => service.getGridIndex(TEST_ERROR_POSITION, TEST_ERROR_POSITION)).toThrowError('Canvas not initialized');
//         });
//     });

//     describe('cleanup', () => {
//         it('should reset all state properly', async () => {
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             service.cleanup();
//             expect(() => service.getGridIndex(TEST_ERROR_POSITION, TEST_ERROR_POSITION)).toThrowError('Canvas not initialized');
//         });
//     });

//     describe('captureCanvasAsImage', () => {
//         it('should throw error if canvas is not ready', async () => {
//             // Forcer isReady à retourner false
//             spyOn<unknown>(service, 'isReady').and.returnValue(false);
//             await expectAsync(service.captureCanvasAsImage()).toBeRejectedWithError('Canvas is not ready for capture');
//         });

//         it('should throw error if any canvas is not initialized', async () => {
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             spyOn<unknown>(service, 'isReady').and.returnValue(true);
//             // Simuler l'absence de canvas dans tileRenderer
//             Object.defineProperty(tileRendererSpy, 'canvas', { get: () => null });
//             await expectAsync(service.captureCanvasAsImage()).toBeRejectedWithError('Canvases not initialized');
//         });

//         it('should throw error if result canvas context cannot be obtained', async () => {
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             spyOn<unknown>(service, 'isReady').and.returnValue(true);
//             const faultyCanvas = document.createElement(DOM_ELEMENT_TYPES.canvas);
//             spyOn(document, 'createElement').and.returnValue(faultyCanvas);
//             spyOn(faultyCanvas, 'getContext').and.returnValue(null);
//             await expectAsync(service.captureCanvasAsImage()).toBeRejectedWithError('Could not get canvas context');
//         });

//         it('should draw images and return data URL in captureCanvasAsImage', async () => {
//             await service.initializeCanvasLayers(mockCanvasLayers);

//             const mockResultCanvas = document.createElement(DOM_ELEMENT_TYPES.canvas);
//             mockResultCanvas.width = TEST_CANVAS_DIMENSION;
//             mockResultCanvas.height = TEST_CANVAS_DIMENSION;
//             spyOn(document, 'createElement').and.returnValue(mockResultCanvas);

//             spyOn(mockInteractionCanvas, 'getContext').and.returnValue(mockContext);
//             spyOn(mockTilesCanvas, 'getContext').and.returnValue(mockContext);
//             spyOn(mockItemsCanvas, 'getContext').and.returnValue(mockContext);
//             spyOn(mockResultCanvas, 'getContext').and.returnValue(mockContext);

//             spyOn<unknown>(service, 'isReady').and.returnValue(true);

//             const dataUrl = await service.captureCanvasAsImage();
//             expect(dataUrl).toContain('data:image/png;base64');
//             expect(mockContext.drawImage).toHaveBeenCalled();
//             expect(toDataURLSpy).toHaveBeenCalledWith(EXPORT_IMAGE_FORMAT);
//         });
//     });

//     describe('redrawCanvas', () => {
//         beforeEach(async () => {
//             await service.initializeCanvasLayers(mockCanvasLayers);
//         });

//         it('should call markAllPositionsDirty when canvas is ready', async () => {
//             spyOn<unknown>(service, 'isReady').and.returnValue(true);
//             await service.redrawCanvas();
//             expect(boardServiceSpy.markAllPositionsDirty).toHaveBeenCalled();
//         });

//         it('should throw error when canvas is not ready', async () => {
//             spyOn<unknown>(service, 'isReady').and.returnValue(false);
//             await expectAsync(service.redrawCanvas()).toBeRejectedWithError('Cannot redraw canvas - not fully initialized');
//         });

//         it('should propagate error if markAllPositionsDirty fails', async () => {
//             spyOn<unknown>(service, 'isReady').and.returnValue(true);
//             boardServiceSpy.markAllPositionsDirty.and.rejectWith(new Error('Failed to mark positions dirty'));
//             await expectAsync(service.redrawCanvas()).toBeRejectedWithError('Failed to mark positions dirty');
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should call cleanup', () => {
//             const cleanupSpy = spyOn(service, 'cleanup');
//             service.ngOnDestroy();
//             expect(cleanupSpy).toHaveBeenCalled();
//         });
//     });

//     describe('handleInitializationComplete', () => {
//         it('should resolve when board state is available', async () => {
//             // On vérifie la méthode privée handleInitializationComplete via un cast en any
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             const promise = (service as unknown).handleInitializationComplete();
//             // Après résolution, markAllPositionsDirty devrait avoir été appelé
//             await promise;
//             expect(boardServiceSpy.markAllPositionsDirty).toHaveBeenCalled();
//         });

//         it('should not resolve if board state is not available', async () => {
//             // Override getBoardState to return null without type issues
//             tileRendererSpy.getBoardState = jasmine.createSpy().and.returnValue(null);
//             const promise = (service as unknown).handleInitializationComplete();

//             // Créons un indicateur pour voir si la promesse s'est résolue
//             let resolved = false;
//             promise.then(() => {
//                 resolved = true;
//             });

//             // Donnons un peu de temps pour voir si la promesse se résout
//             await new Promise((resolve) => setTimeout(resolve, 0));

//             // La promesse ne devrait pas se résoudre quand boardState est null
//             expect(resolved).toBeFalse();
//             expect(boardServiceSpy.markAllPositionsDirty).not.toHaveBeenCalled();
//         });
//     });

//     describe('Board state monitoring effect', () => {
//         let realService: EditionCanvasRendererService;
//         beforeEach(() => {
//             // Ne pas désactiver monitorBoardState pour ce test
//             TestBed.resetTestingModule();
//             TestBed.configureTestingModule({
//                 providers: [
//                     EditionCanvasRendererService,
//                     { provide: TileRendererService, useValue: tileRendererSpy },
//                     { provide: ItemRendererService, useValue: itemRendererSpy },
//                     { provide: BoardStateService, useValue: boardServiceSpy },
//                 ],
//             });
//             realService = TestBed.inject(EditionCanvasRendererService);
//         });

//         it('should compute isReady signal based on isInitialized and boardReady states', () => {
//             // Par défaut, les deux signaux devraient être false à la création
//             expect((realService as unknown).isReady()).toBeFalse();

//             // Quand seulement isInitialized est true
//             (realService as unknown).isInitialized.set(true);
//             (realService as unknown).boardReady.set(false);
//             expect((realService as unknown).isReady()).toBeFalse();

//             // Quand seulement boardReady est true
//             (realService as unknown).isInitialized.set(false);
//             (realService as unknown).boardReady.set(true);
//             expect((realService as unknown).isReady()).toBeFalse();

//             // Quand les deux sont true
//             (realService as unknown).isInitialized.set(true);
//             (realService as unknown).boardReady.set(true);
//             expect((realService as unknown).isReady()).toBeTrue();

//             // Test de la réactivité quand un signal change
//             (realService as unknown).boardReady.set(false);
//             expect((realService as unknown).isReady()).toBeFalse();
//         });

//         it('should call redrawCanvas when both isInitialized and boardReady become true', (done) => {
//             const redrawSpy = spyOn(realService, 'redrawCanvas');

//             // First, verify initial conditions to ensure cleanup
//             (realService as unknown).isInitialized.set(false);
//             (realService as unknown).boardReady.set(false);

//             // Then set them both to true
//             (realService as unknown).isInitialized.set(true);
//             (realService as unknown).boardReady.set(true);

//             // We need to manually trigger the effect since we're in a test environment
//             (realService as unknown).monitorBoardState();

//             // The effect might need a tick to run
//             setTimeout(() => {
//                 expect(redrawSpy).toHaveBeenCalled();
//                 done();
//             }, TEST_TIMEOUT_MS);
//         });

//         it('should update boardReady when boardService.isInitialized changes', (done) => {
//             // D'abord, on définit que le board n'est pas initialisé
//             boardServiceSpy.isInitialized.and.returnValue(false);
//             (realService as unknown).boardReady.set(false);

//             // Puis on change l'état
//             boardServiceSpy.isInitialized.and.returnValue(true);

//             // Trigger Angular's change detection by using setTimeout
//             setTimeout(() => {
//                 // Manually trigger the effect again to pick up the new value
//                 (realService as unknown).monitorBoardState();

//                 // Give another tick for the effect to complete
//                 setTimeout(() => {
//                     expect((realService as unknown).boardReady()).toBeTrue();
//                     done();
//                 }, TEST_TIMEOUT_MS);
//             }, 0);
//         });
//     });
// });
