// import { DestroyRef, Injector } from '@angular/core';
// import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
// import { TestBed } from '@angular/core/testing';
// import { PlayerMovementState } from '@app/enums/game.enum';
// import { DebugModeStateService } from '@app/services/debug-mode-state.service';
// import { GameCanvasControllerService } from '@app/services/game-canvas-controller.service';
// import { GameStateSocketService } from '@app/services/game-state-socket.service';
// import { PlayerSocketService } from '@app/services/player-socket.service';
// import { CurrentPlayerChangedEventDto, GameInitializationResponseDto } from '@common/dto/game-event.dto';
// import { MovementCompletionDto } from '@common/dto/player-event.dto';
// import { Observable, of, Subject } from 'rxjs';
// import { GameInitializationSocketService } from './game-initialization-socket.service';
// import { GameStateService } from './game-state.service';
// import { HighlightRendererService } from './highlight-renderer.service';
// import { PossibleMovesHighlightService } from './possible-moves-highlight.service';

// describe('PossibleMovesHighlightService', () => {
//     let service: PossibleMovesHighlightService;
//     let destroyRef: jasmine.SpyObj<DestroyRef>;
//     let gameState: jasmine.SpyObj<GameStateService>;
//     let canvasController: jasmine.SpyObj<GameCanvasControllerService>;
//     let playerSocket: jasmine.SpyObj<PlayerSocketService>;
//     let gameStateSocket: jasmine.SpyObj<GameStateSocketService>;
//     let highlightRenderer: jasmine.SpyObj<HighlightRendererService>;
//     let gameInitSocket: jasmine.SpyObj<GameInitializationSocketService>;
//     let debugModeService: jasmine.SpyObj<DebugModeStateService>;
//     let injector: jasmine.SpyObj<Injector>;

//     // Subjects to simulate signal values changing
//     let isMyTurnSubject: Subject<boolean>;
//     let movementStateSubject: Subject<PlayerMovementState>;
//     let debugModeSubject: Subject<boolean>;

//     // Event subjects
//     let currentPlayerChangedSubject: Subject<CurrentPlayerChangedEventDto>;
//     let movementCompletionSubject: Subject<MovementCompletionDto>;
//     let gameInitializedSubject: Subject<GameInitializationResponseDto>;

//     beforeEach(() => {
//         destroyRef = jasmine.createSpyObj('DestroyRef', ['onDestroy']);

//         // Create subjects to simulate signal changes
//         isMyTurnSubject = new Subject<boolean>();
//         movementStateSubject = new Subject<PlayerMovementState>();
//         debugModeSubject = new Subject<boolean>();

//         // Create subjects for events
//         currentPlayerChangedSubject = new Subject<CurrentPlayerChangedEventDto>();
//         movementCompletionSubject = new Subject<MovementCompletionDto>();
//         gameInitializedSubject = new Subject<GameInitializationResponseDto>();

//         // Create spy objects for all dependencies
//         gameState = jasmine.createSpyObj('GameStateService', ['isMyTurn', 'myPlayerId']);
//         canvasController = jasmine.createSpyObj('GameCanvasControllerService', ['movementState', 'validatePosition']);
//         playerSocket = jasmine.createSpyObj('PlayerSocketService', ['onMovementComplete']);
//         gameStateSocket = jasmine.createSpyObj('GameStateSocketService', ['onCurrentPlayerChanged']);
//         highlightRenderer = jasmine.createSpyObj('HighlightRendererService', ['clear', 'update']);
//         gameInitSocket = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);
//         debugModeService = jasmine.createSpyObj('DebugModeStateService', ['isDebugModeEnabled']);
//         injector = jasmine.createSpyObj('Injector', ['get']);

//         // Setup the spies
//         gameState.myPlayerId.and.returnValue('player1');

//         // Mock movement state - cast to unknown first to avoid type checking
//         const mockNoneState = {} as unknown as PlayerMovementState;
//         const mockMovingState = {} as unknown as PlayerMovementState;

//         // Set initial state
//         canvasController.movementState.and.returnValue(mockNoneState);
//         gameState.isMyTurn.and.returnValue(false);

//         // Setup event observables
//         gameStateSocket.onCurrentPlayerChanged.and.returnValue(currentPlayerChangedSubject.asObservable());
//         playerSocket.onMovementComplete.and.returnValue(movementCompletionSubject.asObservable());
//         gameInitSocket.onGameInitialized.and.returnValue(gameInitializedSubject.asObservable());

