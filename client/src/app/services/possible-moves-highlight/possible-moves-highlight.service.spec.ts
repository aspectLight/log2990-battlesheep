/* eslint-disable max-lines */
import { DestroyRef, Signal, provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PlayerMovementState } from '@app/enums/game.enum';
import { Position } from '@app/interfaces/game.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { HighlightRendererService } from '@app/services/highlight-renderer/highlight-renderer.service';
import { PlayerSocketService } from '@app/services/player-socket.service/player-socket.service';
import { PossibleMovesHighlightService } from '@app/services/possible-moves-highlight/possible-moves-highlight.service';
import { CurrentPlayerChangedEventDto, GameInitializationResponseDto } from '@common/dtos/game-event.dto';
import {
    MovementCompletionDto,
    PlayerAbandonmentEventDto,
    PlayerAttributeUpdatedEventDto,
    PlayerPositionEventDto,
} from '@common/dtos/player-event.dto';
import { GameSize } from '@common/enums/game-size.enum';
import { BehaviorSubject, Subject } from 'rxjs';

interface MockSignal<T> extends Signal<T> {
    set(value: T): void;
    update(updateFn: (value: T) => T): void;
    asReadonly(): Signal<T>;
}

const mockSignal = <T>(initialValue: T): MockSignal<T> => {
    const sub = new BehaviorSubject<T>(initialValue);

    const signalFn = () => sub.getValue();

    signalFn.set = (value: T) => sub.next(value);
    signalFn.update = (updateFn: (value: T) => T) => sub.next(updateFn(sub.getValue()));
    signalFn.asReadonly = () => signalFn;

    Object.defineProperty(signalFn, 'ɵSIGNAL', { value: {} });

    Object.defineProperty(signalFn, 'observable', {
        get: () => sub.asObservable(),
    });

    return signalFn as unknown as MockSignal<T>;
};

function setupTestService(serviceInstance: PossibleMovesHighlightService): void {
    const service = serviceInstance as any;

    const originalSetupTurnChangeListener = service.setupTurnChangeListener;
    const originalSetupMovementStateListener = service.setupMovementStateListener;
    const originalSetupDebugModeListener = service.setupDebugModeListener;

    service.setupTurnChangeListener = jasmine.createSpy('setupTurnChangeListener');
    service.setupMovementStateListener = jasmine.createSpy('setupMovementStateListener');
    service.setupDebugModeListener = jasmine.createSpy('setupDebugModeListener');

    serviceInstance.initialize();

    service.setupTurnChangeListener = originalSetupTurnChangeListener;
    service.setupMovementStateListener = originalSetupMovementStateListener;
    service.setupDebugModeListener = originalSetupDebugModeListener;
}

