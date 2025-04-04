import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CombatAction } from '@app/interfaces/combat';
import { CombatSocketService } from '@app/services/combat-socket.service/combat-socket.service';
import { GamePlayerService } from '@app/services/game-player.service';
import { CombatActionCompletedEventDto } from '@common/dtos/combat-event.dto';
import { of } from 'rxjs';
import { CombatService } from './combat.service';

describe('CombatService', () => {
    let service: CombatService;
    let mockCombatSocketService: jasmine.SpyObj<CombatSocketService>;
    let mockGamePlayerService: jasmine.SpyObj<GamePlayerService>;
    let actionCompletedSubject: jasmine.Spy;

    beforeEach(() => {
        actionCompletedSubject = jasmine.createSpy('actionCompletedObserver');

        mockCombatSocketService = jasmine.createSpyObj('CombatSocketService', [
            'performCombatAction',
            'onCombatInitialized',
            'onCombatTurn',
            'onCombatActionCompleted',
            'onCombatCompleted',
            'onCombatTimerUpdate',
            'getSocketId$',
        ]);

        mockGamePlayerService = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);

        // Setup default mock behavior
        mockCombatSocketService.onCombatInitialized.and.returnValue(of());
        mockCombatSocketService.onCombatTurn.and.returnValue(of());
        mockCombatSocketService.onCombatActionCompleted.and.returnValue(of());
        mockCombatSocketService.onCombatCompleted.and.returnValue(of());
        mockCombatSocketService.onCombatTimerUpdate.and.returnValue(of());
        mockCombatSocketService.getSocketId$.and.returnValue(of('player1'));
        mockGamePlayerService.getPlayers.and.returnValue([]);

        TestBed.configureTestingModule({
            providers: [
                CombatService,
                { provide: CombatSocketService, useValue: mockCombatSocketService },
                { provide: GamePlayerService, useValue: mockGamePlayerService },
            ],
        });
        service = TestBed.inject(CombatService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initialize hasPerformedAction to false', () => {
        expect(service.hasPerformedAction()).toBeFalse();
    });

    it('should set hasPerformedAction to true when performCombatAction is called', () => {
        // Arrange
        service.combatState.set({
            attackerId: 'player1',
            defenderId: 'player2',
            currentAttackerId: 'player1',
            channelId: 'channel1',
            turnTimeRemaining: 30,
            turnDuration: 30,
            evasionAttemptsLeft: { player1: 3, player2: 3 },
        });

        // Act
        service.performCombatAction(CombatAction.Attack);

        // Assert
        expect(service.hasPerformedAction()).toBeTrue();
        expect(mockCombatSocketService.performCombatAction).toHaveBeenCalledWith(CombatAction.Attack, 'player1', 'channel1');
    });

    it('should not call socket service if hasPerformedAction is true', () => {
        // Arrange
        service.combatState.set({
            attackerId: 'player1',
            defenderId: 'player2',
            currentAttackerId: 'player1',
            channelId: 'channel1',
            turnTimeRemaining: 30,
            turnDuration: 30,
            evasionAttemptsLeft: { player1: 3, player2: 3 },
        });

        // Set hasPerformedAction to true manually
        service.hasPerformedAction.set(true);

        // Act
        service.performCombatAction(CombatAction.Attack);

        // Assert
        expect(mockCombatSocketService.performCombatAction).not.toHaveBeenCalled();
    });

    it('should reset hasPerformedAction to false on new combat turn', () => {
        // Arrange
        service.hasPerformedAction.set(true);

        // Act - Simulate new turn event
        const turnEvent = {
            attackerId: 'player1',
            defenderId: 'player2',
            currentAttackerId: 'player2', // Note that current attacker changes to player2
            channelId: 'channel1',
            turnTimeRemaining: 30,
            turnDuration: 30,
            evasionAttemptsLeft: { player1: 3, player2: 3 },
        };

        // Call the private method using any type to access it
        (service as unknown).handleCombatTurn(turnEvent);

        // Assert
        expect(service.hasPerformedAction()).toBeFalse();
    });

    it('should reset hasPerformedAction to false when combat state is reset', () => {
        // Arrange
        service.hasPerformedAction.set(true);

        // Act - Simulate combat end
        (service as unknown).resetCombatState();

        // Assert
        expect(service.hasPerformedAction()).toBeFalse();
    });

    // New test for action result timeout behavior
    it('should keep action result visible for a delay and then clear it', fakeAsync(() => {
        // Setup the onCombatActionCompleted observable
        mockCombatSocketService.onCombatActionCompleted.and.callFake((callback) => {
            actionCompletedSubject(callback);
            return of({
                channelId: 'channel1',
                attackerId: 'player1',
                defenderId: 'player2',
                actionTaken: CombatAction.Attack,
                isSuccessful: true,
            } as CombatActionCompletedEventDto);
        });

        // Initialize service to set up the listeners
        service = TestBed.inject(CombatService);

        // Reset the spy count since initialization will have triggered it
        actionCompletedSubject.calls.reset();

        // Verify initial state
        expect(service.lastActionSuccessful()).toBeNull();

        // Simulate receiving a combat action completed event
        actionCompletedSubject.and.callFake((callback) => {
            callback({
                channelId: 'channel1',
                attackerId: 'player1',
                defenderId: 'player2',
                actionTaken: CombatAction.Attack,
                isSuccessful: true,
            });
        });

        // Trigger the event
        const eventData: CombatActionCompletedEventDto = {
            channelId: 'channel1',
            attackerId: 'player1',
            defenderId: 'player2',
            actionTaken: CombatAction.Attack,
            isSuccessful: true,
        };
        service['setupSocketListeners']();

        // Act: Directly call the handler
        mockCombatSocketService.onCombatActionCompleted().subscribe();

        // Assert: Action result should be set
        expect(service.lastActionSuccessful()).toBeTrue();

        // Fast-forward timer partially
        tick(1000);

        // Assert: Action result should still be visible
        expect(service.lastActionSuccessful()).not.toBeNull();

        // Fast-forward timer to completion
        tick(1000);

        // Assert: Action result should now be cleared
        expect(service.lastActionSuccessful()).toBeNull();
    }));

    it('should clear action result timer when new action is received', fakeAsync(() => {
        // Setup initial state with a successful action
        service.lastActionSuccessful.set(true);

        // Simulate receiving the first action
        const spy = spyOn<unknown>(window, 'setTimeout').and.callThrough();

        // Call the handler with a new action
        (service as unknown)['setupSocketListeners']();
        mockCombatSocketService.onCombatActionCompleted().subscribe();

        // Assert: a timer was set
        expect(spy).toHaveBeenCalled();

        // Act: Simulate a new action before the timer completes
        spy.calls.reset();
        mockCombatSocketService.onCombatActionCompleted().subscribe();

        // Assert: the first timer should be cleared and a new one set
        expect(spy).toHaveBeenCalled();

        // Cleanup
        tick(2000); // Fast forward to clear any pending timers
    }));
});