//         // Mock toObservable to return our subjects
//         spyOn(Object.getPrototypeOf(toObservable), 'call').and.callFake((signal, options) => {
//             if (signal === gameState.isMyTurn) {
//                 return isMyTurnSubject.asObservable();
//             } else if (signal === canvasController.movementState) {
//                 return movementStateSubject.asObservable();
//             } else if (signal === debugModeService.isDebugModeEnabled) {
//                 return debugModeSubject.asObservable();
//             }
//             return of(undefined);
//         });

//         // Mock takeUntilDestroyed to pass through the observable
//         spyOn(Object.getPrototypeOf(takeUntilDestroyed), 'call').and.callFake((destroyRef) => {
//             return <T>(source: Observable<T>): Observable<T> => source;
//         });

//         TestBed.configureTestingModule({
//             providers: [
//                 PossibleMovesHighlightService,
//                 { provide: DestroyRef, useValue: destroyRef },
//                 { provide: GameStateService, useValue: gameState },
//                 { provide: GameCanvasControllerService, useValue: canvasController },
//                 { provide: PlayerSocketService, useValue: playerSocket },
//                 { provide: GameStateSocketService, useValue: gameStateSocket },
//                 { provide: HighlightRendererService, useValue: highlightRenderer },
//                 { provide: GameInitializationSocketService, useValue: gameInitSocket },
//                 { provide: DebugModeStateService, useValue: debugModeService },
//                 { provide: Injector, useValue: injector },
//             ],
//         });

//         service = TestBed.inject(PossibleMovesHighlightService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('initialize', () => {
//         it('should set up all listeners', () => {
//             // Spy on all setup methods
//             spyOn<any>(service, 'setupTurnChangeListener');
//             spyOn<any>(service, 'setupMovementStateListener');
//             spyOn<any>(service, 'setupCurrentPlayerChangedListener');
//             spyOn<any>(service, 'setupMovementCompletionListener');
//             spyOn<any>(service, 'setupGameInitializationListener');
//             spyOn<any>(service, 'setupDebugModeListener');

//             service.initialize();

//             // Verify all setup methods were called
//             expect(service['setupTurnChangeListener']).toHaveBeenCalled();
//             expect(service['setupMovementStateListener']).toHaveBeenCalled();
//             expect(service['setupCurrentPlayerChangedListener']).toHaveBeenCalled();
//             expect(service['setupMovementCompletionListener']).toHaveBeenCalled();
//             expect(service['setupGameInitializationListener']).toHaveBeenCalled();
//             expect(service['setupDebugModeListener']).toHaveBeenCalled();
//             expect(canvasController.validatePosition).toBeDefined();
//         });
//     });

//     describe('isValidPosition', () => {
//         it('should return true for a valid position', () => {
//             // Setup test data
//             service['latestPositions'] = [
//                 { row: 1, col: 1 },
//                 { row: 2, col: 2 },
//             ];

//             // Test with valid position
//             const result = service.isValidPosition({ row: 1, col: 1 });
//             expect(result).toBeTrue();
//         });

//         it('should return false for an invalid position', () => {
//             // Setup test data
//             service['latestPositions'] = [
//                 { row: 1, col: 1 },
//                 { row: 2, col: 2 },
//             ];

//             // Test with invalid position
//             const result = service.isValidPosition({ row: 3, col: 3 });
//             expect(result).toBeFalse();
//         });
//     });

//     describe('debug mode listener', () => {
//         beforeEach(() => {
//             service.initialize();
//         });

//         it('should clear highlights when debug mode is enabled', () => {
//             // Trigger debug mode enabled
//             debugModeSubject.next(true);

//             expect(service['isDebugModeEnabled']).toBeTrue();
//             expect(highlightRenderer.clear).toHaveBeenCalled();
//         });

//         it('should update highlights when debug mode is disabled and conditions are met', () => {
//             // Setup
//             service['latestPositions'] = [{ row: 1, col: 1 }];
//             gameState.isMyTurn.and.returnValue(true);
//             canvasController.movementState.and.returnValue({} as unknown as PlayerMovementState);

//             // Trigger debug mode disabled
//             debugModeSubject.next(false);

//             expect(service['isDebugModeEnabled']).toBeFalse();
//             expect(highlightRenderer.update).toHaveBeenCalledWith(service['latestPositions']);
//         });

