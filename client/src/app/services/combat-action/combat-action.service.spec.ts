/* eslint-disable @typescript-eslint/no-explicit-any */
import { DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CombatAction } from '@app/enums/combat.enum';
import { CombatNotificationService } from '@app/services/combat-notification/combat-notification.service';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { CombatStateService } from '@app/services/combat-state/combat-state.service';
import {
    CombatActionCompletedEventDto,
    CombatActionType,
    CombatCompletedEventDto,
    CombatEndReasonType,
    CombatEvasionAttemptsUpdatedDto,
    CombatInitializedEventDto,
    CombatTimerUpdateDto,
    CombatTurnEventDto,
} from '@common/dtos/combat-event.dto';
import { Subject } from 'rxjs';
import { CombatActionService } from './combat-action.service';

fdescribe('CombatActionService', () => {
    let service: CombatActionService;
    let combatSocketMock: jasmine.SpyObj<CombatSocketService>;
    let combatStateMock: jasmine.SpyObj<CombatStateService>;
    let destroyRefMock: jasmine.SpyObj<DestroyRef>;
    let combatNotificationServiceMock: jasmine.SpyObj<CombatNotificationService>;

    // Constants
    const MOCK_PLAYER_ID = 'player-123';
    const MOCK_CHANNEL_ID = 'channel-456';
    const MOCK_TURN_DURATION = 30;
    const MOCK_TIMER_REMAINING = 15;

    // Subjects to simulate socket events
    let combatInitializedSubject: Subject<CombatInitializedEventDto>;
    let combatTurnSubject: Subject<CombatTurnEventDto>;
    let combatActionCompletedSubject: Subject<CombatActionCompletedEventDto>;
    let combatCompletedSubject: Subject<CombatCompletedEventDto>;
    let combatTimerUpdateSubject: Subject<CombatTimerUpdateDto>;
    let evasionAttemptsSubject: Subject<CombatEvasionAttemptsUpdatedDto>;
    let socketIdSubject: Subject<string | null>;

    // Mock data
    const mockCombatState = {
        attackerId: 'attacker123',
        defenderId: 'defender456',
        currentAttackerId: 'attacker123',
        channelId: MOCK_CHANNEL_ID,
        turnTimeRemaining: MOCK_TURN_DURATION,
        turnDuration: MOCK_TURN_DURATION,
        evasionAttemptsLeft: { attacker123: 2, defender456: 2 },
    };

    beforeEach(() => {
        // Initialize subjects
        combatInitializedSubject = new Subject<CombatInitializedEventDto>();
        combatTurnSubject = new Subject<CombatTurnEventDto>();
        combatActionCompletedSubject = new Subject<CombatActionCompletedEventDto>();
        combatCompletedSubject = new Subject<CombatCompletedEventDto>();
        combatTimerUpdateSubject = new Subject<CombatTimerUpdateDto>();
        evasionAttemptsSubject = new Subject<CombatEvasionAttemptsUpdatedDto>();
        socketIdSubject = new Subject<string | null>();

        // Create mock services
        combatSocketMock = jasmine.createSpyObj('CombatSocketService', [
            'onCombatInitialized',
            'onCombatTurn',
            'onCombatActionCompleted',
            'onCombatCompleted',
            'onCombatTimerUpdate',
            'onEvasionAttemptsUpdated',
            'getSocketId$',
            'performCombatAction',
        ]);

        combatStateMock = jasmine.createSpyObj('CombatStateService', [
            'combatState',
            'playerId',
            'hasPerformedAction',
            'setHasPerformedAction',
            'setActionResult',
            'setCombatEndReason',
            'resetCombatState',
            'updateTurnTimeRemaining',
            'updateCombatState',
            'setPlayerId',
        ]);

        destroyRefMock = jasmine.createSpyObj('DestroyRef', ['onDestroy']);
        destroyRefMock.onDestroy.and.callFake((cb) => cb);

        combatNotificationServiceMock = jasmine.createSpyObj('CombatNotificationService', ['initialize']);

        // Configure mock return values
        combatSocketMock.onCombatInitialized.and.returnValue(combatInitializedSubject.asObservable());
        combatSocketMock.onCombatTurn.and.returnValue(combatTurnSubject.asObservable());
        combatSocketMock.onCombatActionCompleted.and.returnValue(combatActionCompletedSubject.asObservable());
        combatSocketMock.onCombatCompleted.and.returnValue(combatCompletedSubject.asObservable());
        combatSocketMock.onCombatTimerUpdate.and.returnValue(combatTimerUpdateSubject.asObservable());
        combatSocketMock.onEvasionAttemptsUpdated.and.returnValue(evasionAttemptsSubject.asObservable());
        combatSocketMock.getSocketId$.and.returnValue(socketIdSubject.asObservable());

        combatStateMock.combatState.and.returnValue(mockCombatState);
        combatStateMock.playerId.and.returnValue(MOCK_PLAYER_ID);
        combatStateMock.hasPerformedAction.and.returnValue(false);

        TestBed.configureTestingModule({
            providers: [
                CombatActionService,
                { provide: CombatSocketService, useValue: combatSocketMock },
                { provide: CombatStateService, useValue: combatStateMock },
                { provide: DestroyRef, useValue: destroyRefMock },
                { provide: CombatNotificationService, useValue: combatNotificationServiceMock },
            ],
        });

        service = TestBed.inject(CombatActionService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('constructor', () => {
        it('should set up all socket listeners', () => {
            expect(combatSocketMock.onCombatInitialized).toHaveBeenCalled();
            expect(combatSocketMock.onCombatTurn).toHaveBeenCalled();
            expect(combatSocketMock.onCombatActionCompleted).toHaveBeenCalled();
            expect(combatSocketMock.onCombatCompleted).toHaveBeenCalled();
            expect(combatSocketMock.onCombatTimerUpdate).toHaveBeenCalled();
            expect(combatSocketMock.onEvasionAttemptsUpdated).toHaveBeenCalled();
            expect(combatSocketMock.getSocketId$).toHaveBeenCalled();
        });

        it('should initialize the combat notification service', () => {
            expect(combatNotificationServiceMock.initialize).toHaveBeenCalled();
        });
    });

    describe('performCombatAction', () => {
        it('should send combat action to socket if conditions are met', () => {
            // Act
            service.performCombatAction(CombatAction.Attack);

            // Assert
            expect(combatSocketMock.performCombatAction).toHaveBeenCalledWith(CombatAction.Attack, MOCK_PLAYER_ID, MOCK_CHANNEL_ID);
            expect(combatStateMock.setHasPerformedAction).toHaveBeenCalledWith(true);
        });

        it('should not perform action if combat state is null', () => {
            // Arrange
            combatStateMock.combatState.and.returnValue(null);

            // Act
            service.performCombatAction(CombatAction.Attack);

            // Assert
            expect(combatSocketMock.performCombatAction).not.toHaveBeenCalled();
            expect(combatStateMock.setHasPerformedAction).not.toHaveBeenCalled();
        });

        it('should not perform action if player ID is null', () => {
            // Arrange
            combatStateMock.playerId.and.returnValue(null);

            // Act
            service.performCombatAction(CombatAction.Attack);

            // Assert
            expect(combatSocketMock.performCombatAction).not.toHaveBeenCalled();
            expect(combatStateMock.setHasPerformedAction).not.toHaveBeenCalled();
        });

        it('should not perform action if player has already performed an action', () => {
            // Arrange
            combatStateMock.hasPerformedAction.and.returnValue(true);

            // Act
            service.performCombatAction(CombatAction.Attack);

            // Assert
            expect(combatSocketMock.performCombatAction).not.toHaveBeenCalled();
            expect(combatStateMock.setHasPerformedAction).not.toHaveBeenCalled();
        });
    });

    describe('socket event handlers', () => {
        it('should handle combat initialized event', () => {
            // Arrange
            const initializedEvent: CombatInitializedEventDto = {
                attackerId: 'attacker123',
                defenderId: 'defender456',
                currentAttackerId: 'attacker123',
                channelId: 'channel456',
                turnTimeRemaining: MOCK_TURN_DURATION,
                turnDuration: MOCK_TURN_DURATION,
                evasionAttemptsLeft: { attacker123: 2, defender456: 2 },
            };

            // Act
            combatInitializedSubject.next(initializedEvent);

            // Assert
            expect(combatStateMock.updateCombatState).toHaveBeenCalledWith(initializedEvent);
            expect(combatStateMock.setCombatEndReason).toHaveBeenCalledWith(null);
        });

        it('should handle combat turn event', () => {
            // Arrange
            const turnEvent: CombatTurnEventDto = {
                attackerId: 'attacker123',
                defenderId: 'defender456',
                currentAttackerId: 'defender456', // Switched roles
                channelId: 'channel456',
                turnTimeRemaining: MOCK_TURN_DURATION,
                turnDuration: MOCK_TURN_DURATION,
                evasionAttemptsLeft: { attacker123: 1, defender456: 2 },
            };

            // Act
            combatTurnSubject.next(turnEvent);

            // Assert
            expect(combatStateMock.updateCombatState).toHaveBeenCalledWith(turnEvent);
            expect(combatStateMock.setHasPerformedAction).toHaveBeenCalledWith(false);
        });

        it('should handle combat action completed event for player action', () => {
            // Arrange
            const actionCompletedEvent: CombatActionCompletedEventDto = {
                attackerId: MOCK_PLAYER_ID,
                defenderId: 'defender-456',
                channelId: 'channel-456',
                actionTaken: CombatAction.Attack,
                isSuccessful: true,
                actionType: CombatActionType.Manual,
            };

            // Act
            combatActionCompletedSubject.next(actionCompletedEvent);

            // Assert
            expect(combatStateMock.setActionResult).toHaveBeenCalledWith({
                isSuccessful: true,
                actionTaken: CombatAction.Attack,
                isPlayerAction: true,
                actionType: CombatActionType.Manual,
            });
        });

        it('should handle combat action completed event for opponent action', () => {
            // Arrange
            const actionCompletedEvent: CombatActionCompletedEventDto = {
                attackerId: 'opponent-123',
                defenderId: MOCK_PLAYER_ID,
                channelId: 'channel-456',
                actionTaken: CombatAction.Attack,
                isSuccessful: true,
                actionType: CombatActionType.Manual,
            };

            // Act
            combatActionCompletedSubject.next(actionCompletedEvent);

            // Assert
            expect(combatStateMock.setActionResult).toHaveBeenCalledWith({
                isSuccessful: true,
                actionTaken: CombatAction.Attack,
                isPlayerAction: false,
                actionType: CombatActionType.Manual,
            });
        });

        it('should handle combat completed event', () => {
            // Arrange
            const combatCompletedEvent: CombatCompletedEventDto = {
                endReason: CombatEndReasonType.PlayerVictory,
                channelId: 'channel-456',
                attackerId: 'attacker-123',
                defenderId: 'defender-456',
            };

            // Act
            combatCompletedSubject.next(combatCompletedEvent);

            // Assert
            expect(combatStateMock.setCombatEndReason).toHaveBeenCalledWith(CombatEndReasonType.PlayerVictory);
            expect(combatStateMock.resetCombatState).toHaveBeenCalled();
        });

        it('should handle combat timer update event', () => {
            // Arrange
            const timerUpdateEvent: CombatTimerUpdateDto = {
                channelId: 'channel-456',
                turnTimeRemaining: MOCK_TIMER_REMAINING,
            };

            // Act
            combatTimerUpdateSubject.next(timerUpdateEvent);

            // Assert
            expect(combatStateMock.updateTurnTimeRemaining).toHaveBeenCalledWith(MOCK_TIMER_REMAINING);
        });

        it('should handle evasion attempts updated event', () => {
            // Arrange
            const evasionUpdatedEvent: CombatEvasionAttemptsUpdatedDto = {
                channelId: 'channel456',
                attackerId: 'attacker123',
                defenderId: 'defender456',
                playerId: 'attacker123',
                evasionAttemptsLeft: { attacker123: 1, defender456: 2 },
            };

            // Act
            evasionAttemptsSubject.next(evasionUpdatedEvent);

            // Assert
            expect(combatStateMock.updateCombatState).toHaveBeenCalledWith({
                ...mockCombatState,
                evasionAttemptsLeft: { attacker123: 1, defender456: 2 },
            });
        });

        it('should handle player ID update', () => {
            // Arrange
            const newPlayerId = 'new-player-456';

            // Act
            socketIdSubject.next(newPlayerId);

            // Assert
            expect(combatStateMock.setPlayerId).toHaveBeenCalledWith(newPlayerId);
        });
    });
});
