// import { AUTO_STYLE } from '@angular/animations';
// import { TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { CANVAS_DIMENSION_PX, HIDDEN_STYLE_VALUE, LAYER_STACK_ORDER, STANDARD_CONTEXT_TYPE } from '@app/constants/canvas-core.constants';
// import { CanvasLayers } from '@app/interfaces/canvas.interface';
// import { GameSize } from '@common/enums/game-size.enum';
// import { AvatarRendererService } from './avatar-renderer/avatar-renderer.service';
// import { BoardStateService } from './board-state.service';
// import { GameCanvasRendererService } from './game-canvas-renderer.service';
// import { GamePlayerService } from './game-player.service';
// import { HighlightRendererService } from './highlight-renderer.service';
// import { InfoRendererService } from './info-renderer.service';
// import { ItemRendererService } from './item-renderer.service';
// import { PathRendererService } from './path-renderer.service';
// import { TileRendererService } from './tile-renderer.service';

// // Test constants
// const SHORT_TICK_DELAY = 50;
// const LONG_TICK_DELAY = 100;

// describe('GameCanvasRendererService', () => {
//     let service: GameCanvasRendererService;
//     let tileRendererSpy: jasmine.SpyObj<TileRendererService>;
//     let highlightRendererSpy: jasmine.SpyObj<HighlightRendererService>;
//     let itemRendererSpy: jasmine.SpyObj<ItemRendererService>;
//     let avatarRendererSpy: jasmine.SpyObj<AvatarRendererService>;
//     let pathRendererSpy: jasmine.SpyObj<PathRendererService>;
//     let infoRendererSpy: jasmine.SpyObj<InfoRendererService>;
//     let boardServiceSpy: jasmine.SpyObj<BoardStateService>;
//     let playerServiceSpy: jasmine.SpyObj<GamePlayerService>;
//     let mockCanvasLayers: CanvasLayers;
//     let gridCalculator: { calculateGridIndex: jasmine.Spy };

//     // Utilitaire pour créer un canvas avec un contexte factice
//     const createMockCanvas = (): HTMLCanvasElement => {
//         const canvas = document.createElement('canvas');
//         const mockContext = {
//             clearRect: jasmine.createSpy('clearRect'),
//             drawImage: jasmine.createSpy('drawImage'),
//             fillRect: jasmine.createSpy('fillRect'),
//             beginPath: jasmine.createSpy('beginPath'),
//             arc: jasmine.createSpy('arc'),
//             fill: jasmine.createSpy('fill'),
//             stroke: jasmine.createSpy('stroke'),
//             canvas,
//             getContextAttributes: jasmine.createSpy('getContextAttributes'),
//             globalAlpha: 1,
//             globalCompositeOperation: 'source-over',
//         } as unknown as CanvasRenderingContext2D;

//         // Pour le test d'initializeInteractionCanvas, on utilise jasmine.createSpy directement
//         // ce qui est plus sûr au niveau du typage
//         canvas.getContext = jasmine.createSpy('getContext').and.callFake((contextId) => {
//             return contextId === STANDARD_CONTEXT_TYPE ? mockContext : null;
//         });

//         return canvas;
//     };

//     beforeEach(() => {
//         // Create a spy function directly instead of a wrapper object
//         gridCalculator = {
//             calculateGridIndex: jasmine.createSpy('calculateGridIndex').and.returnValue({ row: 5, col: 5 }),
//         };

//         // Création des canvas de test
//         mockCanvasLayers = {
//             tilesCanvas: createMockCanvas(),
//             itemsCanvas: createMockCanvas(),
//             highlightCanvas: createMockCanvas(),
//             infoCanvas: createMockCanvas(),
//             pathCanvas: createMockCanvas(),
//             avatarCanvas: createMockCanvas(),
//             interactionCanvas: createMockCanvas(),
//         };
//         // Pour le canvas d'interaction, on force une valeur initiale (mais qui sera écrasée par l'initialisation)
//         mockCanvasLayers.interactionCanvas.style.pointerEvents = AUTO_STYLE;

