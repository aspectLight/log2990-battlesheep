/* 
import { signal } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActionParameters, GameplayAction, PerformActionRequest } from '@app/interfaces/action/gameplay-action.interface';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { GameplayActionSocketService } from '@app/services/gameplay-action-socket/gameplay-action-socket.service';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { Subject } from 'rxjs';
import { GameplayActionService } from './gameplay-action.service';

fdescribe('GameplayActionService', () => {
    let service: GameplayActionService;
    let mockGameplayActionSocketService: jasmine.SpyObj<GameplayActionSocketService>;
    let mockGameStateService: jasmine.SpyObj<GameStateService>;
    let actionsSubject: Subject<GameplayAction[]>;

    // Constants
    const ACTION_TIMEOUT_MS = 500;

    const mockActions: GameplayAction[] = [
        {
            type: GameplayActionType.AttackPlayer,
            targetPosition: { row: 1, col: 2 },
        },
        {
            type: GameplayActionType.ToggleDoor,
            targetPosition: { row: 3, col: 4 },
        },
    ];

    beforeEach(() => {
        actionsSubject = new Subject<GameplayAction[]>();

        mockGameplayActionSocketService = jasmine.createSpyObj('GameplayActionSocketService', [
            'performAction',
            'getAvailableActionsUpdates',
            'requestAvailableActions',
        ]);

        mockGameplayActionSocketService.getAvailableActionsUpdates.and.returnValue(actionsSubject.asObservable());

        mockGameStateService = jasmine.createSpyObj('GameStateService', [], {
            currentPlayerId: signal('player-1'),
            sessionId: signal('session-1'),
        });

        TestBed.configureTestingModule({
            providers: [
                GameplayActionService,
                { provide: GameplayActionSocketService, useValue: mockGameplayActionSocketService },
                { provide: GameStateService, useValue: mockGameStateService },
            ],
        });

        service = TestBed.inject(GameplayActionService);

        // Emit initial actions to set up the service
        actionsSubject.next(mockActions);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initialize with available actions from socket service', () => {
        // Assert
        expect(service.availableActions()).toEqual(mockActions);
    });

    it('should call socket service with correct parameters when performAction is called', () => {
        // Arrange
        const targetPosition: GridCoordinateDto = { row: 5, col: 6 };
        const params: ActionParameters = {
            type: GameplayActionType.AttackPlayer,
            targetPosition,
        };

        // Expected request
        const expectedRequest: PerformActionRequest = {
            actionId: `${GameplayActionType.AttackPlayer}_${targetPosition.row}_${targetPosition.col}`,
            playerId: 'player-1',
            channelId: 'session-1',
            targetPosition,
            type: GameplayActionType.AttackPlayer,
        };

        // Mock setTimeout to execute callback immediately
        jasmine.clock().install();

        // Act
        service.performAction(params);

        // Assert
        expect(mockGameplayActionSocketService.performAction).toHaveBeenCalledWith(expectedRequest);

        // Fast-forward time to trigger the timeout
        jasmine.clock().tick(ACTION_TIMEOUT_MS);
        expect(service.actionInProgress()).toBeFalse();

        jasmine.clock().uninstall();
    });

    it('should not call socket service when player ID is missing', () => {
        // Reset TestBed for this test
        TestBed.resetTestingModule();

        // Arrange
        const targetPosition: GridCoordinateDto = { row: 5, col: 6 };
        const params: ActionParameters = {
            type: GameplayActionType.AttackPlayer,
            targetPosition,
        };

        // Create a new mock with null player ID
        const tempMockStateService = jasmine.createSpyObj('GameStateService', [], {
            currentPlayerId: signal(null),
            sessionId: signal('session-1'),
        });

        const tempActionSocketService = jasmine.createSpyObj('GameplayActionSocketService', [
            'performAction',
            'getAvailableActionsUpdates',
            'requestAvailableActions',
        ]);
        tempActionSocketService.getAvailableActionsUpdates.and.returnValue(new Subject<GameplayAction[]>().asObservable());

        // Configure TestBed with these mocks
        TestBed.configureTestingModule({
            providers: [
                GameplayActionService,
                { provide: GameStateService, useValue: tempMockStateService },
                { provide: GameplayActionSocketService, useValue: tempActionSocketService },
            ],
        });

        // Get service instance
        const tempService = TestBed.inject(GameplayActionService);

        // Act
        tempService.performAction(params);

        // Assert
        expect(tempActionSocketService.performAction).not.toHaveBeenCalled();
    });

    it('should not call socket service when session ID is missing', () => {
        // Reset TestBed for this test
        TestBed.resetTestingModule();

        // Arrange
        const targetPosition: GridCoordinateDto = { row: 5, col: 6 };
        const params: ActionParameters = {
            type: GameplayActionType.AttackPlayer,
            targetPosition,
        };

        // Create a new mock with null session ID
        const tempMockStateService = jasmine.createSpyObj('GameStateService', [], {
            currentPlayerId: signal('player-1'),
            sessionId: signal(null),
        });

        const tempActionSocketService = jasmine.createSpyObj('GameplayActionSocketService', [
            'performAction',
            'getAvailableActionsUpdates',
            'requestAvailableActions',
        ]);
        tempActionSocketService.getAvailableActionsUpdates.and.returnValue(new Subject<GameplayAction[]>().asObservable());

        // Configure TestBed with these mocks
        TestBed.configureTestingModule({
            providers: [
                GameplayActionService,
                { provide: GameStateService, useValue: tempMockStateService },
                { provide: GameplayActionSocketService, useValue: tempActionSocketService },
            ],
        });

        // Get service instance
        const tempService = TestBed.inject(GameplayActionService);

        // Act
        tempService.performAction(params);

        // Assert
        expect(tempActionSocketService.performAction).not.toHaveBeenCalled();
    });

    it('should use provided playerId and channelId if available', () => {
        // Arrange
        const targetPosition: GridCoordinateDto = { row: 5, col: 6 };
        const params: ActionParameters = {
            type: GameplayActionType.AttackPlayer,
            targetPosition,
            playerId: 'custom-player-id',
            channelId: 'custom-channel-id',
        };

        // Expected request
        const expectedRequest: PerformActionRequest = {
            actionId: `${GameplayActionType.AttackPlayer}_${targetPosition.row}_${targetPosition.col}`,
            playerId: 'custom-player-id',
            channelId: 'custom-channel-id',
            targetPosition,
            type: GameplayActionType.AttackPlayer,
        };

        // Act
        service.performAction(params);

        // Assert
        expect(mockGameplayActionSocketService.performAction).toHaveBeenCalledWith(expectedRequest);
    });

    it('should clear actions when setting availableActions to empty array', () => {
        // Act
        service.availableActions.set([]);

        // Assert
        expect(service.availableActions()).toEqual([]);
    });

    it('should update availableActions when new actions are received from socket', () => {
        // Arrange
        const newActions: GameplayAction[] = [
            {
                type: GameplayActionType.ToggleDoor,
                targetPosition: { row: 7, col: 8 },
            },
        ];

        // Act
        actionsSubject.next(newActions);

        // Assert
        expect(service.availableActions()).toEqual(newActions);
    });

    it('should set hasAvailableActions correctly based on available actions', () => {
        // Initial state - has actions
        expect(service.hasAvailableActions()).toBeTrue();

        // When actions are cleared
        service.availableActions.set([]);
        expect(service.hasAvailableActions()).toBeFalse();

        // When actions are added again
        actionsSubject.next(mockActions);
        expect(service.hasAvailableActions()).toBeTrue();
    });

    it('should request available actions when sessionId is set', fakeAsync(() => {
        // Reset TestBed for this test
        TestBed.resetTestingModule();

        // Create a new mock where we can control the session ID signal
        const sessionIdSignal = signal<string | null>(null);
        const tempMockStateService = jasmine.createSpyObj('GameStateService', [], {
            currentPlayerId: signal('player-1'),
            sessionId: sessionIdSignal,
        });

        // Create new mock for gameplayActionSocket
        const tempMockActionSocketService = jasmine.createSpyObj('GameplayActionSocketService', [
            'requestAvailableActions',
            'getAvailableActionsUpdates',
        ]);
        tempMockActionSocketService.getAvailableActionsUpdates.and.returnValue(new Subject<GameplayAction[]>().asObservable());

        // Configure TestBed with these mocks
        TestBed.configureTestingModule({
            providers: [
                GameplayActionService,
                { provide: GameStateService, useValue: tempMockStateService },
                { provide: GameplayActionSocketService, useValue: tempMockActionSocketService },
            ],
        });

        // Need to inject to trigger the effect
        TestBed.inject(GameplayActionService);

        // Initially, requestAvailableActions should not be called with null sessionId
        expect(tempMockActionSocketService.requestAvailableActions).not.toHaveBeenCalled();

        // Set the session ID
        sessionIdSignal.set('new-session-id');

        // Allow time for effect to run
        tick();

        // Assert that requestAvailableActions was called with the new sessionId
        expect(tempMockActionSocketService.requestAvailableActions).toHaveBeenCalledWith('new-session-id');
    }));
});

*/