//         it('should not update highlights when debug mode is disabled but conditions are not met', () => {
//             // Setup
//             service['latestPositions'] = [];
//             gameState.isMyTurn.and.returnValue(false);

//             // Trigger debug mode disabled
//             debugModeSubject.next(false);

//             expect(highlightRenderer.update).not.toHaveBeenCalled();
//         });
//     });

//     describe('turn change listener', () => {
//         beforeEach(() => {
//             service.initialize();
//             service['latestPositions'] = [{ row: 1, col: 1 }];
//         });

//         it('should clear highlights and reset positions when it is not my turn', () => {
//             // Trigger not my turn
//             isMyTurnSubject.next(false);

//             expect(highlightRenderer.clear).toHaveBeenCalled();
//             expect(service['latestPositions']).toEqual([]);
//         });

//         it('should not clear highlights when it is my turn', () => {
//             // Reset the call count
//             highlightRenderer.clear.calls.reset();

//             // Trigger my turn
//             isMyTurnSubject.next(true);

//             expect(highlightRenderer.clear).not.toHaveBeenCalled();
//         });
//     });

//     describe('movement state listener', () => {
//         let mockMovingState: PlayerMovementState;
//         let mockNoneState: PlayerMovementState;

//         beforeEach(() => {
//             service.initialize();
//             mockMovingState = {} as unknown as PlayerMovementState;
//             mockNoneState = {} as unknown as PlayerMovementState;

//             // Mock specific PlayerMovementState values for Moving and None
//             spyOn(PlayerMovementState, 'Moving').and.returnValue(mockMovingState);
//             (PlayerMovementState as any).None = mockNoneState;
//         });

//         it('should clear highlights when movement state is Moving', () => {
//             // Trigger Moving state
//             movementStateSubject.next(mockMovingState);

//             expect(highlightRenderer.clear).toHaveBeenCalled();
//         });

//         it('should not clear highlights when movement state is not Moving', () => {
//             // Reset call counter
//             highlightRenderer.clear.calls.reset();

//             // Trigger non-Moving state
//             movementStateSubject.next(mockNoneState);

//             expect(highlightRenderer.clear).not.toHaveBeenCalled();
//         });
//     });

//     describe('current player changed listener', () => {
//         beforeEach(() => {
//             service.initialize();
//             // Spy on private method
//             spyOn<any>(service, 'processAndDisplayMoves');
//         });

//         it('should process and display moves when not in Moving state', () => {
//             // Setup - mock non-moving state
//             canvasController.movementState.and.returnValue({} as unknown as PlayerMovementState);

//             // Trigger event
//             const mockEvent: CurrentPlayerChangedEventDto = {
//                 channelId: 'channel1',
//                 playerId: 'player1',
//                 possiblePositions: [{ row: 1, col: 1 }],
//             };
//             currentPlayerChangedSubject.next(mockEvent);

//             expect(service['processAndDisplayMoves']).toHaveBeenCalledWith(mockEvent.possiblePositions);
//         });

//         it('should not process moves when in Moving state', () => {
//             // Setup - mock moving state
//             const mockMovingState = {} as unknown as PlayerMovementState;
//             spyOn(PlayerMovementState, 'Moving').and.returnValue(mockMovingState);
//             canvasController.movementState.and.returnValue(mockMovingState);

//             // Trigger event
//             const mockEvent: CurrentPlayerChangedEventDto = {
//                 channelId: 'channel1',
//                 playerId: 'player1',
//                 possiblePositions: [{ row: 1, col: 1 }],
//             };
//             currentPlayerChangedSubject.next(mockEvent);

//             expect(service['processAndDisplayMoves']).not.toHaveBeenCalled();
//         });
//     });

//     describe('movement completion listener', () => {
//         beforeEach(() => {
//             service.initialize();
//             // Spy on private method
//             spyOn<any>(service, 'processAndDisplayMoves');
//         });

//         it('should process and display moves when not in Moving state', () => {
//             // Setup - mock non-moving state
//             canvasController.movementState.and.returnValue({} as unknown as PlayerMovementState);

//             // Trigger event
//             const mockEvent: MovementCompletionDto = {
//                 possiblePositions: [{ row: 1, col: 1 }],
//             } as MovementCompletionDto;
//             movementCompletionSubject.next(mockEvent);

//             expect(service['processAndDisplayMoves']).toHaveBeenCalledWith(mockEvent.possiblePositions);
//         });