//         // Création des spies pour les services dépendants
//         tileRendererSpy = jasmine.createSpyObj('TileRendererService', ['initializeCanvas', 'getBoardState'], { canvas: null });
//         highlightRendererSpy = jasmine.createSpyObj('HighlightRendererService', ['initializeCanvas']);
//         itemRendererSpy = jasmine.createSpyObj('ItemRendererService', ['initializeCanvas']);
//         avatarRendererSpy = jasmine.createSpyObj('AvatarRendererService', ['initializeCanvas']);
//         pathRendererSpy = jasmine.createSpyObj('PathRendererService', ['initializeCanvas']);
//         infoRendererSpy = jasmine.createSpyObj('InfoRendererService', ['initializeCanvas']);
//         boardServiceSpy = jasmine.createSpyObj('BoardStateService', ['isInitialized', 'markAllPositionsDirty'], {
//             tiles: jasmine.createSpy('tiles'),
//             gameSize: GameSize.Small,
//         });
//         boardServiceSpy.isInitialized.and.returnValue(true);
//         boardServiceSpy.markAllPositionsDirty.and.returnValue(Promise.resolve());
//         playerServiceSpy = jasmine.createSpyObj('GamePlayerService', ['markAllPlayerPositionsDirty']);

//         TestBed.configureTestingModule({
//             providers: [
//                 { provide: TileRendererService, useValue: tileRendererSpy },
//                 { provide: HighlightRendererService, useValue: highlightRendererSpy },
//                 { provide: ItemRendererService, useValue: itemRendererSpy },
//                 { provide: AvatarRendererService, useValue: avatarRendererSpy },
//                 { provide: PathRendererService, useValue: pathRendererSpy },
//                 { provide: InfoRendererService, useValue: infoRendererSpy },
//                 { provide: BoardStateService, useValue: boardServiceSpy },
//                 { provide: GamePlayerService, useValue: playerServiceSpy },
//                 GameCanvasRendererService,
//             ],
//         });

//         service = TestBed.inject(GameCanvasRendererService);

//         // Patch the service to use our spy function instead of the direct module function
//         (service as unknown).getGridIndex = (x: number, y: number) => {
//             (service as unknown).validateInitialization();
//             if (!(service as unknown).interactionCanvas) {
//                 throw new Error('Canvas not initialized');
//             }
//             return gridCalculator.calculateGridIndex(
//                 x,
//                 y,
//                 (service as unknown).interactionCanvas,
//                 GameSize.Small, // Use the enum value directly instead of the property
//             );
//         };

//         // Pour éviter des soucis lors de ngOnDestroy, on override cleanup dans certains tests
//         spyOn(service, 'cleanup').and.callFake(() => {
//             (service as unknown).isInitialized.set(false);
//             (service as unknown).interactionCanvas = null;
//         });
//     });

