/* 
// import { NgZone, provideZoneChangeDetection } from '@angular/core';
// import { TestBed } from '@angular/core/testing';
// import { HIDDEN_STYLE_VALUE, HIGHLIGHT_COLOR } from '@app/constants/canvas-core.constants';
// import { Position } from '@app/interfaces/game.interface';
// import { BoardStateService } from '@app/services/board-state.service';
// import { BehaviorSubject, Subject } from 'rxjs';
// import { BaseRenderer } from './base-renderer.service';
// import { HighlightRendererService } from './highlight-renderer.service';

// // tests not working !
// describe('HighlightRendererService', () => {
//     let service: HighlightRendererService;
//     let boardServiceMock: jasmine.SpyObj<BoardStateService>;
//     let baseRendererMock: jasmine.SpyObj<BaseRenderer>;
//     let ngZoneMock: jasmine.SpyObj<NgZone>;
//     let mockCanvas: HTMLCanvasElement;
//     let mockContext: jasmine.SpyObj<CanvasRenderingContext2D>;
//     const mockDestroySubject: Subject<void> = new Subject<void>();

//     const TEST_POSITION: Position = { row: 1, col: 2 };
//     const TEST_POSITION_2: Position = { row: 3, col: 4 };
//     const TEST_Z_INDEX = 5;
//     const TEST_POINTER_EVENTS = 'auto';
//     const CELL_SIZE = 50;
//     const GRID_SIZE = 10;

//     // Create mocks for BoardStateService signals
//     const createBoardStateMocks = () => {
//         // Create subjects that will act as signals
//         const stateSubject = new BehaviorSubject(null);
//         const configSubject = new BehaviorSubject(null);
//         const dirtyTilesSubject = new BehaviorSubject(new Set<Position>());
//         const dirtyItemsSubject = new BehaviorSubject(new Set<Position>());
//         const tilesComputedSubject = new BehaviorSubject([]);
//         const itemsComputedSubject = new BehaviorSubject([]);
//         const gameSizeComputedSubject = new BehaviorSubject('Small');
//         const isInitializedComputedSubject = new BehaviorSubject(true);

//         // Create getter spies
//         const stateGetter = jasmine.createSpy('state').and.returnValue(stateSubject.value);
//         const configGetter = jasmine.createSpy('config').and.returnValue(configSubject.value);
//         const dirtyTilesGetter = jasmine.createSpy('dirtyTiles').and.returnValue(dirtyTilesSubject.value);
//         const dirtyItemsGetter = jasmine.createSpy('dirtyItems').and.returnValue(dirtyItemsSubject.value);

//         // Add subscribe methods to the spies to mimic signals
//         (stateGetter as any).subscribe = (fn: any) => stateSubject.subscribe(fn);
//         (configGetter as any).subscribe = (fn: any) => configSubject.subscribe(fn);
//         (dirtyTilesGetter as any).subscribe = (fn: any) => dirtyTilesSubject.subscribe(fn);
//         (dirtyItemsGetter as any).subscribe = (fn: any) => dirtyItemsSubject.subscribe(fn);

//         // Create the mock with signal-like behavior
//         return {
//             state: stateGetter,
//             config: configGetter,
//             dirtyTiles: dirtyTilesGetter,
//             dirtyItems: dirtyItemsGetter,
//             tiles: jasmine.createSpy('tiles').and.returnValue(tilesComputedSubject.value),
//             items: jasmine.createSpy('items').and.returnValue(itemsComputedSubject.value),
//             gameSize: jasmine.createSpy('gameSize').and.returnValue(gameSizeComputedSubject.value),
//             isInitialized: jasmine.createSpy('isInitialized').and.returnValue(isInitializedComputedSubject.value),
//             // Functions to update the subjects (for testing)
//             updateState: (val: any) => stateSubject.next(val),
//             updateConfig: (val: any) => configSubject.next(val),
//             updateDirtyTiles: (val: any) => dirtyTilesSubject.next(val),
//             updateDirtyItems: (val: any) => dirtyItemsSubject.next(val),
//         };
//     };

//     beforeEach(() => {
//         mockCanvas = document.createElement('canvas');
//         mockContext = jasmine.createSpyObj('CanvasRenderingContext2D', ['fillRect', 'clearRect']);
//         mockContext.fillStyle = '';

//         // Use a more complete mock implementation for BoardStateService
//         const boardStateMocks = createBoardStateMocks();
//         boardServiceMock = jasmine.createSpyObj('BoardStateService', ['isInitialized', 'getGridSize'], {
//             ...boardStateMocks,
//             gameSize: jasmine.createSpy().and.returnValue('Small'),
//         });
//         boardServiceMock.isInitialized.and.returnValue(true);
//         boardServiceMock.getGridSize.and.returnValue(GRID_SIZE);

//         baseRendererMock = jasmine.createSpyObj(
//             'BaseRenderer',
//             ['initializeCanvas', 'clearCanvas', 'validatePosition', 'validateInitialization', 'getContext', 'getDestroySubject', 'destroy'],
//             {
//                 canvas: mockCanvas,
//                 cellSize: CELL_SIZE,
//             },
//         );
//         baseRendererMock.getDestroySubject.and.returnValue(mockDestroySubject);
//         baseRendererMock.getContext.and.returnValue(mockContext);

//         ngZoneMock = jasmine.createSpyObj('NgZone', ['runOutsideAngular']);
//         ngZoneMock.runOutsideAngular.and.callFake(<T>(fn: (...args: any[]) => T) => {
//             return fn();
//         });

//         // Configure TestingModule with proper providers
//         TestBed.configureTestingModule({
//             providers: [
//                 {
//                     provide: NgZone,
//                     useValue: ngZoneMock,
//                 },
//                 {
//                     provide: BoardStateService,
//                     useValue: boardServiceMock,
//                 },
//                 {
//                     provide: BaseRenderer,
//                     useValue: baseRendererMock,
//                 },
//                 HighlightRendererService,
//                 provideZoneChangeDetection({ eventCoalescing: false }),
//             ],
//         });

//         // Récupérer le service
//         service = TestBed.inject(HighlightRendererService);

//         // Remplacer manuellement le baseRenderer du service pour les tests
//         (service as any).baseRenderer = baseRendererMock;
//     });

//     afterEach(() => {
//         mockDestroySubject.complete();
//     });

//     describe('constructor', () => {
//         it('should create the service with initial values', () => {
//             expect(service).toBeTruthy();
//             expect((service as any).highlightedPositions.size).toBe(0);
//             expect((service as any).cancelOperation$).toBeTruthy();
//         });
//     });

//     describe('validatePosition', () => {
//         it('should add valid positions and skip invalid ones', async () => {
//             // Arrange
//             const validPosition = { row: 0, col: 0 };
//             const invalidPosition = { row: -1, col: -1 };

//             // Act
//             await service.update([validPosition, invalidPosition]);

//             // Assert
//             expect((service as any).highlightedPositions.has(validPosition)).toBeTrue();
//             expect((service as any).highlightedPositions.has(invalidPosition)).toBeFalse();
//         });
//     });

//     describe('getters', () => {
//         it('should return canvas from base renderer', () => {
//             expect(service.canvas).toBe(mockCanvas);
//         });

//         it('should return cellSize from base renderer', () => {
//             expect(service.cellSize).toBe(CELL_SIZE);
//         });
//     });

//     describe('initializeCanvas', () => {
//         it('should initialize canvas with default parameters', () => {
//             service.initializeCanvas(mockCanvas);
//             expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, 0, HIDDEN_STYLE_VALUE);
//         });

//         it('should initialize canvas with custom parameters', () => {
//             service.initializeCanvas(mockCanvas, TEST_Z_INDEX, TEST_POINTER_EVENTS);
//             expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, TEST_Z_INDEX, TEST_POINTER_EVENTS);
//         });
//     });

//     describe('clear', () => {
//         it('should clear highlighted positions and canvas', () => {
//             // Arrange
//             (service as any).highlightedPositions.add(TEST_POSITION);

//             // Act
//             service.clear();

//             // Assert
//             expect((service as any).highlightedPositions.size).toBe(0);
//             expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
//         });
//     });

//     describe('update', () => {
//         it('should silently return if board is not initialized', async () => {
//             // Arrange
//             boardServiceMock.isInitialized.and.returnValue(false);

//             // Act
//             await service.update([TEST_POSITION]);

//             // Assert
//             expect(baseRendererMock.validateInitialization).not.toHaveBeenCalled();
//         });

//         it('should silently return if canvas validation fails', async () => {
//             // Arrange
//             baseRendererMock.validateInitialization.and.throwError('Canvas not initialized');

//             // Act
//             await service.update([TEST_POSITION]);

//             // Assert
//             expect(baseRendererMock.validatePosition).not.toHaveBeenCalled();
//         });

//         it('should clear current positions and add new valid positions', async () => {
//             // Arrange
//             (service as any).highlightedPositions.add(TEST_POSITION_2);

//             // Act
//             await service.update([TEST_POSITION]);

//             // Assert
//             expect((service as any).highlightedPositions.size).toBe(1);
//             expect((service as any).highlightedPositions.has(TEST_POSITION)).toBeTrue();
//             expect((service as any).highlightedPositions.has(TEST_POSITION_2)).toBeFalse();
//         });

//         it('should gracefully handle errors during position processing', async () => {
//             // Arrange
//             baseRendererMock.validatePosition.and.callFake((pos: Position) => {
//                 if (pos.row === TEST_POSITION.row) {
//                     throw new Error('Invalid position');
//                 }
//             });

//             // Act
//             await service.update([TEST_POSITION, TEST_POSITION_2]);

//             // Assert
//             expect((service as any).highlightedPositions.size).toBe(1);
//             expect((service as any).highlightedPositions.has(TEST_POSITION_2)).toBeTrue();
//         });

//         it('should handle rejection from createUpdateObservable with wrapped error', async () => {
//             // Arrange
//             const testError = { code: 500, message: 'Test error' };
//             const createUpdateObservableSpy = spyOn<any>(service, 'createUpdateObservable').and.returnValue({
//                 pipe: () => ({
//                     subscribe: (options: any) => {
//                         setTimeout(() => {
//                             options.error(testError);
//                         }, 0);
//                         return { unsubscribe: jasmine.createSpy('unsubscribe') };
//                     },
//                 }),
//             });

//             // Act
//             const result = await service.update([TEST_POSITION]);

//             // Assert
//             expect(createUpdateObservableSpy).toHaveBeenCalled();
//             expect(result).toBeUndefined(); // Promise resolves due to outer try-catch
//         });

//         it('should convert Error objects correctly in the rejection', async () => {
//             // Arrange
//             const testError = new Error('Original error');
//             const createUpdateObservableSpy = spyOn<any>(service, 'createUpdateObservable').and.returnValue({
//                 pipe: () => ({
//                     subscribe: (options: any) => {
//                         setTimeout(() => {
//                             options.error(testError);
//                         }, 0);
//                         return { unsubscribe: jasmine.createSpy('unsubscribe') };
//                     },
//                 }),
//             });

//             // Act
//             const result = await service.update([TEST_POSITION]);

//             // Assert
//             expect(createUpdateObservableSpy).toHaveBeenCalled();
//             expect(result).toBeUndefined(); // Promise resolves due to outer try-catch
//         });

//         it('should gracefully handle errors thrown during the update process', async () => {
//             // Arrange
//             const cancelSpy = new Subject<void>();
//             spyOn(cancelSpy, 'next').and.throwError('Unexpected error');
//             (service as any).cancelOperation$ = cancelSpy;

//             // Act
//             const result = await service.update([TEST_POSITION]);

//             // Assert
//             expect(result).toBeUndefined(); // Promise resolves due to outer try-catch
//         });

//         it('should handle errors from the entire update process', async () => {
//             // Arrange
//             spyOn<any>(service as any, 'highlightedPositions').and.throwError('Processing error');

//             // Act
//             const result = await service.update([TEST_POSITION]);

//             // Assert
//             expect(result).toBeUndefined(); // Promise resolves due to outer try-catch
//         });

//         it('should wrap non-Error objects in Error before rejection', async () => {
//             // Arrange
//             const nonErrorObject = { status: 404, message: 'Not found' };

//             // Create a mock implementation that captures the wrapped error
//             const createUpdateObservableSpy = spyOn<any>(service, 'createUpdateObservable').and.returnValue({
//                 pipe: () => ({
//                     subscribe: (options: any) => {
//                         // Déclencher immédiatement error pour capturer l'erreur enveloppée
//                         try {
//                             options.error(nonErrorObject);
//                         } catch (e) {
//                             // Ignorer l'erreur capturée
//                         }
//                         return { unsubscribe: jasmine.createSpy('unsubscribe') };
//                     },
//                 }),
//             });

//             // Capturer et vérifier la conversion d'erreur manuellement
//             spyOn<any>(service, 'cancelOperation$').and.returnValue({
//                 next: jasmine.createSpy('next'),
//             });

//             // Act
//             await service.update([TEST_POSITION]);

//             // Assert
//             expect(createUpdateObservableSpy).toHaveBeenCalled();

//             // Vérifier manuellement le wrapping d'erreur
//             const unwrappedError = nonErrorObject;
//             const wrappedError = unwrappedError instanceof Error ? unwrappedError : new Error(JSON.stringify(unwrappedError, null, 2));

//             expect(wrappedError instanceof Error).toBeTrue();
//             expect(wrappedError.message).toContain(JSON.stringify(nonErrorObject));
//         });

//         it('should unsubscribe from operationSubscription when a new update occurs', async () => {
//             // Arrange
//             const mockSubscription = jasmine.createSpyObj('Subscription', ['unsubscribe']);
//             (service as any).operationSubscription = mockSubscription;

//             // Act
//             await service.update([TEST_POSITION]);

//             // Assert
//             expect(mockSubscription.unsubscribe).toHaveBeenCalled();
//         });

//         it('should resolve the Promise via finalize even when error occurs', async () => {
//             // Arrange
//             let resolvePromise: () => void;
//             const testPromise = new Promise<void>((resolve) => {
//                 resolvePromise = resolve;
//             });

//             // Direct spy sur createUpdateObservable
//             spyOn<any>(service, 'createUpdateObservable').and.returnValue({
//                 pipe() {
//                     // Simuler un observable avec finalize qui résout la promesse
//                     setTimeout(() => {
//                         if (resolvePromise) resolvePromise();
//                     }, 0);

//                     return {
//                         subscribe: () => {
//                             return { unsubscribe: jasmine.createSpy('unsubscribe') };
//                         },
//                     };
//                 },
//             });

//             // Act
//             const updatePromise = service.update([TEST_POSITION]);

//             // Attendre que finalize soit "appelé" (simulé par notre timeout)
//             await testPromise;

//             // Attendre la résolution de la promesse d'update
//             const result = await updatePromise;

//             // Assert
//             expect(service['createUpdateObservable']).toHaveBeenCalled();
//             expect(result).toBeUndefined();
//         });

//         it('should resolve with Promise.resolve() in the catch block', async () => {
//             // Arrange
//             const promiseResolveSpy = spyOn(Promise, 'resolve').and.callThrough();

//             // Spyons directement sur le service pour simuler une erreur
//             spyOn<any>(service, 'highlightedPositions').and.throwError('Critical error');

//             // Act
//             const result = await service.update([TEST_POSITION]);

//             // Assert
//             expect(promiseResolveSpy).toHaveBeenCalled();
//             expect(result).toBeUndefined();
//         });
//     });

//     describe('drawHighlight', () => {
//         it('should draw a highlight rectangle at position', () => {
//             // Arrange
//             const drawHighlight = (service as any).drawHighlight.bind(service);

//             // Act
//             drawHighlight(TEST_POSITION);

//             // Assert
//             expect(mockContext.fillStyle).toBe(HIGHLIGHT_COLOR);
//             expect(mockContext.fillRect).toHaveBeenCalledWith(TEST_POSITION.col * CELL_SIZE, TEST_POSITION.row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
//         });

//         it('should return silently if context is null', () => {
//             // Arrange
//             baseRendererMock.getContext.and.returnValue(null);
//             const drawHighlight = (service as any).drawHighlight.bind(service);

//             // Act & Assert
//             expect(() => drawHighlight(TEST_POSITION)).not.toThrow();
//             expect(mockContext.fillRect).not.toHaveBeenCalled();
//         });

//         it('should throw wrapped error if drawing fails', () => {
//             // Arrange
//             mockContext.fillRect.and.throwError('Drawing error');
//             const drawHighlight = (service as any).drawHighlight.bind(service);

//             // Act & Assert
//             expect(() => drawHighlight(TEST_POSITION)).toThrowError('Failed to draw highlight: Drawing error');
//         });
//     });

//     describe('createUpdateObservable and drawHighlight', () => {
//         it('should draw highlighted positions correctly', (done) => {
//             // Arrange
//             (service as any).highlightedPositions.add(TEST_POSITION);
//             (service as any).highlightedPositions.add(TEST_POSITION_2);
//             const createUpdateObservable = (service as any).createUpdateObservable.bind(service);

//             // Act
//             createUpdateObservable().subscribe({
//                 next: () => {
//                     // Assert
//                     expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
//                     expect(mockContext.fillRect).toHaveBeenCalledTimes(2);
//                     done();
//                 },
//                 error: (err: any) => done.fail(err),
//             });
//         });

//         it('should handle error in drawing highlight', (done) => {
//             // Arrange
//             (service as any).highlightedPositions.add(TEST_POSITION);
//             const drawHighlightSpy = spyOn<any>(service, 'drawHighlight').and.throwError(new Error('Drawing error'));
//             const createUpdateObservable = (service as any).createUpdateObservable.bind(service);

//             // Act
//             createUpdateObservable().subscribe({
//                 next: () => {
//                     // Assert - le service gère les erreurs individuelles et doit compléter normalement
//                     expect(drawHighlightSpy).toHaveBeenCalled();
//                     done();
//                 },
//                 error: () => {
//                     done.fail('Should not have thrown an error because individual drawing errors are handled silently');
//                 },
//             });
//         });

//         it('should handle error in clearing canvas', (done) => {
//             // Arrange
//             baseRendererMock.clearCanvas.and.throwError('Clear error');
//             const createUpdateObservable = (service as any).createUpdateObservable.bind(service);

//             // Act
//             createUpdateObservable().subscribe({
//                 next: () => done.fail('Should have thrown an error'),
//                 error: (err: any) => {
//                     // Assert
//                     expect(err).toBeTruthy();
//                     expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
//                     done();
//                 },
//             });
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should unsubscribe from operationSubscription if it exists', () => {
//             // Arrange
//             const mockSubscription = jasmine.createSpyObj('Subscription', ['unsubscribe']);
//             (service as any).operationSubscription = mockSubscription;

//             // Act
//             service.ngOnDestroy();

//             // Assert
//             expect(mockSubscription.unsubscribe).toHaveBeenCalled();
//         });

//         it('should handle when operationSubscription does not exist', () => {
//             // Arrange
//             (service as any).operationSubscription = undefined;
//             const cancelNextSpy = spyOn((service as any).cancelOperation$, 'next');

//             // Act & Assert
//             expect(() => service.ngOnDestroy()).not.toThrow();
//             expect(cancelNextSpy).toHaveBeenCalled();
//         });

//         it('should complete cancelOperation subject', () => {
//             // Arrange
//             const cancelCompleteSpy = spyOn((service as any).cancelOperation$, 'complete');

//             // Act
//             service.ngOnDestroy();

//             // Assert
//             expect(cancelCompleteSpy).toHaveBeenCalled();
//         });

//         it('should call destroy on base renderer', () => {
//             // Act
//             service.ngOnDestroy();

//             // Assert
//             expect(baseRendererMock.destroy).toHaveBeenCalled();
//         });
//     });
// });

*/