//         it('should not process moves when in Moving state', () => {
//             // Setup - mock moving state
//             const mockMovingState = {} as unknown as PlayerMovementState;
//             spyOn(PlayerMovementState, 'Moving').and.returnValue(mockMovingState);
//             canvasController.movementState.and.returnValue(mockMovingState);

//             // Trigger event
//             const mockEvent: MovementCompletionDto = {
//                 possiblePositions: [{ row: 1, col: 1 }],
//             } as MovementCompletionDto;
//             movementCompletionSubject.next(mockEvent);

//             expect(service['processAndDisplayMoves']).not.toHaveBeenCalled();
//         });
//     });

//     describe('game initialization listener', () => {
//         beforeEach(() => {
//             service.initialize();
//             // Spy on private method
//             spyOn<any>(service, 'processAndDisplayMoves');
//         });

//         it('should process moves when it is my turn and not in Moving state', () => {
//             // Setup
//             canvasController.movementState.and.returnValue({} as unknown as PlayerMovementState);
//             gameState.myPlayerId.and.returnValue('player1');

//             // Trigger successful initialization
//             const response: GameInitializationResponseDto = {
//                 success: true,
//                 liveSession: {
//                     state: {
//                         currentTurnPlayerId: 'player1',
//                         possiblePositions: [{ row: 1, col: 1 }],
//                     },
//                 },
//             } as GameInitializationResponseDto;

//             gameInitializedSubject.next(response);

//             // Use non-null assertion since we know the structure in tests
//             expect(service['processAndDisplayMoves']).toHaveBeenCalledWith(response.liveSession!.state.possiblePositions);
//         });

//         it('should not process moves when it is not my turn', () => {
//             // Setup
//             canvasController.movementState.and.returnValue({} as unknown as PlayerMovementState);
//             gameState.myPlayerId.and.returnValue('player1');

//             // Trigger initialization with different player
//             const response: GameInitializationResponseDto = {
//                 success: true,
//                 liveSession: {
//                     state: {
//                         currentTurnPlayerId: 'player2',
//                         possiblePositions: [{ row: 1, col: 1 }],
//                     },
//                 },
//             } as GameInitializationResponseDto;

//             gameInitializedSubject.next(response);

//             expect(service['processAndDisplayMoves']).not.toHaveBeenCalled();
//         });

//         it('should not process moves when initialization is not successful', () => {
//             // Trigger unsuccessful initialization
//             gameInitializedSubject.next({ success: false } as GameInitializationResponseDto);

//             expect(service['processAndDisplayMoves']).not.toHaveBeenCalled();
//         });
//     });

//     describe('processAndDisplayMoves', () => {
//         it('should update latestPositions and call highlightRenderer when not in debug mode', () => {
//             // Setup
//             service['isDebugModeEnabled'] = false;
//             const possiblePositions = [
//                 { row: 1, col: 1 },
//                 { row: 2, col: 2 },
//             ];

//             // Call the method directly
//             service['processAndDisplayMoves'](possiblePositions);

//             expect(service['latestPositions']).toEqual(possiblePositions);
//             expect(highlightRenderer.update).toHaveBeenCalledWith(possiblePositions);
//         });

//         it('should update latestPositions but not call highlightRenderer when in debug mode', () => {
//             // Setup
//             service['isDebugModeEnabled'] = true;
//             const possiblePositions = [
//                 { row: 1, col: 1 },
//                 { row: 2, col: 2 },
//             ];

//             // Call the method directly
//             service['processAndDisplayMoves'](possiblePositions);

//             expect(service['latestPositions']).toEqual(possiblePositions);
//             expect(highlightRenderer.update).not.toHaveBeenCalled();
//         });

//         it('should not update anything when positions array is empty', () => {
//             // Setup
//             service['latestPositions'] = [];

//             // Call the method directly
//             service['processAndDisplayMoves']([]);

//             expect(service['latestPositions']).toEqual([]);
//             expect(highlightRenderer.update).not.toHaveBeenCalled();
//         });

//         it('should not update anything when positions array is null/undefined', () => {
//             // Setup
//             service['latestPositions'] = [];

//             // Call the method directly
//             service['processAndDisplayMoves'](null as any);

//             expect(service['latestPositions']).toEqual([]);
//             expect(highlightRenderer.update).not.toHaveBeenCalled();
//         });
//     });

//     describe('clearHighlights', () => {
//         it('should call clear on highlightRenderer', () => {
//             service['clearHighlights']();
//             expect(highlightRenderer.clear).toHaveBeenCalled();
//         });
//     });
// });