//     afterEach(() => {
//         // No need to restore original function since we're using our own wrapper
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('isReady signal', () => {
//         it('should be false initially', () => {
//             expect(service.isReady()).toBeFalsy();
//         });

//         it('should be true when both board and canvas are initialized', async () => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             expect(service.isReady()).toBeTruthy();
//         });
//     });

//     describe('validateInitialization', () => {
//         it('should throw error if service is not initialized', () => {
//             // On réactive cleanup pour que validateInitialization fonctionne réellement
//             (service.cleanup as jasmine.Spy).and.callThrough();
//             (service as unknown).isInitialized.set(false);
//             expect(() => (service as unknown).validateInitialization()).toThrowError('Canvas has not been initialized');
//         });

//         it('should not throw error if service is initialized', async () => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             expect(() => (service as unknown).validateInitialization()).not.toThrow();
//         });
//     });

//     describe('initializeInteractionCanvas', () => {
//         it('should set correct dimensions and styles on canvas', () => {
//             const canvas = document.createElement('canvas');
//             const mockContext = {} as CanvasRenderingContext2D;

//             // Utiliser jasmine.createSpy directement
//             canvas.getContext = jasmine.createSpy('getContext').and.callFake((contextId) => {
//                 return contextId === STANDARD_CONTEXT_TYPE ? mockContext : null;
//             });

//             (service as unknown).initializeInteractionCanvas(canvas);
//             expect(canvas.width).toBe(CANVAS_DIMENSION_PX);
//             expect(canvas.height).toBe(CANVAS_DIMENSION_PX);
//             expect(canvas.style.zIndex).toBe(LAYER_STACK_ORDER.highlight.toString());
//             expect(canvas.style.pointerEvents).toBe(AUTO_STYLE);
//             expect((service as unknown).interactionCanvas).toBe(canvas);
//         });

//         it('should throw error if context is null', () => {
//             const canvas = document.createElement('canvas');
//             // Utiliser jasmine.createSpy directement
//             canvas.getContext = jasmine.createSpy('getContext').and.returnValue(null);

//             expect(() => (service as unknown).initializeInteractionCanvas(canvas)).toThrowError('Could not get canvas context');
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should call cleanup method', () => {
//             (service.cleanup as jasmine.Spy).calls.reset();
//             service.ngOnDestroy();
//             expect(service.cleanup).toHaveBeenCalled();
//         });
//     });

//     describe('initializeCanvasLayers', () => {
//         it('should initialize all canvas layers with correct parameters', async () => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             expect(tileRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockCanvasLayers.tilesCanvas, LAYER_STACK_ORDER.tile, HIDDEN_STYLE_VALUE);
//             expect(itemRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockCanvasLayers.itemsCanvas, LAYER_STACK_ORDER.item, HIDDEN_STYLE_VALUE);
//             expect(avatarRendererSpy.initializeCanvas).toHaveBeenCalledWith(
//                 mockCanvasLayers.avatarCanvas,
//                 LAYER_STACK_ORDER.avatar,
//                 HIDDEN_STYLE_VALUE,
//             );
//             expect(highlightRendererSpy.initializeCanvas).toHaveBeenCalledWith(
//                 mockCanvasLayers.highlightCanvas,
//                 LAYER_STACK_ORDER.highlight,
//                 HIDDEN_STYLE_VALUE,
//             );
//             expect(pathRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockCanvasLayers.pathCanvas, LAYER_STACK_ORDER.path, HIDDEN_STYLE_VALUE);
//             expect(infoRendererSpy.initializeCanvas).toHaveBeenCalledWith(mockCanvasLayers.infoCanvas, LAYER_STACK_ORDER.info, AUTO_STYLE);
//         });

//         it('should initialize interaction canvas with correct properties', async () => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             expect(mockCanvasLayers.interactionCanvas.width).toBe(CANVAS_DIMENSION_PX);
//             expect(mockCanvasLayers.interactionCanvas.height).toBe(CANVAS_DIMENSION_PX);
//             expect(mockCanvasLayers.interactionCanvas.style.zIndex).toBe(LAYER_STACK_ORDER.highlight.toString());
//             expect(mockCanvasLayers.interactionCanvas.style.pointerEvents).toBe(AUTO_STYLE);
//         });

//         it('should throw error if interaction canvas context cannot be obtained', async () => {
//             // Créer une copie de mockCanvasLayers et remplacer getContext sur interactionCanvas
//             const badLayers: CanvasLayers = { ...mockCanvasLayers };
//             const badCanvas = document.createElement('canvas');

//             // Utiliser jasmine.createSpy directement
//             badCanvas.getContext = jasmine.createSpy('getContext').and.returnValue(null);

//             badLayers.interactionCanvas = badCanvas;
//             let error: Error | null = null;
//             try {
//                 await service.initializeCanvasLayers(badLayers);
//             } catch (e) {
//                 error = e as Error;
//             }
//             expect(error).toBeTruthy();
//             expect(error?.message).toBe('Could not get canvas context');
//         });

//         it('should mark all positions as dirty after initialization', async () => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             expect(boardServiceSpy.markAllPositionsDirty).toHaveBeenCalled();
//             expect(playerServiceSpy.markAllPlayerPositionsDirty).toHaveBeenCalled();
//         });

//         it('should resolve the initialization promise when board state is available', fakeAsync(() => {
//             // Pour ce test, on force getBoardState à retourner null puis boardServiceSpy
//             const mockBoardState = jasmine.createSpyObj('BoardStateService', ['markAllPositionsDirty']);
//             mockBoardState.markAllPositionsDirty.and.returnValue(Promise.resolve());
//             let callCount = 0;
//             tileRendererSpy.getBoardState.and.callFake(() => {
//                 callCount++;
//                 return callCount > 1 ? mockBoardState : null;
//             });
//             let resolved = false;
//             (service as unknown).handleInitializationComplete().then(() => (resolved = true));
//             tick(LONG_TICK_DELAY);
//             expect(resolved).toBeTrue();
//             expect(mockBoardState.markAllPositionsDirty).toHaveBeenCalled();
//         }));

//         it('should set isInitialized signal to true after initialization', async () => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             // Avant initialisation, isInitialized() doit être false
//             expect((service as unknown).isInitialized()).toBeFalse();
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             expect((service as unknown).isInitialized()).toBeTrue();
//         });
//     });

//     describe('getGridIndex', () => {
//         const TEST_X = 100;
//         const TEST_Y = 200;

//         beforeEach(async () => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             await service.initializeCanvasLayers(mockCanvasLayers);
//         });

//         it('should call calculateGridIndex with correct parameters', () => {
//             // Réinitialiser le spy sur calculateGridIndex
//             gridCalculator.calculateGridIndex.calls.reset();
//             const result = service.getGridIndex(TEST_X, TEST_Y);
//             expect(gridCalculator.calculateGridIndex).toHaveBeenCalledWith(TEST_X, TEST_Y, (service as unknown).interactionCanvas, GameSize.Small);
//             expect(result).toEqual({ row: 5, col: 5 });
//         });

//         it('should throw error if canvas is not initialized', () => {
//             (service as unknown).interactionCanvas = null;
//             expect(() => service.getGridIndex(TEST_X, TEST_Y)).toThrowError('Canvas not initialized');
//         });
//     });

//     describe('cleanup', () => {
//         it('should reset initialization state', async () => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             expect(service.isReady()).toBeTruthy();
//             // Réactiver le cleanup réel
//             (service.cleanup as jasmine.Spy).and.callThrough();
//             // Pour éviter que validateInitialization ne lance une erreur, on simule une initialisation correcte
//             spyOn(service as unknown, 'validateInitialization').and.returnValue(true);
//             service.cleanup();
//             expect(service.isReady()).toBeFalsy();
//             expect((service as unknown).interactionCanvas).toBeNull();
//         });

//         it('should throw error if called before initialization', () => {
//             // Réactiver cleanup réel
//             (service.cleanup as jasmine.Spy).and.callThrough();
//             spyOn(service as unknown, 'validateInitialization').and.throwError('Canvas has not been initialized');
//             expect(() => service.cleanup()).toThrowError('Canvas has not been initialized');
//         });
//     });

//     describe('redrawCanvas', () => {
//         it('should mark all positions as dirty', async () => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             await service.initializeCanvasLayers(mockCanvasLayers);
//             await service.redrawCanvas();
//             expect(boardServiceSpy.markAllPositionsDirty).toHaveBeenCalled();
//         });

//         it('should throw error if service is not ready', async () => {
//             spyOn(service, 'isReady').and.returnValue(false);
//             let error: Error | null = null;
//             try {
//                 await service.redrawCanvas();
//             } catch (e) {
//                 error = e as Error;
//             }
//             expect(error).toBeTruthy();
//             expect(error?.message).toBe('Cannot redraw canvas - not fully initialized');
//         });
//     });

//     describe('monitorBoardState', () => {
//         it('should update boardReady signal when board state changes', fakeAsync(() => {
//             // Pour ce test, on simule d'abord board non initialisé
//             boardServiceSpy.isInitialized.and.returnValue(false);
//             (service as unknown).boardReady.set(false);
//             // Déclenchement de l'effet (monitorBoardState a été lancé dans le constructeur)
//             tick(SHORT_TICK_DELAY);
//             expect(service.isReady()).toBeFalse();

//             // Maintenant, simuler board prêt
//             boardServiceSpy.isInitialized.and.returnValue(true);
//             (service as unknown).boardReady.set(true);
//             // On simule une initialisation complète pour que isInitialized() soit true
//             (service as unknown).isInitialized.set(true);
//             tick(SHORT_TICK_DELAY);
//             expect(service.isReady()).toBeTrue();
//         }));

//         it('should trigger redraw when both conditions are met', fakeAsync(() => {
//             tileRendererSpy.getBoardState.and.returnValue(boardServiceSpy);
//             // Initialiser le canvas
//             service.initializeCanvasLayers(mockCanvasLayers);
//             tick(SHORT_TICK_DELAY);
//             boardServiceSpy.markAllPositionsDirty.calls.reset();
//             // On espionne redrawCanvas
//             spyOn(service, 'redrawCanvas').and.callFake(async () => {
//                 boardServiceSpy.markAllPositionsDirty();
//                 return Promise.resolve();
//             });
//             // Forcer les signaux à être vrais
//             (service as unknown).boardReady.set(true);
//             (service as unknown).isInitialized.set(true);
//             tick(SHORT_TICK_DELAY);
//             expect(service.redrawCanvas).toHaveBeenCalled();
//             expect(boardServiceSpy.markAllPositionsDirty).toHaveBeenCalled();
//         }));
//     });

//     describe('handleInitializationComplete', () => {
//         it('should resolve when board state becomes available', fakeAsync(() => {
//             const mockBoardState = jasmine.createSpyObj('BoardStateService', ['markAllPositionsDirty']);
//             mockBoardState.markAllPositionsDirty.and.returnValue(Promise.resolve());
//             let callCount = 0;
//             tileRendererSpy.getBoardState.and.callFake(() => {
//                 callCount++;
//                 return callCount > 1 ? mockBoardState : null;
//             });
//             let resolved = false;
//             (service as unknown).handleInitializationComplete().then(() => (resolved = true));
//             tick(LONG_TICK_DELAY);
//             expect(resolved).toBeTrue();
//             expect(mockBoardState.markAllPositionsDirty).toHaveBeenCalled();
//             expect(playerServiceSpy.markAllPlayerPositionsDirty).toHaveBeenCalled();
//         }));
//     });
// });