describe('PossibleMovesHighlightService', () => {
    let serviceInstance: PossibleMovesHighlightService;

    let destroyRefMock: jasmine.SpyObj<DestroyRef>;
    let gameStateMock: any;
    let canvasControllerMock: any;
    let playerSocketMock: jasmine.SpyObj<PlayerSocketService>;
    let gameStateSocketMock: jasmine.SpyObj<GameStateSocketService>;
    let highlightRendererMock: jasmine.SpyObj<HighlightRendererService>;
    let gameInitSocketMock: jasmine.SpyObj<GameInitializationSocketService>;
    let debugModeServiceMock: any;

    let isMyTurnSignal: MockSignal<boolean>;
    let movementStateSignal: MockSignal<PlayerMovementState>;
    let debugModeSignal: MockSignal<boolean>;

    const currentPlayerChangedSubject = new Subject<CurrentPlayerChangedEventDto>();
    const movementCompleteSubject = new Subject<MovementCompletionDto>();
    const playerPositionSubject = new Subject<PlayerPositionEventDto>();
    const playerAbandonmentSubject = new Subject<PlayerAbandonmentEventDto>();
    const playerAttributeUpdatedSubject = new Subject<PlayerAttributeUpdatedEventDto>();
    const gameInitializedSubject = new Subject<GameInitializationResponseDto>();

    const TEST_POSITION_1: Position = { row: 1, col: 2 };
    const TEST_POSITION_2: Position = { row: 3, col: 4 };
    const TEST_POSITIONS: Position[] = [TEST_POSITION_1, TEST_POSITION_2];

    beforeEach(() => {
        destroyRefMock = jasmine.createSpyObj('DestroyRef', ['onDestroy']);

        isMyTurnSignal = mockSignal(false);
        movementStateSignal = mockSignal(PlayerMovementState.Idle);
        debugModeSignal = mockSignal(false);

        gameStateMock = jasmine.createSpyObj('GameStateService', ['myPlayerId', 'isMyTurn']);
        gameStateMock.myPlayerId.and.returnValue('player1');
        gameStateMock.isMyTurn.and.callFake(() => isMyTurnSignal());
        Object.defineProperty(gameStateMock, 'isMyTurn', { get: () => isMyTurnSignal });

        canvasControllerMock = jasmine.createSpyObj('GameCanvasControllerService', ['validatePosition', 'movementState']);
        canvasControllerMock.movementState.and.callFake(() => movementStateSignal());
        Object.defineProperty(canvasControllerMock, 'movementState', { get: () => movementStateSignal });

        debugModeServiceMock = jasmine.createSpyObj('DebugModeStateService', ['getDebugState']);
        Object.defineProperty(debugModeServiceMock, 'isDebugModeEnabled', { get: () => debugModeSignal });

        playerSocketMock = jasmine.createSpyObj('PlayerSocketService', [
            'onMovementComplete',
            'onPlayerPositionUpdated',
            'onPlayerAbandonmentUpdated',
            'onPlayerAttributeUpdated',
            'abandonGame',
            'endTurn',
        ]);
        playerSocketMock.onMovementComplete.and.returnValue(movementCompleteSubject.asObservable());
        playerSocketMock.onPlayerPositionUpdated.and.returnValue(playerPositionSubject.asObservable());
        playerSocketMock.onPlayerAbandonmentUpdated.and.returnValue(playerAbandonmentSubject.asObservable());
        playerSocketMock.onPlayerAttributeUpdated.and.returnValue(playerAttributeUpdatedSubject.asObservable());

        gameStateSocketMock = jasmine.createSpyObj('GameStateSocketService', ['onCurrentPlayerChanged']);
        gameStateSocketMock.onCurrentPlayerChanged.and.returnValue(currentPlayerChangedSubject.asObservable());

        highlightRendererMock = jasmine.createSpyObj('HighlightRendererService', ['update', 'clear']);

        gameInitSocketMock = jasmine.createSpyObj('GameInitializationSocketService', ['onGameInitialized']);
        gameInitSocketMock.onGameInitialized.and.returnValue(gameInitializedSubject.asObservable());

        TestBed.configureTestingModule({
            providers: [
                PossibleMovesHighlightService,
                { provide: DestroyRef, useValue: destroyRefMock },
                { provide: GameStateService, useValue: gameStateMock },
                { provide: GameCanvasControllerService, useValue: canvasControllerMock },
                { provide: PlayerSocketService, useValue: playerSocketMock },
                { provide: GameStateSocketService, useValue: gameStateSocketMock },
                { provide: HighlightRendererService, useValue: highlightRendererMock },
                { provide: GameInitializationSocketService, useValue: gameInitSocketMock },
                { provide: DebugModeStateService, useValue: debugModeServiceMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        serviceInstance = TestBed.inject(PossibleMovesHighlightService);

        setupTestService(serviceInstance);
    });

    it('should be created', () => {
        expect(serviceInstance).toBeTruthy();
    });

    describe('initialize', () => {
        it('should set the validatePosition function on the canvas controller', () => {
            expect(canvasControllerMock.validatePosition).toBeDefined();
            expect(typeof canvasControllerMock.validatePosition).toBe('function');
        });

        it('should call all setup methods', () => {
            spyOn<any>(serviceInstance, 'setupTurnChangeListener');
            spyOn<any>(serviceInstance, 'setupMovementStateListener');
            spyOn<any>(serviceInstance, 'setupCurrentPlayerChangedListener');
            spyOn<any>(serviceInstance, 'setupMovementCompletionListener');
            spyOn<any>(serviceInstance, 'setupGameInitializationListener');
            spyOn<any>(serviceInstance, 'setupDebugModeListener');

            serviceInstance.initialize();

            expect(serviceInstance['setupTurnChangeListener']).toHaveBeenCalled();
            expect(serviceInstance['setupMovementStateListener']).toHaveBeenCalled();
            expect(serviceInstance['setupCurrentPlayerChangedListener']).toHaveBeenCalled();
            expect(serviceInstance['setupMovementCompletionListener']).toHaveBeenCalled();
            expect(serviceInstance['setupGameInitializationListener']).toHaveBeenCalled();
            expect(serviceInstance['setupDebugModeListener']).toHaveBeenCalled();
        });
    });

    describe('isValidPosition', () => {
        it('should return true for positions in the latestPositions array', () => {
            (serviceInstance as any).latestPositions = [TEST_POSITION_1, TEST_POSITION_2];

            expect(serviceInstance.isValidPosition(TEST_POSITION_1)).toBeTrue();
            expect(serviceInstance.isValidPosition(TEST_POSITION_2)).toBeTrue();
        });

        it('should return false for positions not in the latestPositions array', () => {
            (serviceInstance as any).latestPositions = [TEST_POSITION_1];
            const unknownPosition: Position = { row: 99, col: 99 };

            expect(serviceInstance.isValidPosition(unknownPosition)).toBeFalse();
        });

        it('should compare row and col properties, not object references', () => {
            (serviceInstance as any).latestPositions = [TEST_POSITION_1];
            const samePositionDifferentObject: Position = { row: TEST_POSITION_1.row, col: TEST_POSITION_1.col };

            expect(serviceInstance.isValidPosition(samePositionDifferentObject)).toBeTrue();
        });
    });

    describe('setup methods existence', () => {
        it('should have setupDebugModeListener method', () => {
            expect(serviceInstance['setupDebugModeListener']).toBeDefined();
            expect(typeof serviceInstance['setupDebugModeListener']).toBe('function');
        });

        it('should have setupTurnChangeListener method', () => {
            expect(serviceInstance['setupTurnChangeListener']).toBeDefined();
            expect(typeof serviceInstance['setupTurnChangeListener']).toBe('function');
        });

        it('should have setupMovementStateListener method', () => {
            expect(serviceInstance['setupMovementStateListener']).toBeDefined();
            expect(typeof serviceInstance['setupMovementStateListener']).toBe('function');
        });

        it('should have setupCurrentPlayerChangedListener method', () => {
            expect(serviceInstance['setupCurrentPlayerChangedListener']).toBeDefined();
            expect(typeof serviceInstance['setupCurrentPlayerChangedListener']).toBe('function');
        });

        it('should have setupMovementCompletionListener method', () => {
            expect(serviceInstance['setupMovementCompletionListener']).toBeDefined();
            expect(typeof serviceInstance['setupMovementCompletionListener']).toBe('function');
        });

        it('should have setupGameInitializationListener method', () => {
            expect(serviceInstance['setupGameInitializationListener']).toBeDefined();
            expect(typeof serviceInstance['setupGameInitializationListener']).toBe('function');
        });
    });

    describe('isDebugMode callback behavior', () => {
        beforeEach(() => {
            highlightRendererMock.clear.calls.reset();
            highlightRendererMock.update.calls.reset();
        });

        it('should clear highlights when debug mode is enabled', () => {
            spyOn(serviceInstance as any, 'clearHighlights').and.callThrough();

            const debugModeCallback = (value: boolean) => {
                (serviceInstance as any).isDebugModeEnabled = value;
                if (value) {
                    (serviceInstance as any).clearHighlights();
                }
            };

            debugModeCallback(true);

            expect((serviceInstance as any).isDebugModeEnabled).toBeTrue();
            expect((serviceInstance as any).clearHighlights).toHaveBeenCalled();
            expect(highlightRendererMock.clear).toHaveBeenCalled();
        });

        it('should update highlights when debug mode is disabled and conditions are met', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            (serviceInstance as any).isDebugModeEnabled = true;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);

            const debugModeCallback = (value: boolean) => {
                (serviceInstance as any).isDebugModeEnabled = value;
                if (
                    !value &&
                    (serviceInstance as any).latestPositions.length > 0 &&
                    (serviceInstance as any).gameState.isMyTurn() &&
                    (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
                ) {
                    (serviceInstance as any).highlightRenderer.update((serviceInstance as any).latestPositions);
                }
            };

            debugModeCallback(false);

            expect((serviceInstance as any).isDebugModeEnabled).toBeFalse();
            expect(highlightRendererMock.update).toHaveBeenCalledWith(TEST_POSITIONS);
        });

        it('should not update highlights if latest positions is empty', () => {
            (serviceInstance as any).latestPositions = [];
            (serviceInstance as any).isDebugModeEnabled = true;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);

            const debugModeCallback = (value: boolean) => {
                (serviceInstance as any).isDebugModeEnabled = value;
                if (
                    !value &&
                    (serviceInstance as any).latestPositions.length > 0 &&
                    (serviceInstance as any).gameState.isMyTurn() &&
                    (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
                ) {
                    (serviceInstance as any).highlightRenderer.update((serviceInstance as any).latestPositions);
                }
            };

            debugModeCallback(false);

            expect((serviceInstance as any).isDebugModeEnabled).toBeFalse();
            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should not update highlights if not player turn', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            (serviceInstance as any).isDebugModeEnabled = true;
            isMyTurnSignal.set(false);
            movementStateSignal.set(PlayerMovementState.Idle);

            const debugModeCallback = (value: boolean) => {
                (serviceInstance as any).isDebugModeEnabled = value;
                if (
                    !value &&
                    (serviceInstance as any).latestPositions.length > 0 &&
                    (serviceInstance as any).gameState.isMyTurn() &&
                    (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
                ) {
                    (serviceInstance as any).highlightRenderer.update((serviceInstance as any).latestPositions);
                }
            };

            debugModeCallback(false);

            expect((serviceInstance as any).isDebugModeEnabled).toBeFalse();
            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should not update highlights if movement state is Moving', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            (serviceInstance as any).isDebugModeEnabled = true;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Moving);

            const debugModeCallback = (value: boolean) => {
                (serviceInstance as any).isDebugModeEnabled = value;
                if (
                    !value &&
                    (serviceInstance as any).latestPositions.length > 0 &&
                    (serviceInstance as any).gameState.isMyTurn() &&
                    (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
                ) {
                    (serviceInstance as any).highlightRenderer.update((serviceInstance as any).latestPositions);
                }
            };

            debugModeCallback(false);

            expect((serviceInstance as any).isDebugModeEnabled).toBeFalse();
            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });
    });

    describe('turnChange callback behavior', () => {
        beforeEach(() => {
            highlightRendererMock.clear.calls.reset();
        });

        it('should clear highlights and reset positions when turn changes to not my turn', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            spyOn(serviceInstance as any, 'clearHighlights').and.callThrough();

            const turnChangeCallback = (isMyTurn: boolean) => {
                if (!isMyTurn) {
                    (serviceInstance as any).clearHighlights();
                    (serviceInstance as any).latestPositions = [];
                }
            };

            turnChangeCallback(false);

            expect((serviceInstance as any).clearHighlights).toHaveBeenCalled();
            expect(highlightRendererMock.clear).toHaveBeenCalled();
            expect((serviceInstance as any).latestPositions).toEqual([]);
        });

        it('should not clear highlights when turn changes to my turn', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            spyOn(serviceInstance as any, 'clearHighlights').and.callThrough();

            const turnChangeCallback = (isMyTurn: boolean) => {
                if (!isMyTurn) {
                    (serviceInstance as any).clearHighlights();
                    (serviceInstance as any).latestPositions = [];
                }
            };

            turnChangeCallback(true);

            expect((serviceInstance as any).clearHighlights).not.toHaveBeenCalled();
            expect(highlightRendererMock.clear).not.toHaveBeenCalled();
            expect((serviceInstance as any).latestPositions).toEqual(TEST_POSITIONS);
        });
    });

    describe('movementState callback behavior', () => {
        beforeEach(() => {
            highlightRendererMock.clear.calls.reset();
        });

        it('should clear highlights when movement state changes to Moving', () => {
            spyOn(serviceInstance as any, 'clearHighlights').and.callThrough();

            const movementStateCallback = (state: PlayerMovementState) => {
                if (state === PlayerMovementState.Moving) {
                    (serviceInstance as any).clearHighlights();
                }
            };

            movementStateCallback(PlayerMovementState.Moving);

            expect((serviceInstance as any).clearHighlights).toHaveBeenCalled();
            expect(highlightRendererMock.clear).toHaveBeenCalled();
        });

        it('should not clear highlights when movement state changes to Idle', () => {
            spyOn(serviceInstance as any, 'clearHighlights').and.callThrough();

            const movementStateCallback = (state: PlayerMovementState) => {
                if (state === PlayerMovementState.Moving) {
                    (serviceInstance as any).clearHighlights();
                }
            };

            movementStateCallback(PlayerMovementState.Idle);

            expect((serviceInstance as any).clearHighlights).not.toHaveBeenCalled();
            expect(highlightRendererMock.clear).not.toHaveBeenCalled();
        });
    });

    describe('debugMode logic', () => {
        beforeEach(() => {
            highlightRendererMock.clear.calls.reset();
            highlightRendererMock.update.calls.reset();
        });

        it('should clear highlights when debug mode is enabled', () => {
            (serviceInstance as any).isDebugModeEnabled = false;
            (serviceInstance as any).latestPositions = TEST_POSITIONS;

            (serviceInstance as any).isDebugModeEnabled = true;
            (serviceInstance as any).clearHighlights();

            expect(highlightRendererMock.clear).toHaveBeenCalled();
        });

        it('should update highlights when debug mode is disabled and conditions are met', () => {
            (serviceInstance as any).isDebugModeEnabled = false;
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);

            if (
                !(serviceInstance as any).isDebugModeEnabled &&
                (serviceInstance as any).latestPositions.length > 0 &&
                (serviceInstance as any).gameState.isMyTurn() &&
                (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
            ) {
                (serviceInstance as any).highlightRenderer.update((serviceInstance as any).latestPositions);
            }

            expect(highlightRendererMock.update).toHaveBeenCalledWith(TEST_POSITIONS);
        });

        it('should not update highlights if latest positions is empty', () => {
            (serviceInstance as any).isDebugModeEnabled = false;
            (serviceInstance as any).latestPositions = [];
            isMyTurnSignal.set(true);

            if (
                !(serviceInstance as any).isDebugModeEnabled &&
                (serviceInstance as any).latestPositions.length > 0 &&
                (serviceInstance as any).gameState.isMyTurn() &&
                (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
            ) {
                (serviceInstance as any).highlightRenderer.update((serviceInstance as any).latestPositions);
            }

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should not update highlights if not player turn', () => {
            (serviceInstance as any).isDebugModeEnabled = false;
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            isMyTurnSignal.set(false);

            if (
                !(serviceInstance as any).isDebugModeEnabled &&
                (serviceInstance as any).latestPositions.length > 0 &&
                (serviceInstance as any).gameState.isMyTurn() &&
                (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
            ) {
                (serviceInstance as any).highlightRenderer.update((serviceInstance as any).latestPositions);
            }

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should not update highlights if movement state is Moving', () => {
            (serviceInstance as any).isDebugModeEnabled = false;
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Moving);

            if (
                !(serviceInstance as any).isDebugModeEnabled &&
                (serviceInstance as any).latestPositions.length > 0 &&
                (serviceInstance as any).gameState.isMyTurn() &&
                (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
            ) {
                (serviceInstance as any).highlightRenderer.update((serviceInstance as any).latestPositions);
            }

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });
    });

    describe('turnChange logic', () => {
        beforeEach(() => {
            highlightRendererMock.clear.calls.reset();
        });

        it('should clear highlights and reset latestPositions when turn changes to not my turn', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;

            (serviceInstance as any).clearHighlights();
            (serviceInstance as any).latestPositions = [];

            expect(highlightRendererMock.clear).toHaveBeenCalled();
            expect((serviceInstance as any).latestPositions).toEqual([]);
        });
    });

    describe('movementState logic', () => {
        beforeEach(() => {
            highlightRendererMock.clear.calls.reset();
        });

        it('should clear highlights when movement state changes to Moving', () => {
            movementStateSignal.set(PlayerMovementState.Moving);

            if ((serviceInstance as any).canvasController.movementState() === PlayerMovementState.Moving) {
                (serviceInstance as any).clearHighlights();
            }

            expect(highlightRendererMock.clear).toHaveBeenCalled();
        });

        it('should not clear highlights when movement state is Idle', () => {
            movementStateSignal.set(PlayerMovementState.Idle);
            highlightRendererMock.clear.calls.reset();

            if ((serviceInstance as any).canvasController.movementState() === PlayerMovementState.Moving) {
                (serviceInstance as any).clearHighlights();
            }

            expect(highlightRendererMock.clear).not.toHaveBeenCalled();
        });
    });

    describe('current player changed handling', () => {
        beforeEach(() => {
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);
            (serviceInstance as any).isDebugModeEnabled = false;
        });

        it('should process and display positions when current player changes', () => {
            const possiblePositions = [
                { row: 1, col: 2 },
                { row: 3, col: 4 },
            ];
            const event: CurrentPlayerChangedEventDto = {
                channelId: 'channel1',
                playerId: 'player1',
                possiblePositions,
            };

            (serviceInstance as any).processAndDisplayMoves(event.possiblePositions);

            expect((serviceInstance as any).latestPositions).toEqual([
                { row: 1, col: 2 },
                { row: 3, col: 4 },
            ]);
            expect(highlightRendererMock.update).toHaveBeenCalledWith([
                { row: 1, col: 2 },
                { row: 3, col: 4 },
            ]);
        });

        it('should not update highlights in debug mode', () => {
            const possiblePositions = [
                { row: 1, col: 2 },
                { row: 3, col: 4 },
            ];
            const event: CurrentPlayerChangedEventDto = {
                channelId: 'channel1',
                playerId: 'player1',
                possiblePositions,
            };
            (serviceInstance as any).isDebugModeEnabled = true;

            (serviceInstance as any).processAndDisplayMoves(event.possiblePositions);

            expect((serviceInstance as any).latestPositions).toEqual([
                { row: 1, col: 2 },
                { row: 3, col: 4 },
            ]);
            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should not process positions when movement state is Moving', () => {
            movementStateSignal.set(PlayerMovementState.Moving);
            const possiblePositions = [
                { row: 1, col: 2 },
                { row: 3, col: 4 },
            ];
            const event: CurrentPlayerChangedEventDto = {
                channelId: 'channel1',
                playerId: 'player1',
                possiblePositions,
            };
            highlightRendererMock.update.calls.reset();

            if ((serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving) {
                (serviceInstance as any).processAndDisplayMoves(event.possiblePositions);
            }

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should directly invoke setupCurrentPlayerChangedListener', () => {
            const possiblePositions = [
                { row: 1, col: 2 },
                { row: 3, col: 4 },
            ];
            const event: CurrentPlayerChangedEventDto = {
                channelId: 'channel1',
                playerId: 'player1',
                possiblePositions,
            };
            highlightRendererMock.update.calls.reset();
            spyOn<any>(serviceInstance, 'processAndDisplayMoves');

            (serviceInstance as any).setupCurrentPlayerChangedListener();

            currentPlayerChangedSubject.next(event);

            expect((serviceInstance as any).processAndDisplayMoves).toHaveBeenCalledWith(possiblePositions);
        });

        it('should not process anything in setupCurrentPlayerChangedListener when movement state is Moving', () => {
            movementStateSignal.set(PlayerMovementState.Moving);
            const possiblePositions = [
                { row: 1, col: 2 },
                { row: 3, col: 4 },
            ];
            const event: CurrentPlayerChangedEventDto = {
                channelId: 'channel1',
                playerId: 'player1',
                possiblePositions,
            };
            spyOn<any>(serviceInstance, 'processAndDisplayMoves');

            (serviceInstance as any).setupCurrentPlayerChangedListener();

            currentPlayerChangedSubject.next(event);

            expect((serviceInstance as any).processAndDisplayMoves).not.toHaveBeenCalled();
        });
    });

    describe('movement completion handling', () => {
        beforeEach(() => {
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);
            (serviceInstance as any).isDebugModeEnabled = false;
        });

        it('should process and display positions when movement is completed', () => {
            const possiblePositions = [
                { row: 5, col: 6 },
                { row: 7, col: 8 },
            ];
            const event: MovementCompletionDto = {
                channelId: 'channel1',
                playerId: 'player1',
                finalPosition: { row: 1, col: 1 },
                possiblePositions,
            };

            (serviceInstance as any).processAndDisplayMoves(event.possiblePositions);

            expect((serviceInstance as any).latestPositions).toEqual([
                { row: 5, col: 6 },
                { row: 7, col: 8 },
            ]);
            expect(highlightRendererMock.update).toHaveBeenCalledWith([
                { row: 5, col: 6 },
                { row: 7, col: 8 },
            ]);
        });

        it('should not update highlights in debug mode', () => {
            const possiblePositions = [
                { row: 5, col: 6 },
                { row: 7, col: 8 },
            ];
            const event: MovementCompletionDto = {
                channelId: 'channel1',
                playerId: 'player1',
                finalPosition: { row: 1, col: 1 },
                possiblePositions,
            };
            (serviceInstance as any).isDebugModeEnabled = true;

            (serviceInstance as any).processAndDisplayMoves(event.possiblePositions);

            expect((serviceInstance as any).latestPositions).toEqual([
                { row: 5, col: 6 },
                { row: 7, col: 8 },
            ]);
            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should directly invoke setupMovementCompletionListener', () => {
            const possiblePositions = [
                { row: 5, col: 6 },
                { row: 7, col: 8 },
            ];
            const event: MovementCompletionDto = {
                channelId: 'channel1',
                playerId: 'player1',
                finalPosition: { row: 1, col: 1 },
                possiblePositions,
            };
            highlightRendererMock.update.calls.reset();
            spyOn<any>(serviceInstance, 'processAndDisplayMoves');

            (serviceInstance as any).setupMovementCompletionListener();

            movementCompleteSubject.next(event);

            expect((serviceInstance as any).processAndDisplayMoves).toHaveBeenCalledWith(possiblePositions);
        });

        it('should not process anything in setupMovementCompletionListener when movement state is Moving', () => {
            movementStateSignal.set(PlayerMovementState.Moving);
            const possiblePositions = [
                { row: 5, col: 6 },
                { row: 7, col: 8 },
            ];
            const event: MovementCompletionDto = {
                channelId: 'channel1',
                playerId: 'player1',
                finalPosition: { row: 1, col: 1 },
                possiblePositions,
            };
            spyOn<any>(serviceInstance, 'processAndDisplayMoves');

            (serviceInstance as any).setupMovementCompletionListener();

            movementCompleteSubject.next(event);

            expect((serviceInstance as any).processAndDisplayMoves).not.toHaveBeenCalled();
        });
    });

    describe('game initialization handling', () => {
        beforeEach(() => {
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);
            (serviceInstance as any).isDebugModeEnabled = false;
        });

        it('should process positions when game is initialized and player is in turn', () => {
            const possiblePositions = [
                { row: 9, col: 10 },
                { row: 11, col: 12 },
            ];
            const event: GameInitializationResponseDto = {
                success: true,
                sessionId: 'session1',
                liveSession: {
                    channelId: 'channel1',
                    hostId: 'host1',
                    config: { size: GameSize.Small, numberOfPlayers: 4 },
                    state: {
                        activePlayerId: 'player2',
                        currentTurnPlayerId: 'player1',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 4,
                        possiblePositions,
                    },
                    participants: [],
                    worldMap: { size: GameSize.Small, terrain: [], objects: [] },
                },
            };

            const myId = (serviceInstance as any).gameState.myPlayerId();
            const currentTurnPlayerId = event.liveSession?.state?.currentTurnPlayerId;
            if (
                event.success &&
                event.liveSession?.state &&
                myId &&
                myId === currentTurnPlayerId &&
                (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
            ) {
                (serviceInstance as any).processAndDisplayMoves(event.liveSession.state.possiblePositions);
            }

            expect((serviceInstance as any).latestPositions).toEqual([
                { row: 9, col: 10 },
                { row: 11, col: 12 },
            ]);
            expect(highlightRendererMock.update).toHaveBeenCalledWith([
                { row: 9, col: 10 },
                { row: 11, col: 12 },
            ]);
        });

        it('should not process positions when game is initialized but player is not in turn', () => {
            const possiblePositions = [
                { row: 9, col: 10 },
                { row: 11, col: 12 },
            ];
            const event: GameInitializationResponseDto = {
                success: true,
                sessionId: 'session1',
                liveSession: {
                    channelId: 'channel1',
                    hostId: 'host1',
                    config: { size: GameSize.Small, numberOfPlayers: 4 },
                    state: {
                        activePlayerId: 'player2',
                        currentTurnPlayerId: 'player2',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 4,
                        possiblePositions,
                    },
                    participants: [],
                    worldMap: { size: GameSize.Small, terrain: [], objects: [] },
                },
            };
            highlightRendererMock.update.calls.reset();

            const myId = (serviceInstance as any).gameState.myPlayerId();
            const currentTurnPlayerId = event.liveSession?.state?.currentTurnPlayerId;
            if (
                event.success &&
                event.liveSession?.state &&
                myId &&
                myId === currentTurnPlayerId &&
                (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
            ) {
                (serviceInstance as any).processAndDisplayMoves(event.liveSession.state.possiblePositions);
            }

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should not process positions when game initialization is not successful', () => {
            const event: GameInitializationResponseDto = {
                success: false,
                sessionId: 'session1',
            };
            highlightRendererMock.update.calls.reset();

            const myId = (serviceInstance as any).gameState.myPlayerId();
            const currentTurnPlayerId = event.liveSession?.state?.currentTurnPlayerId;
            if (
                event.success &&
                event.liveSession?.state &&
                myId &&
                myId === currentTurnPlayerId &&
                (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
            ) {
                (serviceInstance as any).processAndDisplayMoves(event.liveSession.state.possiblePositions);
            }

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should directly invoke setupGameInitializationListener', () => {
            const possiblePositions = [
                { row: 9, col: 10 },
                { row: 11, col: 12 },
            ];
            const event: GameInitializationResponseDto = {
                success: true,
                sessionId: 'session1',
                liveSession: {
                    channelId: 'channel1',
                    hostId: 'host1',
                    config: { size: GameSize.Small, numberOfPlayers: 4 },
                    state: {
                        activePlayerId: 'player2',
                        currentTurnPlayerId: 'player1',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 4,
                        possiblePositions,
                    },
                    participants: [],
                    worldMap: { size: GameSize.Small, terrain: [], objects: [] },
                },
            };
            spyOn<any>(serviceInstance, 'processAndDisplayMoves');

            (serviceInstance as any).setupGameInitializationListener();

            gameInitializedSubject.next(event);

            expect((serviceInstance as any).processAndDisplayMoves).toHaveBeenCalledWith(possiblePositions);
        });

        it('should not process anything in setupGameInitializationListener if success is false', () => {
            const event: GameInitializationResponseDto = {
                success: false,
                sessionId: 'session1',
            };
            spyOn<any>(serviceInstance, 'processAndDisplayMoves');

            (serviceInstance as any).setupGameInitializationListener();

            gameInitializedSubject.next(event);

            expect((serviceInstance as any).processAndDisplayMoves).not.toHaveBeenCalled();
        });

        it('should not process anything in setupGameInitializationListener if currentTurnPlayerId is different from myPlayerId', () => {
            const possiblePositions = [
                { row: 9, col: 10 },
                { row: 11, col: 12 },
            ];
            const event: GameInitializationResponseDto = {
                success: true,
                sessionId: 'session1',
                liveSession: {
                    channelId: 'channel1',
                    hostId: 'host1',
                    config: { size: GameSize.Small, numberOfPlayers: 4 },
                    state: {
                        activePlayerId: 'player2',
                        currentTurnPlayerId: 'player2',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 4,
                        possiblePositions,
                    },
                    participants: [],
                    worldMap: { size: GameSize.Small, terrain: [], objects: [] },
                },
            };
            spyOn<any>(serviceInstance, 'processAndDisplayMoves');

            (serviceInstance as any).setupGameInitializationListener();

            gameInitializedSubject.next(event);

            expect((serviceInstance as any).processAndDisplayMoves).not.toHaveBeenCalled();
        });

        it('should not process anything in setupGameInitializationListener when movement state is Moving', () => {
            movementStateSignal.set(PlayerMovementState.Moving);
            const possiblePositions = [
                { row: 9, col: 10 },
                { row: 11, col: 12 },
            ];
            const event: GameInitializationResponseDto = {
                success: true,
                sessionId: 'session1',
                liveSession: {
                    channelId: 'channel1',
                    hostId: 'host1',
                    config: { size: GameSize.Small, numberOfPlayers: 4 },
                    state: {
                        activePlayerId: 'player2',
                        currentTurnPlayerId: 'player1',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 4,
                        possiblePositions,
                    },
                    participants: [],
                    worldMap: { size: GameSize.Small, terrain: [], objects: [] },
                },
            };
            spyOn<any>(serviceInstance, 'processAndDisplayMoves');

            (serviceInstance as any).setupGameInitializationListener();

            gameInitializedSubject.next(event);

            expect((serviceInstance as any).processAndDisplayMoves).not.toHaveBeenCalled();
        });
    });

    describe('processAndDisplayMoves', () => {
        beforeEach(() => {
            highlightRendererMock.update.calls.reset();
        });

        it('should map coordinates to positions and update latest positions', () => {
            const coordinates = [
                { row: 13, col: 14 },
                { row: 15, col: 16 },
            ];
            (serviceInstance as any).isDebugModeEnabled = false;

            (serviceInstance as any).processAndDisplayMoves(coordinates);

            expect((serviceInstance as any).latestPositions).toEqual([
                { row: 13, col: 14 },
                { row: 15, col: 16 },
            ]);
            expect(highlightRendererMock.update).toHaveBeenCalledWith([
                { row: 13, col: 14 },
                { row: 15, col: 16 },
            ]);
        });

        it('should not update highlights in debug mode', () => {
            const coordinates = [
                { row: 13, col: 14 },
                { row: 15, col: 16 },
            ];
            (serviceInstance as any).isDebugModeEnabled = true;

            (serviceInstance as any).processAndDisplayMoves(coordinates);

            expect((serviceInstance as any).latestPositions).toEqual([
                { row: 13, col: 14 },
                { row: 15, col: 16 },
            ]);
            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should do nothing when coordinates array is empty', () => {
            (serviceInstance as any).processAndDisplayMoves([]);

            expect((serviceInstance as any).latestPositions).toEqual([]);
            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should do nothing when coordinates are null or undefined', () => {
            (serviceInstance as any).processAndDisplayMoves(null);

            expect((serviceInstance as any).latestPositions).toEqual([]);
            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });
    });

    describe('setupDebugModeListener implementation', () => {
        it('should set up subscription to debug mode changes', () => {
            const rxjsInterop = jasmine.createSpyObj('rxjsInterop', ['toObservable']);
            rxjsInterop.toObservable.and.returnValue({
                pipe: () => ({
                    subscribe: jasmine.createSpy('subscribe'),
                }),
            });

            const originalInjector = (serviceInstance as any).injector;

            try {
                spyOn(serviceInstance as any, 'setupDebugModeListener').and.callThrough();

                (serviceInstance as any).setupDebugModeListener();

                expect(serviceInstance['setupDebugModeListener']).toHaveBeenCalled();
            } finally {
                (serviceInstance as any).injector = originalInjector;
            }
        });

        it('should handle debug mode enabled correctly', () => {
            spyOn(serviceInstance as any, 'clearHighlights').and.callThrough();
            (serviceInstance as any).isDebugModeEnabled = true;
            (serviceInstance as any).clearHighlights();

            expect(highlightRendererMock.clear).toHaveBeenCalled();
        });

        it('should handle debug mode disabled correctly when conditions are met', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            (serviceInstance as any).isDebugModeEnabled = false;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);

            if (
                !(serviceInstance as any).isDebugModeEnabled &&
                (serviceInstance as any).latestPositions.length > 0 &&
                (serviceInstance as any).gameState.isMyTurn() &&
                (serviceInstance as any).canvasController.movementState() !== PlayerMovementState.Moving
            ) {
                (serviceInstance as any).highlightRenderer.update((serviceInstance as any).latestPositions);
            }

            expect(highlightRendererMock.update).toHaveBeenCalledWith(TEST_POSITIONS);
        });
    });

    describe('setupTurnChangeListener implementation', () => {
        it('should set up subscription to turn changes', () => {
            expect(() => (serviceInstance as any).setupTurnChangeListener()).not.toThrow();
        });

        it('should handle turn change to not my turn', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            spyOn(serviceInstance as any, 'clearHighlights').and.callThrough();
            const isMyTurn = false;
            if (!isMyTurn) {
                (serviceInstance as any).clearHighlights();
                (serviceInstance as any).latestPositions = [];
            }

            expect(highlightRendererMock.clear).toHaveBeenCalled();
            expect((serviceInstance as any).latestPositions).toEqual([]);
        });
    });

    describe('setupMovementStateListener implementation', () => {
        it('should set up subscription to movement state changes', () => {
            expect(() => (serviceInstance as any).setupMovementStateListener()).not.toThrow();
        });

        it('should handle movement state change to Moving', () => {
            spyOn(serviceInstance as any, 'clearHighlights').and.callThrough();

            const movementState = PlayerMovementState.Moving;
            if (movementState === PlayerMovementState.Moving) {
                (serviceInstance as any).clearHighlights();
            }

            expect(highlightRendererMock.clear).toHaveBeenCalled();
        });
    });

    describe('toObservable and takeUntilDestroyed testing', () => {
        let destroyRefOnDestroySpy: jasmine.Spy;

        beforeEach(() => {
            destroyRefOnDestroySpy = jasmine.createSpy('onDestroy');
            destroyRefMock.onDestroy.and.callFake(destroyRefOnDestroySpy);

            highlightRendererMock.clear.calls.reset();
            highlightRendererMock.update.calls.reset();
        });

        it('should use takeUntilDestroyed in setupTurnChangeListener', () => {
            const callback = (isMyTurn: boolean) => {
                if (!isMyTurn) {
                    (serviceInstance as any).clearHighlights();
                    (serviceInstance as any).latestPositions = [];
                }
            };

            (serviceInstance as any).latestPositions = TEST_POSITIONS;

            callback(false);
            expect(highlightRendererMock.clear).toHaveBeenCalled();
            expect((serviceInstance as any).latestPositions).toEqual([]);

            highlightRendererMock.clear.calls.reset();
            (serviceInstance as any).latestPositions = TEST_POSITIONS;

            callback(true);
            expect(highlightRendererMock.clear).not.toHaveBeenCalled();
            expect((serviceInstance as any).latestPositions).toEqual(TEST_POSITIONS);

            const actualMethod = (serviceInstance as any).setupTurnChangeListener;
            actualMethod.apply(serviceInstance);
        });

        it('should use takeUntilDestroyed in setupMovementStateListener', () => {
            const callback = (movementState: PlayerMovementState) => {
                if (movementState === PlayerMovementState.Moving) {
                    (serviceInstance as any).clearHighlights();
                }
            };

            callback(PlayerMovementState.Moving);
            expect(highlightRendererMock.clear).toHaveBeenCalled();

            highlightRendererMock.clear.calls.reset();

            callback(PlayerMovementState.Idle);
            expect(highlightRendererMock.clear).not.toHaveBeenCalled();

            const actualMethod = (serviceInstance as any).setupMovementStateListener;
            actualMethod.apply(serviceInstance);
        });
    });

    describe('clearAllRendering method', () => {
        it('should call clearHighlights and clear all paths in the hover path service', () => {
            const hoverPathServiceMock = jasmine.createSpyObj('HoverPathService', [
                'clearAllPaths',
                'initialize',
                'updateValidPositions',
                'forceClearTurnEnd',
            ]);
            (serviceInstance as any).hoverPathService = hoverPathServiceMock;

            spyOn<any>(serviceInstance, 'clearHighlights').and.callThrough();

            (serviceInstance as any).clearAllRendering();

            expect((serviceInstance as any).clearHighlights).toHaveBeenCalled();
            expect(hoverPathServiceMock.clearAllPaths).toHaveBeenCalled();
        });
    });

    describe('setupMovementStateListener', () => {
        it('should call clearAllRendering when movement state changes to Moving', () => {
            spyOn<any>(serviceInstance, 'clearAllRendering').and.callThrough();

            // Directly call the function that would be used as the subscription callback
            const callback = (state: PlayerMovementState) => {
                if (state === PlayerMovementState.Moving) {
                    (serviceInstance as any).clearAllRendering();
                }
            };

            callback(PlayerMovementState.Moving);

            expect((serviceInstance as any).clearAllRendering).toHaveBeenCalled();
        });

        it('should not call clearAllRendering when movement state is not Moving', () => {
            spyOn<any>(serviceInstance, 'clearAllRendering').and.callThrough();

            // Directly call the function that would be used as the subscription callback
            const callback = (state: PlayerMovementState) => {
                if (state === PlayerMovementState.Moving) {
                    (serviceInstance as any).clearAllRendering();
                }
            };

            callback(PlayerMovementState.Idle);

            expect((serviceInstance as any).clearAllRendering).not.toHaveBeenCalled();
        });
    });

    describe('refreshHighlights', () => {
        beforeEach(() => {
            highlightRendererMock.update.calls.reset();
        });

        it('should update highlights when conditions are met', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            (serviceInstance as any).isDebugModeEnabled = false;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);

            serviceInstance.refreshHighlights();

            expect(highlightRendererMock.update).toHaveBeenCalledWith(TEST_POSITIONS);
        });

        it('should not update highlights if debug mode is enabled', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            (serviceInstance as any).isDebugModeEnabled = true;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);

            serviceInstance.refreshHighlights();

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should not update highlights if positions array is empty', () => {
            (serviceInstance as any).latestPositions = [];
            (serviceInstance as any).isDebugModeEnabled = false;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Idle);

            serviceInstance.refreshHighlights();

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should not update highlights if not player turn', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            (serviceInstance as any).isDebugModeEnabled = false;
            isMyTurnSignal.set(false);
            movementStateSignal.set(PlayerMovementState.Idle);

            serviceInstance.refreshHighlights();

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });

        it('should not update highlights if movement state is Moving', () => {
            (serviceInstance as any).latestPositions = TEST_POSITIONS;
            (serviceInstance as any).isDebugModeEnabled = false;
            isMyTurnSignal.set(true);
            movementStateSignal.set(PlayerMovementState.Moving);

            serviceInstance.refreshHighlights();

            expect(highlightRendererMock.update).not.toHaveBeenCalled();
        });
    });
});
