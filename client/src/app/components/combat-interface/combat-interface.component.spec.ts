import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CombatAction } from '@app/interfaces/combat';
import { CombatService } from '@app/services/combat/combat.service';
import { Avatar } from '@common/enums/avatar.enum';
import { CombatInterfaceComponent } from './combat-interface.component';

// Constants to avoid magic numbers
const MAX_HEALTH = 100;
const DEFAULT_EVASION_ATTEMPTS = 3;
const DEFAULT_TURN_TIME = 30;
const EVADE_SUCCESS_PROBABILITY = 0.5;

describe('CombatInterfaceComponent', () => {
    let component: CombatInterfaceComponent;
    let fixture: ComponentFixture<CombatInterfaceComponent>;
    let mockCombatService: jasmine.SpyObj<CombatService>;

    const mockInCombat = signal(true);
    const mockIsPlayerTurn = signal(true);
    const mockPlayerId = signal('player1'); // Current player ID
    const mockAttacker = signal({
        id: 'player1',
        name: 'Player 1',
        avatar: Avatar.BlueWarrior,
        health: MAX_HEALTH,
        maxHealth: MAX_HEALTH,
    });
    const mockDefender = signal({
        id: 'player2',
        name: 'Player 2',
        avatar: Avatar.RedWarrior,
        health: MAX_HEALTH,
        maxHealth: MAX_HEALTH,
    });
    const mockLastActionSuccessful = signal<boolean | null>(null);
    const mockEvasionAttemptsLeft = signal(DEFAULT_EVASION_ATTEMPTS);
    const mockCanEvadeSignal = signal(true);
    const mockTurnTimeRemaining = signal(DEFAULT_TURN_TIME);
    const mockCombatEndMessage = signal('');
    const mockHasPerformedAction = signal(false);

    beforeEach(async () => {
        mockCombatService = jasmine.createSpyObj('CombatService', ['performCombatAction', 'canEvade']);

        mockCombatService.performCombatAction.and.callFake((action: CombatAction) => {
            mockHasPerformedAction.set(true);
            if (action === CombatAction.Attack) {
                mockLastActionSuccessful.set(true);
            } else {
                mockLastActionSuccessful.set(Math.random() > EVADE_SUCCESS_PROBABILITY);
            }
        });

        mockCombatService.canEvade.and.returnValue(true);

        // Set up the signals as properties
        Object.defineProperties(mockCombatService, {
            inCombat: { get: () => mockInCombat },
            isPlayerTurn: { get: () => mockIsPlayerTurn },
            attacker: { get: () => mockAttacker },
            defender: { get: () => mockDefender },
            lastActionSuccessful: { get: () => mockLastActionSuccessful },
            evasionAttemptsLeft: { get: () => mockEvasionAttemptsLeft },
            canEvadeSignal: { get: () => mockCanEvadeSignal },
            turnTimeRemaining: { get: () => mockTurnTimeRemaining },
            combatEndMessage: { get: () => mockCombatEndMessage },
            hasPerformedAction: { get: () => mockHasPerformedAction },
            playerId: { get: () => mockPlayerId },
        });

        await TestBed.configureTestingModule({
            imports: [CombatInterfaceComponent],
            providers: [{ provide: CombatService, useValue: mockCombatService }],
        }).compileComponents();

        fixture = TestBed.createComponent(CombatInterfaceComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should call performCombatAction with Attack when attack button is clicked', () => {
        component.onAttack();
        expect(mockCombatService.performCombatAction).toHaveBeenCalledWith(CombatAction.Attack);
    });

    it('should call performCombatAction with Evade when evade button is clicked', () => {
        component.onEvade();
        expect(mockCombatService.performCombatAction).toHaveBeenCalledWith(CombatAction.Evade);
    });

    it('should disable both buttons after performing an action', () => {
        // Arrange
        mockHasPerformedAction.set(false);
        fixture.detectChanges();

        // Act
        component.onAttack();
        fixture.detectChanges();

        // Assert
        const attackButton = fixture.nativeElement.querySelector('.action-btn.attack');
        const evadeButton = fixture.nativeElement.querySelector('.action-btn.evade');
        expect(attackButton.disabled).toBeTrue();
        expect(evadeButton.disabled).toBeTrue();
    });

    it('should enable buttons when hasPerformedAction is false', () => {
        // Arrange
        mockHasPerformedAction.set(false);
        mockIsPlayerTurn.set(true);
        fixture.detectChanges();

        // Assert
        const attackButton = fixture.nativeElement.querySelector('.action-btn.attack');
        expect(attackButton.disabled).toBeFalse();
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
        mockPlayerId.set('player1');
        mockAttacker.set({
            id: 'player1',
            name: 'Player 1',
            avatar: Avatar.BlueWarrior,
            health: MAX_HEALTH,
            maxHealth: MAX_HEALTH,
        });
        mockDefender.set({
            id: 'player2',
            name: 'Player 2',
            avatar: Avatar.RedWarrior,
            health: MAX_HEALTH,
            maxHealth: MAX_HEALTH,
        });

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.currentPlayer()?.id).toBe('player1');
        expect(component.opponent()?.id).toBe('player2');
    });

    it('should set currentPlayer and opponent correctly when player is defender', () => {
        // Arrange
        mockPlayerId.set('player2');
        mockAttacker.set({
            id: 'player1',
            name: 'Player 1',
            avatar: Avatar.BlueWarrior,
            health: MAX_HEALTH,
            maxHealth: MAX_HEALTH,
        });
        mockDefender.set({
            id: 'player2',
            name: 'Player 2',
            avatar: Avatar.RedWarrior,
            health: MAX_HEALTH,
            maxHealth: MAX_HEALTH,
        });

        // Act
        fixture.detectChanges();

        // Assert
        expect(component.currentPlayer()?.id).toBe('player2');
        expect(component.opponent()?.id).toBe('player1');
    });
});
