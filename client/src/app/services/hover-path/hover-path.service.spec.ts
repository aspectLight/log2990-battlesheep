/* eslint-disable max-lines */
import { DestroyRef, Injector, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PlayerMovementState } from '@app/enums/game.enum';
import { Position } from '@app/interfaces/game.interface';
import { Player } from '@app/interfaces/player.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { PathCalculationService, PathResult } from '@app/services/path-calculation/path-calculation.service';
import { PathRendererService } from '@app/services/path-renderer/path-renderer.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Subject } from 'rxjs';
import { HoverPathService } from './hover-path.service';

describe('HoverPathService', () => {
    let service: HoverPathService;
    let destroyRefMock: jasmine.SpyObj<DestroyRef>;
    let gameStateMock: jasmine.SpyObj<GameStateService>;
    let canvasControllerMock: jasmine.SpyObj<GameCanvasControllerService>;
    let playerServiceMock: jasmine.SpyObj<GamePlayerService>;
    let pathRendererMock: jasmine.SpyObj<PathRendererService>;
    let pathCalculatorMock: jasmine.SpyObj<PathCalculationService>;
    let debugModeServiceMock: jasmine.SpyObj<DebugModeStateService>;
    let injectorMock: jasmine.SpyObj<Injector>;

    // Signals
    const isMyTurnSignal = signal<boolean>(true);
    const movementStateSignal = signal<PlayerMovementState>(PlayerMovementState.Idle);
    const isDebugModeEnabledSignal = signal<boolean>(false);

    // Subjects for observables
    const takeUntilDestroyed$ = new Subject<void>();

    // Test data
    const testPosition: Position = { row: 1, col: 1 };
    const validPositions: Position[] = [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
        { row: 2, col: 2 },
    ];
    const testPlayerId = 'player1';

    // Create a complete Player object
    const defaultAttributes: Record<Attribute, number> = {
        [Attribute.Health]: 10,
        [Attribute.Speed]: 5,
        [Attribute.Attack]: 3,
        [Attribute.Defense]: 2,
    };

    const testPlayer: Player = {
        id: testPlayerId,
        position: { row: 0, col: 0 },
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 0, col: 0 },
        attributeModifier: Attribute.Attack,
        attributes: defaultAttributes,
        maxAttributes: defaultAttributes,
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 3,
    };

    const testPath: Position[] = [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 1 },
    ];
    const pathResult: PathResult = { path: testPath, cost: 2 };
    const emptyPathResult: PathResult = { path: [], cost: Infinity };

    // Constants for test values
    const IMMEDIATE_TIMEOUT = 0;
    const SECONDARY_CLEAR_TIMEOUT = 100;
    const FORCE_CLEAR_CALL_COUNT = 3;

    beforeEach(() => {
        // Create spy objects for all the dependencies
        destroyRefMock = jasmine.createSpyObj('DestroyRef', ['onDestroy']);
        gameStateMock = jasmine.createSpyObj('GameStateService', ['isMyTurn', 'myPlayerId']);
        canvasControllerMock = jasmine.createSpyObj('GameCanvasControllerService', [], {
            movementState: movementStateSignal,
        });
        playerServiceMock = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);
        pathRendererMock = jasmine.createSpyObj('PathRendererService', ['update']);
        pathCalculatorMock = jasmine.createSpyObj('PathCalculationService', ['findShortestPath']);
        debugModeServiceMock = jasmine.createSpyObj('DebugModeStateService', [], {
            isDebugModeEnabled: isDebugModeEnabledSignal,
        });
        injectorMock = jasmine.createSpyObj('Injector', ['get']);

        // Mock the destroy reference takeUntilDestroyed
        destroyRefMock.onDestroy.and.callFake((fn: () => void) => {
            takeUntilDestroyed$.subscribe(() => fn());
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            return () => {}; // Return a function as required by the DestroyRef API
        });

        // Setup mock behaviors
        gameStateMock.isMyTurn.and.returnValue(true);
        gameStateMock.myPlayerId.and.returnValue(testPlayerId);

        // Set the isMyTurn property as the signal without direct assignment
        Object.defineProperty(gameStateMock, 'isMyTurn', {
            value: isMyTurnSignal,
        });

        playerServiceMock.getPlayers.and.returnValue([testPlayer]);
        pathCalculatorMock.findShortestPath.and.returnValue(pathResult);

        // Add canvas property to pathRendererMock with a mock canvas
        (pathRendererMock as any).canvas = document.createElement('canvas');

        // Mock the HTML canvas context correctly
        const mockContext = jasmine.createSpyObj('CanvasRenderingContext2D', ['clearRect']);
        // Use a generic type with any to avoid TypeScript errors with the method name
        spyOn<any>(pathRendererMock.canvas, 'getContext').and.returnValue(mockContext);

        TestBed.configureTestingModule({
            providers: [
                HoverPathService,
                { provide: DestroyRef, useValue: destroyRefMock },
                { provide: GameStateService, useValue: gameStateMock },
                { provide: GameCanvasControllerService, useValue: canvasControllerMock },
                { provide: GamePlayerService, useValue: playerServiceMock },
                { provide: PathRendererService, useValue: pathRendererMock },
                { provide: PathCalculationService, useValue: pathCalculatorMock },
                { provide: DebugModeStateService, useValue: debugModeServiceMock },
                { provide: Injector, useValue: injectorMock },
            ],
        });

        service = TestBed.inject(HoverPathService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('initialize', () => {
        it('should initialize the service if not already initialized', () => {
            // Spy on the private setup methods
            spyOn<any>(service, 'setupTurnChangeListener');
            spyOn<any>(service, 'setupMovementStateListener');
            spyOn<any>(service, 'setupDebugModeListener');
            spyOn<any>(service, 'setupHoverUpdateListener');
            spyOn<any>(service, 'forceClearPath');

            service.initialize();

            expect(service['setupTurnChangeListener']).toHaveBeenCalled();
            expect(service['setupMovementStateListener']).toHaveBeenCalled();
            expect(service['setupDebugModeListener']).toHaveBeenCalled();
            expect(service['setupHoverUpdateListener']).toHaveBeenCalled();
            expect(service['forceClearPath']).toHaveBeenCalled();
            expect(service['isInitialized']).toBeTrue();
        });

        it('should not re-initialize if already initialized', () => {
            // Set as already initialized
            service['isInitialized'] = true;

            // Spy on the private setup methods
            spyOn<any>(service, 'setupTurnChangeListener');
            spyOn<any>(service, 'forceClearPath');

            service.initialize();

            expect(service['setupTurnChangeListener']).not.toHaveBeenCalled();
            expect(service['forceClearPath']).not.toHaveBeenCalled();
        });

        it('should clear path if not my turn after initialization', () => {
            // Spy on the private setup methods
            spyOn<any>(service, 'setupTurnChangeListener');
            spyOn<any>(service, 'setupMovementStateListener');
            spyOn<any>(service, 'setupDebugModeListener');
            spyOn<any>(service, 'setupHoverUpdateListener');
            spyOn<any>(service, 'forceClearPath');

            // Set as not my turn
            gameStateMock.isMyTurn.and.returnValue(false);

            service.initialize();

            expect(service['forceClearPath']).toHaveBeenCalledTimes(2);
        });
    });

    describe('updateValidPositions', () => {
        it('should update valid positions and calculate path if hover position exists', () => {
            // Set a hover position
            service['hoverPosition'] = testPosition;
            service['isMyTurn'] = true;
            spyOn<any>(service, 'canShowPath').and.returnValue(true);
            spyOn<any>(service, 'calculateAndRenderPath');
            spyOn<any>(service, 'forceClearPath');

            service.updateValidPositions(validPositions);

            expect(service['validPositions']).toEqual(validPositions);
            expect(service['calculateAndRenderPath']).toHaveBeenCalledWith(testPosition);
            expect(service['forceClearPath']).not.toHaveBeenCalled();
        });

        it("should force clear path if can't show path", () => {
            service['hoverPosition'] = testPosition;
            service['isMyTurn'] = true;
            spyOn<any>(service, 'canShowPath').and.returnValue(false);
            spyOn<any>(service, 'calculateAndRenderPath');
            spyOn<any>(service, 'forceClearPath');

            service.updateValidPositions(validPositions);

            expect(service['validPositions']).toEqual(validPositions);
            expect(service['calculateAndRenderPath']).not.toHaveBeenCalled();
            expect(service['forceClearPath']).toHaveBeenCalled();
        });

        it('should force clear path if not my turn', () => {
            service['isMyTurn'] = false;
            spyOn<any>(service, 'forceClearPath');

            service.updateValidPositions(validPositions);

            expect(service['validPositions']).toEqual(validPositions);
            expect(service['forceClearPath']).toHaveBeenCalled();
        });
    });

    describe('onHover', () => {
        it('should update hover position and publish to subject when can show path', () => {
            service['isMyTurn'] = true;
            spyOn<any>(service, 'canShowPath').and.returnValue(true);
            spyOn<any>(service, 'forceClearPath');
            spyOn(service['hoverUpdate$'], 'next');

            service.onHover(testPosition);

            expect(service['hoverPosition']).toEqual(testPosition);
            expect(service['hoverUpdate$'].next).toHaveBeenCalledWith(testPosition);
            expect(service['forceClearPath']).not.toHaveBeenCalled();
        });

        it("should force clear path if can't show path", () => {
            service['isMyTurn'] = true;
            spyOn<any>(service, 'canShowPath').and.returnValue(false);
            spyOn<any>(service, 'forceClearPath');
            spyOn(service['hoverUpdate$'], 'next');

            service.onHover(testPosition);

            expect(service['hoverPosition']).toEqual(testPosition);
            expect(service['hoverUpdate$'].next).not.toHaveBeenCalled();
            expect(service['forceClearPath']).toHaveBeenCalled();
        });

        it('should force clear path if not my turn', () => {
            service['isMyTurn'] = false;
            spyOn<any>(service, 'forceClearPath');

            service.onHover(testPosition);

            expect(service['forceClearPath']).toHaveBeenCalled();
        });
    });

    describe('onHoverEnd', () => {
        it('should clear hover position and force clear path', () => {
            service['hoverPosition'] = testPosition;
            spyOn<any>(service, 'forceClearPath');

            service.onHoverEnd();

            expect(service['hoverPosition']).toBeNull();
            expect(service['forceClearPath']).toHaveBeenCalled();
        });
    });

    describe('clearAllPaths', () => {
        it('should clear hover position and force clear path', () => {
            service['hoverPosition'] = testPosition;
            spyOn<any>(service, 'forceClearPath');

            service.clearAllPaths();

            expect(service['hoverPosition']).toBeNull();
            expect(service['forceClearPath']).toHaveBeenCalled();
        });
    });

    describe('forceClearTurnEnd', () => {
        it('should clear state and call forceClearPath multiple times', () => {
            service['hoverPosition'] = testPosition;
            service['isMyTurn'] = true;
            service['isHoverPathEnabled'] = true;

            spyOn<any>(service, 'forceClearPath');
            jasmine.clock().install();

            service.forceClearTurnEnd();

            expect(service['hoverPosition']).toBeNull();
            expect(service['isMyTurn']).toBeFalse();
            expect(service['isHoverPathEnabled']).toBeFalse();
            expect(service['forceClearPath']).toHaveBeenCalledTimes(1);

            // Check the timeouts
            jasmine.clock().tick(IMMEDIATE_TIMEOUT);
            expect(service['forceClearPath']).toHaveBeenCalledTimes(2);

            jasmine.clock().tick(SECONDARY_CLEAR_TIMEOUT);
            expect(service['forceClearPath']).toHaveBeenCalledTimes(FORCE_CLEAR_CALL_COUNT);

            jasmine.clock().uninstall();
        });
    });

    describe('private methods', () => {
        describe('canShowPath', () => {
            it('should return true when all conditions are met', () => {
                service['isHoverPathEnabled'] = true;
                service['isMyTurn'] = true;
                spyOn<any>(service, 'isPlayerInIdleState').and.returnValue(true);
                debugModeServiceMock.isDebugModeEnabled.set(false);

                const result = service['canShowPath']();

                expect(result).toBeTrue();
            });

            it('should return false when hover path is disabled', () => {
                service['isHoverPathEnabled'] = false;
                service['isMyTurn'] = true;
                spyOn<any>(service, 'isPlayerInIdleState').and.returnValue(true);
                debugModeServiceMock.isDebugModeEnabled.set(false);

                const result = service['canShowPath']();

                expect(result).toBeFalse();
            });

            it('should return false when not my turn', () => {
                service['isHoverPathEnabled'] = true;
                service['isMyTurn'] = false;
                spyOn<any>(service, 'isPlayerInIdleState').and.returnValue(true);
                debugModeServiceMock.isDebugModeEnabled.set(false);

                const result = service['canShowPath']();

                expect(result).toBeFalse();
            });

            it('should return false when player is not in idle state', () => {
                service['isHoverPathEnabled'] = true;
                service['isMyTurn'] = true;
                spyOn<any>(service, 'isPlayerInIdleState').and.returnValue(false);
                debugModeServiceMock.isDebugModeEnabled.set(false);

                const result = service['canShowPath']();

                expect(result).toBeFalse();
            });

            it('should return false when debug mode is enabled', () => {
                service['isHoverPathEnabled'] = true;
                service['isMyTurn'] = true;
                spyOn<any>(service, 'isPlayerInIdleState').and.returnValue(true);
                debugModeServiceMock.isDebugModeEnabled.set(true);

                const result = service['canShowPath']();

                expect(result).toBeFalse();
            });
        });

        describe('isPlayerInIdleState', () => {
            it('should return true when player is in idle state', () => {
                canvasControllerMock.movementState.set(PlayerMovementState.Idle);

                const result = service['isPlayerInIdleState']();

                expect(result).toBeTrue();
            });

            it('should return false when player is not in idle state', () => {
                canvasControllerMock.movementState.set(PlayerMovementState.Moving);

                const result = service['isPlayerInIdleState']();

                expect(result).toBeFalse();
            });
        });

        describe('calculateAndRenderPath', () => {
            it('should calculate and render path when all conditions are met', () => {
                service['isMyTurn'] = true;
                service['validPositions'] = validPositions;
                spyOn<any>(service, 'canShowPath').and.returnValue(true);
                spyOn<any>(service, 'forceClearPath');

                service['calculateAndRenderPath'](testPosition);

                expect(pathCalculatorMock.findShortestPath).toHaveBeenCalledWith(testPlayer.position, testPosition, validPositions);
                expect(pathRendererMock.update).toHaveBeenCalledWith(testPath);
                expect(service['forceClearPath']).not.toHaveBeenCalled();
            });

            it('should clear path when not my turn', () => {
                service['isMyTurn'] = false;
                spyOn<any>(service, 'forceClearPath');

                service['calculateAndRenderPath'](testPosition);

                expect(pathCalculatorMock.findShortestPath).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });

            it('should clear path when cannot show path', () => {
                service['isMyTurn'] = true;
                spyOn<any>(service, 'canShowPath').and.returnValue(false);
                spyOn<any>(service, 'forceClearPath');

                service['calculateAndRenderPath'](testPosition);

                expect(pathCalculatorMock.findShortestPath).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });

            it('should clear path when no valid positions', () => {
                service['isMyTurn'] = true;
                service['validPositions'] = [];
                spyOn<any>(service, 'canShowPath').and.returnValue(true);
                spyOn<any>(service, 'forceClearPath');

                service['calculateAndRenderPath'](testPosition);

                expect(pathCalculatorMock.findShortestPath).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });

            it('should clear path when no player ID', () => {
                service['isMyTurn'] = true;
                service['validPositions'] = validPositions;
                spyOn<any>(service, 'canShowPath').and.returnValue(true);
                spyOn<any>(service, 'forceClearPath');
                gameStateMock.myPlayerId.and.returnValue(null);

                service['calculateAndRenderPath'](testPosition);

                expect(pathCalculatorMock.findShortestPath).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });

            it('should clear path when player not found', () => {
                service['isMyTurn'] = true;
                service['validPositions'] = validPositions;
                spyOn<any>(service, 'canShowPath').and.returnValue(true);
                spyOn<any>(service, 'forceClearPath');

                // Create a complete Player object for the other player
                const otherPlayer: Player = {
                    id: 'otherPlayer',
                    position: { row: 0, col: 0 },
                    name: 'Other Player',
                    avatar: Avatar.RedWarrior,
                    spawnPoint: { row: 0, col: 0 },
                    attributeModifier: Attribute.Defense,
                    attributes: defaultAttributes,
                    maxAttributes: defaultAttributes,
                    combatsWon: 0,
                    hasAbandoned: false,
                    actionsPerRound: 3,
                };

                playerServiceMock.getPlayers.and.returnValue([otherPlayer]);

                service['calculateAndRenderPath'](testPosition);

                expect(pathCalculatorMock.findShortestPath).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });

            it('should clear path when path is empty', () => {
                service['isMyTurn'] = true;
                service['validPositions'] = validPositions;
                spyOn<any>(service, 'canShowPath').and.returnValue(true);
                spyOn<any>(service, 'forceClearPath');
                pathCalculatorMock.findShortestPath.and.returnValue(emptyPathResult);

                service['calculateAndRenderPath'](testPosition);

                expect(pathCalculatorMock.findShortestPath).toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });
        });

        describe('setupHoverUpdateListener', () => {
            it('should setup subscription and calculate path on hover updates when can show path', () => {
                spyOn<any>(service, 'calculateAndRenderPath');
                spyOn<any>(service, 'canShowPath').and.returnValue(true);
                spyOn<any>(service, 'forceClearPath');

                service['isMyTurn'] = true;

                // Call the method explicitly to test it
                service['setupHoverUpdateListener']();

                // Trigger an update
                service['hoverUpdate$'].next(testPosition);

                expect(service['calculateAndRenderPath']).toHaveBeenCalledWith(testPosition);
                expect(service['forceClearPath']).not.toHaveBeenCalled();
            });

            it('should clear path when not my turn on hover update', () => {
                spyOn<any>(service, 'calculateAndRenderPath');
                spyOn<any>(service, 'forceClearPath');

                service['isMyTurn'] = false;

                // Call the method explicitly to test it
                service['setupHoverUpdateListener']();

                // Trigger an update
                service['hoverUpdate$'].next(testPosition);

                expect(service['calculateAndRenderPath']).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });

            it('should clear path when cannot show path on hover update', () => {
                spyOn<any>(service, 'calculateAndRenderPath');
                spyOn<any>(service, 'canShowPath').and.returnValue(false);
                spyOn<any>(service, 'forceClearPath');

                service['isMyTurn'] = true;

                // Call the method explicitly to test it
                service['setupHoverUpdateListener']();

                // Trigger an update
                service['hoverUpdate$'].next(testPosition);

                expect(service['calculateAndRenderPath']).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });
        });

        describe('setupTurnChangeListener', () => {
            it('should handle turn change to true', () => {
                spyOn<any>(service, 'isPlayerInIdleState').and.returnValue(true);
                spyOn<any>(service, 'forceClearPath');

                // Set initial state
                service['isMyTurn'] = false;

                // Call the method explicitly to test it
                service['setupTurnChangeListener']();

                // Simulate turn change
                isMyTurnSignal.set(true);

                expect(service['isMyTurn']).toBeTrue();
                expect(service['isHoverPathEnabled']).toBeTrue();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });

            it('should handle turn change to false', () => {
                spyOn<any>(service, 'forceClearPath');
                spyOn<any>(service, 'forceClearTurnEnd');

                // Set initial state
                service['isMyTurn'] = true;

                // Call the method explicitly to test it
                service['setupTurnChangeListener']();

                // Simulate turn change
                isMyTurnSignal.set(false);

                expect(service['isMyTurn']).toBeFalse();
                expect(service['hoverPosition']).toBeNull();
                expect(service['validPositions']).toEqual([]);
                expect(service['isHoverPathEnabled']).toBeFalse();
                expect(service['forceClearPath']).toHaveBeenCalled();
                expect(service['forceClearTurnEnd']).toHaveBeenCalled();

                // Check timeout call
                jasmine.clock().install();
                jasmine.clock().tick(IMMEDIATE_TIMEOUT);
                expect(service['forceClearPath']).toHaveBeenCalledTimes(FORCE_CLEAR_CALL_COUNT);
                jasmine.clock().uninstall();
            });
        });

        describe('setupMovementStateListener', () => {
            it('should handle movement state change to idle', () => {
                spyOn<any>(service, 'calculateAndRenderPath');
                spyOn<any>(service, 'canShowPath').and.returnValue(true);
                spyOn<any>(service, 'forceClearPath');

                // Set initial state
                service['isMyTurn'] = true;
                service['hoverPosition'] = testPosition;

                // Call the method explicitly to test it
                service['setupMovementStateListener']();

                // Simulate movement state change
                movementStateSignal.set(PlayerMovementState.Idle);

                expect(service['isHoverPathEnabled']).toBeTrue();
                expect(service['calculateAndRenderPath']).toHaveBeenCalledWith(testPosition);
                expect(service['forceClearPath']).not.toHaveBeenCalled();
            });

            it('should force clear path when movement state changes to moving', () => {
                spyOn<any>(service, 'calculateAndRenderPath');
                spyOn<any>(service, 'forceClearPath');

                // Set initial state
                service['isMyTurn'] = true;

                // Call the method explicitly to test it
                service['setupMovementStateListener']();

                // Simulate movement state change
                movementStateSignal.set(PlayerMovementState.Moving);

                expect(service['isHoverPathEnabled']).toBeFalse();
                expect(service['calculateAndRenderPath']).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });

            it('should force clear path when not my turn', () => {
                spyOn<any>(service, 'calculateAndRenderPath');
                spyOn<any>(service, 'forceClearPath');

                // Set initial state
                service['isMyTurn'] = false;

                // Call the method explicitly to test it
                service['setupMovementStateListener']();

                // Simulate movement state change
                movementStateSignal.set(PlayerMovementState.Idle);

                expect(service['calculateAndRenderPath']).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });
        });

        describe('setupDebugModeListener', () => {
            it('should calculate and render path when debug mode is disabled and can show path', () => {
                spyOn<any>(service, 'calculateAndRenderPath');
                spyOn<any>(service, 'canShowPath').and.returnValue(true);
                spyOn<any>(service, 'forceClearPath');

                // Set initial state
                service['isMyTurn'] = true;
                service['hoverPosition'] = testPosition;

                // Call the method explicitly to test it
                service['setupDebugModeListener']();

                // Simulate debug mode change
                isDebugModeEnabledSignal.set(false);

                expect(service['calculateAndRenderPath']).toHaveBeenCalledWith(testPosition);
                expect(service['forceClearPath']).not.toHaveBeenCalled();
            });

            it('should force clear path when debug mode is enabled', () => {
                spyOn<any>(service, 'calculateAndRenderPath');
                spyOn<any>(service, 'forceClearPath');

                // Set initial state
                service['isMyTurn'] = true;

                // Call the method explicitly to test it
                service['setupDebugModeListener']();

                // Simulate debug mode change
                isDebugModeEnabledSignal.set(true);

                expect(service['calculateAndRenderPath']).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });

            it('should force clear path when not my turn', () => {
                spyOn<any>(service, 'calculateAndRenderPath');
                spyOn<any>(service, 'forceClearPath');

                // Set initial state
                service['isMyTurn'] = false;

                // Call the method explicitly to test it
                service['setupDebugModeListener']();

                // Simulate debug mode change
                isDebugModeEnabledSignal.set(false);

                expect(service['calculateAndRenderPath']).not.toHaveBeenCalled();
                expect(service['forceClearPath']).toHaveBeenCalled();
            });
        });

        describe('clearPath and forceClearPath', () => {
            it('should call update with empty array', () => {
                service['clearPath']();
                expect(pathRendererMock.update).toHaveBeenCalledWith([]);
            });

            it('should clear path and clear canvas context', () => {
                const mockContext = pathRendererMock.canvas?.getContext('2d');

                service['forceClearPath']();

                expect(pathRendererMock.update).toHaveBeenCalledWith([]);
                if (mockContext) {
                    expect(mockContext.clearRect).toHaveBeenCalled();
                }
            });

            it('should not throw if canvas is null', () => {
                (pathRendererMock as any).canvas = null;

                expect(() => {
                    service['forceClearPath']();
                }).not.toThrow();

                expect(pathRendererMock.update).toHaveBeenCalledWith([]);
            });
        });
    });
});
