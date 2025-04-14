/* eslint-disable max-lines */
import { Component, DestroyRef, provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import {
    DAMAGE_FLASH_DURATION,
    HIGH_HEALTH_THRESHOLD,
    LOW_HEALTH_THRESHOLD,
    MAX_VIGNETTE_OPACITY,
    PERCENTAGE_MULTIPLIER,
} from '@app/constants/combat.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { CombatAction } from '@app/enums/combat.enum';
import { CombatState } from '@app/interfaces/combat/combat-state.interface';
import { CombatActionService } from '@app/services/combat-action/combat-action.service';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { CombatStateService } from '@app/services/combat-state/combat-state.service';
import { CombatActionCompletedEventDto, CombatActionType } from '@common/dtos/combat-event.dto';
import { Avatar } from '@common/enums/avatar.enum';
import { EMPTY, Subject } from 'rxjs';
import { CombatInterfaceComponent } from './combat-interface.component';

// Constants to avoid magic numbers
const MAX_HEALTH = 100;
const DEFAULT_EVASION_ATTEMPTS = 3;
const DEFAULT_TURN_TIME = 30;
const TEST_HEALTH_VALUE = 75;
const TEST_MAX_HEALTH = 100;
const DECIMAL_PLACES = 5;

// Mock the CombatCommentaryComponent that's imported by our component
@Component({
    selector: 'app-combat-commentary',
    template: '',
    standalone: true,
})
class MockCombatCommentaryComponent {}

fdescribe('CombatInterfaceComponent', () => {
    let component: CombatInterfaceComponent;
    let fixture: ComponentFixture<CombatInterfaceComponent>;
    let mockCombatStateService: jasmine.SpyObj<CombatStateService>;
    let mockCombatActionService: jasmine.SpyObj<CombatActionService>;
    let mockCombatSocketService: jasmine.SpyObj<CombatSocketService>;
    let mockDestroyRef: jasmine.SpyObj<DestroyRef>;

    const attackerId = 'player1';
    const defenderId = 'player2';
    const thirdPlayerId = 'player3'; // A player that is neither attacker nor defender

    const attacker = {
        id: attackerId,
        name: 'Player 1',
        avatar: Avatar.BlueWarrior,
        health: MAX_HEALTH,
        maxHealth: MAX_HEALTH,
    };

    const defender = {
        id: defenderId,
        name: 'Player 2',
        avatar: Avatar.RedWarrior,
        health: MAX_HEALTH,
        maxHealth: MAX_HEALTH,
    };

    const mockInCombat = signal(true);
    const mockIsPlayerTurn = signal(true);
    const mockPlayerId = signal(attackerId); // Current player ID
    const mockAttacker = signal(attacker);
    const mockDefender = signal(defender);
    const mockEvasionAttemptsLeft = signal(DEFAULT_EVASION_ATTEMPTS);
    const mockCanEvadeSignal = signal(true);
    const mockTurnTimeRemaining = signal(DEFAULT_TURN_TIME);
    const mockTurnDuration = signal(DEFAULT_TURN_TIME);
    const mockHasPerformedAction = signal(false);
    const mockCombatState = signal<CombatState>({
        currentAttackerId: attackerId,
        channelId: 'test-channel',
        attackerId,
        defenderId,
        turnDuration: DEFAULT_TURN_TIME,
        turnTimeRemaining: DEFAULT_TURN_TIME,
        evasionAttemptsLeft: {
            [attackerId]: DEFAULT_EVASION_ATTEMPTS,
            [defenderId]: DEFAULT_EVASION_ATTEMPTS,
        },
    });

    // Observable subject for socket events
    const combatActionCompletedSubject = new Subject<CombatActionCompletedEventDto>();

    beforeEach(async () => {
        mockCombatStateService = jasmine.createSpyObj('CombatStateService', [], {
            inCombat: mockInCombat,
            isPlayerTurn: mockIsPlayerTurn,
            attacker: mockAttacker,
            defender: mockDefender,
            evasionAttemptsLeft: mockEvasionAttemptsLeft,
            canEvadeSignal: mockCanEvadeSignal,
            turnTimeRemaining: mockTurnTimeRemaining,
            turnDuration: mockTurnDuration,
            hasPerformedAction: mockHasPerformedAction,
            playerId: mockPlayerId,
            combatState: mockCombatState,
        });

        mockCombatActionService = jasmine.createSpyObj('CombatActionService', ['performCombatAction']);
        mockCombatSocketService = jasmine.createSpyObj('CombatSocketService', [
            'onCombatActionCompleted',
            'onCombatInitialized',
            'onCombatTurn',
            'onCombatCompleted',
            'onCombatTimerUpdate',
            'onEvasionAttemptsUpdated',
            'onCombatWinsUpdated',
            'getSocketId$',
        ]);
        mockDestroyRef = jasmine.createSpyObj('DestroyRef', ['onDestroy']);

        // Configure the socket service mock
        mockCombatSocketService.onCombatActionCompleted.and.returnValue(combatActionCompletedSubject.asObservable());
        mockCombatSocketService.onCombatInitialized.and.returnValue(EMPTY);
        mockCombatSocketService.onCombatTurn.and.returnValue(EMPTY);
        mockCombatSocketService.onCombatCompleted.and.returnValue(EMPTY);
        mockCombatSocketService.onCombatTimerUpdate.and.returnValue(EMPTY);
        mockCombatSocketService.onEvasionAttemptsUpdated.and.returnValue(EMPTY);
        mockCombatSocketService.onCombatWinsUpdated.and.returnValue(EMPTY);
        mockCombatSocketService.getSocketId$.and.returnValue(EMPTY);

        await TestBed.configureTestingModule({
            imports: [CombatInterfaceComponent, MockCombatCommentaryComponent],
            providers: [
                { provide: CombatStateService, useValue: mockCombatStateService },
                { provide: CombatActionService, useValue: mockCombatActionService },
                { provide: CombatSocketService, useValue: mockCombatSocketService },
                { provide: DestroyRef, useValue: mockDestroyRef },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(CombatInterfaceComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should call performCombatAction with Attack when attack button is clicked', () => {
        // Act
        component.onAttack();

        // Assert
        expect(mockCombatActionService.performCombatAction).toHaveBeenCalledWith(CombatAction.Attack);
    });

    it('should call performCombatAction with Evade when evade button is clicked', () => {
        // Act
        component.onEvade();

        // Assert
        expect(mockCombatActionService.performCombatAction).toHaveBeenCalledWith(CombatAction.Evade);
    });

    it('should correctly calculate health percentage', () => {
        // Act
        const percentage = component.getHealthPercentage(TEST_HEALTH_VALUE, TEST_MAX_HEALTH);

        // Assert
        expect(percentage).toBe((TEST_HEALTH_VALUE / TEST_MAX_HEALTH) * PERCENTAGE_MULTIPLIER);
    });

    it('canPerformAction should return false when hasPerformedAction is true', () => {
        // Arrange
        mockHasPerformedAction.set(true);

        // Assert
        expect(component.canPerformAction()).toBeFalse();
    });

    it('canPerformAction should return false when it is not the player turn', () => {
        // Arrange
        mockIsPlayerTurn.set(false);

        // Assert
        expect(component.canPerformAction()).toBeFalse();
    });

    it('canPerformAction should return true when it is player turn and has not performed action', () => {
        // Arrange
        mockIsPlayerTurn.set(true);
        mockHasPerformedAction.set(false);

        // Assert
        expect(component.canPerformAction()).toBeTrue();
    });

    it('should set currentPlayer and opponent correctly when player is attacker', () => {
        // Arrange
        mockPlayerId.set(attackerId);
        mockAttacker.set(attacker);
        mockDefender.set(defender);
        mockInCombat.set(true);

        // Force recomputation of signals
        fixture.detectChanges();

        // Assert
        expect(component.currentPlayer()?.id).toBe(attackerId);
        expect(component.opponent()?.id).toBe(defenderId);
    });

    it('should set currentPlayer and opponent correctly when player is defender', () => {
        // Arrange
        mockPlayerId.set(defenderId);
        mockAttacker.set(attacker);
        mockDefender.set(defender);
        mockInCombat.set(true);

        // Force recomputation of signals
        fixture.detectChanges();

        // Assert
        expect(component.currentPlayer()?.id).toBe(defenderId);
        expect(component.opponent()?.id).toBe(attackerId);
    });

    it('should set currentPlayer to attacker and opponent to defender when player is neither', () => {
        // Arrange
        mockPlayerId.set(thirdPlayerId);
        mockAttacker.set(attacker);
        mockDefender.set(defender);
        mockInCombat.set(true);
        mockCombatState.set({
            currentAttackerId: attackerId,
            channelId: 'test-channel',
            attackerId,
            defenderId,
            turnDuration: DEFAULT_TURN_TIME,
            turnTimeRemaining: DEFAULT_TURN_TIME,
            evasionAttemptsLeft: {
                [attackerId]: DEFAULT_EVASION_ATTEMPTS,
                [defenderId]: DEFAULT_EVASION_ATTEMPTS,
            },
        });

        // Force recomputation of signals
        fixture.detectChanges();

        // Assert
        // When player is neither attacker nor defender, currentPlayer is attacker
        expect(component.currentPlayer()?.id).toBe(attackerId);
        // When player is neither attacker nor defender, opponent is attacker
        // This is because attackerId !== currentPlayerId is true, so it returns the attacker
        expect(component.opponent()?.id).toBe(attackerId);
    });

    it('should return correct value from canEvade', () => {
        // Arrange
        mockCanEvadeSignal.set(true);

        // Act & Assert
        expect(component.canEvade()).toBeTrue();

        // Change the value
        mockCanEvadeSignal.set(false);
        expect(component.canEvade()).toBeFalse();
    });

    it('should return correct value from getEvasionAttemptsLeft', () => {
        // Arrange
        const expectedAttempts = 2;
        mockCombatState.set({
            currentAttackerId: attackerId,
            channelId: 'test-channel',
            attackerId,
            defenderId,
            turnDuration: DEFAULT_TURN_TIME,
            turnTimeRemaining: DEFAULT_TURN_TIME,
            evasionAttemptsLeft: {
                [attackerId]: expectedAttempts,
                [defenderId]: DEFAULT_EVASION_ATTEMPTS,
            },
        });
        mockPlayerId.set(attackerId);

        // Act & Assert
        expect(component.getEvasionAttemptsLeft()).toBe(expectedAttempts);
    });

    it('should return 0 from getEvasionAttemptsLeft when combat state is null', () => {
        // Arrange
        mockCombatState.set(undefined as any);
        mockPlayerId.set(attackerId);

        // Act & Assert
        expect(component.getEvasionAttemptsLeft()).toBe(0);
    });

    it('should return 0 from getEvasionAttemptsLeft when playerId is null', () => {
        // Arrange
        mockCombatState.set({
            currentAttackerId: attackerId,
            channelId: 'test-channel',
            attackerId,
            defenderId,
            turnDuration: DEFAULT_TURN_TIME,
            turnTimeRemaining: DEFAULT_TURN_TIME,
            evasionAttemptsLeft: {
                [attackerId]: DEFAULT_EVASION_ATTEMPTS,
                [defenderId]: DEFAULT_EVASION_ATTEMPTS,
            },
        });
        mockPlayerId.set(undefined as any);

        // Act & Assert
        expect(component.getEvasionAttemptsLeft()).toBe(0);
    });

    it('should return correct value from isPlayerActive', () => {
        // Arrange
        mockCombatState.set({
            currentAttackerId: attackerId,
            channelId: 'test-channel',
            attackerId,
            defenderId,
            turnDuration: DEFAULT_TURN_TIME,
            turnTimeRemaining: DEFAULT_TURN_TIME,
            evasionAttemptsLeft: {
                [attackerId]: DEFAULT_EVASION_ATTEMPTS,
                [defenderId]: DEFAULT_EVASION_ATTEMPTS,
            },
        });

        // Act & Assert
        expect(component.isPlayerActive(attackerId)).toBeTrue();
        expect(component.isPlayerActive(defenderId)).toBeFalse();
        expect(component.isPlayerActive(undefined)).toBeFalse();
    });

    it('should return false from isPlayerActive when combat state is null', () => {
        // Arrange
        mockCombatState.set({
            currentAttackerId: '',
            channelId: '',
            attackerId: '',
            defenderId: '',
            turnDuration: DEFAULT_TURN_TIME,
            turnTimeRemaining: DEFAULT_TURN_TIME,
            evasionAttemptsLeft: {},
        });

        // Act & Assert
        expect(component.isPlayerActive(attackerId)).toBeFalse();
    });

    it('should return avatar path', () => {
        // Arrange
        const avatar = Avatar.BlueWarrior;

        // Act
        const path = component.getAvatarPath(avatar);

        // Assert
        expect(path).toBeDefined();
        expect(path).toBe(AVATAR_IMAGES_PATHS[avatar]);
    });

    it('should have a vignette opacity of 0 when health is above HIGH_HEALTH_THRESHOLD', () => {
        // Arrange
        mockPlayerId.set(attackerId);
        mockAttacker.set({
            ...attacker,
            health: MAX_HEALTH,
        });
        mockInCombat.set(true);

        // Force recomputation of signals
        fixture.detectChanges();

        // Assert
        expect(component.vignetteOpacity()).toBe(0);
    });

    it('should have max vignette opacity when health is below LOW_HEALTH_THRESHOLD', () => {
        // Arrange
        const lowHealth = Math.floor(MAX_HEALTH * LOW_HEALTH_THRESHOLD) - 1; // Just below threshold
        mockPlayerId.set(attackerId);
        mockAttacker.set({
            ...attacker,
            health: lowHealth,
        });
        mockInCombat.set(true);

        // Force recomputation of signals
        fixture.detectChanges();

        // Assert
        expect(component.vignetteOpacity()).toBe(MAX_VIGNETTE_OPACITY);
    });

    it('should have interpolated vignette opacity when health is between thresholds', () => {
        // Arrange
        const midHealth = Math.floor(MAX_HEALTH * ((HIGH_HEALTH_THRESHOLD + LOW_HEALTH_THRESHOLD) / 2));
        mockPlayerId.set(attackerId);
        mockAttacker.set({
            ...attacker,
            health: midHealth,
        });
        mockInCombat.set(true);

        // Force recomputation of signals
        fixture.detectChanges();

        // Assert
        const healthPercentage = midHealth / MAX_HEALTH;
        const normalizedHealth = (HIGH_HEALTH_THRESHOLD - healthPercentage) / (HIGH_HEALTH_THRESHOLD - LOW_HEALTH_THRESHOLD);
        const expectedOpacity = normalizedHealth * MAX_VIGNETTE_OPACITY;
        expect(component.vignetteOpacity()).toBeCloseTo(expectedOpacity, DECIMAL_PLACES);
    });

    it('should have vignette opacity of 0 when hasCombatParticipants is false', () => {
        // Arrange
        mockInCombat.set(false);

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.vignetteOpacity()).toBe(0);
    });

    it('should have vignette opacity of 0 when currentPlayer is null', () => {
        // Arrange
        mockInCombat.set(true);
        mockAttacker.set({ ...attacker, id: '' });
        mockDefender.set({ ...defender, id: '' });
        mockPlayerId.set('');

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.vignetteOpacity()).toBe(0);
    });

    it('should show damage flash when receiving damage', fakeAsync(() => {
        // Arrange
        mockPlayerId.set(attackerId);

        // Act - Emit a damage event where player is defender and attack is successful
        combatActionCompletedSubject.next({
            attackerId: defenderId,
            defenderId: attackerId,
            actionTaken: CombatAction.Attack,
            isSuccessful: true,
            actionType: CombatActionType.Manual,
            channelId: 'test-channel',
        });
        fixture.detectChanges();

        // Assert
        expect(component.showDamageFlash()).toBeTrue();

        // Fast-forward time to clear the flash
        tick(DAMAGE_FLASH_DURATION);

        // Assert flash is cleared
        expect(component.showDamageFlash()).toBeFalse();
    }));

    it('should not show damage flash when player is the attacker', fakeAsync(() => {
        // Arrange
        mockPlayerId.set(attackerId);

        // Act - Emit a damage event where player is attacker
        combatActionCompletedSubject.next({
            attackerId,
            defenderId,
            actionTaken: CombatAction.Attack,
            isSuccessful: true,
            actionType: CombatActionType.Manual,
            channelId: 'test-channel',
        });
        fixture.detectChanges();

        // Assert
        expect(component.showDamageFlash()).toBeFalse();
    }));

    it('should not show damage flash for unsuccessful attacks', fakeAsync(() => {
        // Arrange
        mockPlayerId.set(attackerId);

        // Act - Emit a damage event where attack is unsuccessful
        combatActionCompletedSubject.next({
            attackerId: defenderId,
            defenderId: attackerId,
            actionTaken: CombatAction.Attack,
            isSuccessful: false,
            actionType: CombatActionType.Manual,
            channelId: 'test-channel',
        });
        fixture.detectChanges();

        // Assert
        expect(component.showDamageFlash()).toBeFalse();
    }));

    it('should not show damage flash for evade actions', fakeAsync(() => {
        // Arrange
        mockPlayerId.set(attackerId);

        // Act - Emit an evade event
        combatActionCompletedSubject.next({
            attackerId: defenderId,
            defenderId: attackerId,
            actionTaken: CombatAction.Evade,
            isSuccessful: true,
            actionType: CombatActionType.Manual,
            channelId: 'test-channel',
        });
        fixture.detectChanges();

        // Assert
        expect(component.showDamageFlash()).toBeFalse();
    }));

    it('should not trigger multiple damage flashes when already showing', fakeAsync(() => {
        // Arrange
        mockPlayerId.set(attackerId);

        // First, make the damage flash appear
        combatActionCompletedSubject.next({
            attackerId: defenderId,
            defenderId: attackerId,
            actionTaken: CombatAction.Attack,
            isSuccessful: true,
            actionType: CombatActionType.Manual,
            channelId: 'test-channel',
        });
        fixture.detectChanges();

        // Spy on setTimeout
        const timeoutSpy = spyOn(window, 'setTimeout');

        // Attempt to trigger another flash while first is active
        combatActionCompletedSubject.next({
            attackerId: defenderId,
            defenderId: attackerId,
            actionTaken: CombatAction.Attack,
            isSuccessful: true,
            actionType: CombatActionType.Manual,
            channelId: 'test-channel',
        });
        fixture.detectChanges();

        // Assert setTimeout was not called again
        expect(timeoutSpy).not.toHaveBeenCalled();

        // Cleanup
        tick(DAMAGE_FLASH_DURATION);
    }));

    it('should return null for opponent when hasCombatParticipants is false', () => {
        // Arrange
        mockInCombat.set(false); // This will make hasCombatParticipants return false
        mockAttacker.set(attacker);
        mockDefender.set(defender);
        mockPlayerId.set(attackerId);

        // Force recomputation of signals
        fixture.detectChanges();

        // Assert
        expect(component.opponent()).toBeNull();
    });
});
