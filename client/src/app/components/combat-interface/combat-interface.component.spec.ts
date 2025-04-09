// import { signal } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { CombatAnimationState } from '@app/enums/combat-animation.enum';
// import { CombatAction } from '@app/enums/combat.enum';
// import { ActionResult } from '@app/interfaces/combat';
// import { CombatActionService } from '@app/services/combat-action/combat-action.service';
// import { CombatStateService } from '@app/services/combat-state/combat-state.service';
// import { CombatUiService } from '@app/services/combat-ui/combat-ui.service';
// import { Avatar } from '@common/enums/avatar.enum';
// import { CombatInterfaceComponent } from './combat-interface.component';

// // Constants to avoid magic numbers
// const MAX_HEALTH = 100;
// const DEFAULT_EVASION_ATTEMPTS = 3;
// const DEFAULT_TURN_TIME = 30;
// const PERCENTAGE_MULTIPLIER = 100;
// const TEST_HEALTH_VALUE = 75;
// const TEST_MAX_HEALTH = 100;

// describe('CombatInterfaceComponent', () => {
//     let component: CombatInterfaceComponent;
//     let fixture: ComponentFixture<CombatInterfaceComponent>;
//     let mockCombatStateService: jasmine.SpyObj<CombatStateService>;
//     let mockCombatActionService: jasmine.SpyObj<CombatActionService>;
//     let mockCombatUiService: jasmine.SpyObj<CombatUiService>;

//     const mockInCombat = signal(true);
//     const mockIsPlayerTurn = signal(true);
//     const mockPlayerId = signal('player1'); // Current player ID
//     const mockAttacker = signal({
//         id: 'player1',
//         name: 'Player 1',
//         avatar: Avatar.BlueWarrior,
//         health: MAX_HEALTH,
//         maxHealth: MAX_HEALTH,
//     });
//     const mockDefender = signal({
//         id: 'player2',
//         name: 'Player 2',
//         avatar: Avatar.RedWarrior,
//         health: MAX_HEALTH,
//         maxHealth: MAX_HEALTH,
//     });
//     const mockLastActionResult = signal<ActionResult | null>(null);
//     const mockEvasionAttemptsLeft = signal(DEFAULT_EVASION_ATTEMPTS);
//     const mockCanEvadeSignal = signal(true);
//     const mockTurnTimeRemaining = signal(DEFAULT_TURN_TIME);
//     const mockTurnDuration = signal(DEFAULT_TURN_TIME);
//     const mockCombatEndReason = signal<string | null>(null);
//     const mockHasPerformedAction = signal(false);
//     const mockPlayerAnimation = signal<CombatAnimationState>(CombatAnimationState.None);
//     const mockOpponentAnimation = signal<CombatAnimationState>(CombatAnimationState.None);

//     beforeEach(async () => {
//         mockCombatStateService = jasmine.createSpyObj('CombatStateService', ['clearLastActionResult', 'canEvadeSignal']);
//         mockCombatActionService = jasmine.createSpyObj('CombatActionService', ['performCombatAction']);
//         mockCombatUiService = jasmine.createSpyObj('CombatUiService', [
//             'setupResultAutoHide',
//             'playAttackAnimation',
//             'playEvadeAnimation',
//             'getHealthPercentage',
//             'getPlayerActionMessage',
//             'getOpponentActionMessage',
//             'getAutomaticAttackMessage',
//         ]);

//         // Set up the signals as properties
//         Object.defineProperties(mockCombatStateService, {
//             inCombat: { get: () => mockInCombat },
//             isPlayerTurn: { get: () => mockIsPlayerTurn },
//             attacker: { get: () => mockAttacker },
//             defender: { get: () => mockDefender },
//             lastActionResult: { get: () => mockLastActionResult },
//             evasionAttemptsLeft: { get: () => mockEvasionAttemptsLeft },
//             canEvadeSignal: { get: () => mockCanEvadeSignal },
//             turnTimeRemaining: { get: () => mockTurnTimeRemaining },
//             turnDuration: { get: () => mockTurnDuration },
//             combatEndReason: { get: () => mockCombatEndReason },
//             hasPerformedAction: { get: () => mockHasPerformedAction },
//             playerId: { get: () => mockPlayerId },
//             combatState: { get: () => signal({ currentAttackerId: 'player1' }) },
//         });

//         Object.defineProperties(mockCombatUiService, {
//             playerAnimation: { get: () => mockPlayerAnimation },
//             opponentAnimation: { get: () => mockOpponentAnimation },
//         });

//         mockCombatUiService.getHealthPercentage.and.callFake((current, max) => (current / max) * PERCENTAGE_MULTIPLIER);

//         await TestBed.configureTestingModule({
//             imports: [CombatInterfaceComponent],
//             providers: [
//                 { provide: CombatStateService, useValue: mockCombatStateService },
//                 { provide: CombatActionService, useValue: mockCombatActionService },
//                 { provide: CombatUiService, useValue: mockCombatUiService },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(CombatInterfaceComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should call performCombatAction with Attack when attack button is clicked', () => {
//         component.onAttack();
//         expect(mockCombatActionService.performCombatAction).toHaveBeenCalledWith(CombatAction.Attack);
//         expect(mockCombatUiService.setupResultAutoHide).toHaveBeenCalled();
//         expect(mockCombatUiService.playAttackAnimation).toHaveBeenCalled();
//     });

//     it('should call performCombatAction with Evade when evade button is clicked', () => {
//         component.onEvade();
//         expect(mockCombatActionService.performCombatAction).toHaveBeenCalledWith(CombatAction.Evade);
//         expect(mockCombatUiService.setupResultAutoHide).toHaveBeenCalled();
//         expect(mockCombatUiService.playEvadeAnimation).toHaveBeenCalled();
//     });

//     it('should call getHealthPercentage on the UI service', () => {
//         const percentage = component.getHealthPercentage(TEST_HEALTH_VALUE, TEST_MAX_HEALTH);
//         expect(mockCombatUiService.getHealthPercentage).toHaveBeenCalledWith(TEST_HEALTH_VALUE, TEST_MAX_HEALTH);
//         expect(percentage).toBe(TEST_HEALTH_VALUE);
//     });

//     it('should disable both buttons after performing an action', () => {
//         // Arrange
//         mockHasPerformedAction.set(false);
//         fixture.detectChanges();

//         // Act - First make hasPerformedAction return true
//         mockHasPerformedAction.set(true);
//         fixture.detectChanges();

//         // Assert
//         const attackButton = fixture.nativeElement.querySelector('.action-btn.attack');
//         const evadeButton = fixture.nativeElement.querySelector('.action-btn.evade');
//         expect(attackButton.disabled).toBeTrue();
//         expect(evadeButton.disabled).toBeTrue();
//     });

//     it('should enable buttons when hasPerformedAction is false', () => {
//         // Arrange
//         mockHasPerformedAction.set(false);
//         mockIsPlayerTurn.set(true);
//         fixture.detectChanges();

//         // Assert
//         const attackButton = fixture.nativeElement.querySelector('.action-btn.attack');
//         expect(attackButton.disabled).toBeFalse();
//     });

//     it('canPerformAction should return false when hasPerformedAction is true', () => {
//         // Arrange
//         mockHasPerformedAction.set(true);

//         // Assert
//         expect(component.canPerformAction()).toBeFalse();
//     });

//     it('canPerformAction should return false when it is not the player turn', () => {
//         // Arrange
//         mockIsPlayerTurn.set(false);

//         // Assert
//         expect(component.canPerformAction()).toBeFalse();
//     });

//     it('canPerformAction should return true when it is player turn and has not performed action', () => {
//         // Arrange
//         mockIsPlayerTurn.set(true);
//         mockHasPerformedAction.set(false);

//         // Assert
//         expect(component.canPerformAction()).toBeTrue();
//     });

//     it('should set currentPlayer and opponent correctly when player is attacker', () => {
//         // Arrange
//         mockPlayerId.set('player1');
//         mockAttacker.set({
//             id: 'player1',
//             name: 'Player 1',
//             avatar: Avatar.BlueWarrior,
//             health: MAX_HEALTH,
//             maxHealth: MAX_HEALTH,
//         });
//         mockDefender.set({
//             id: 'player2',
//             name: 'Player 2',
//             avatar: Avatar.RedWarrior,
//             health: MAX_HEALTH,
//             maxHealth: MAX_HEALTH,
//         });

//         // Act
//         fixture.detectChanges();

//         // Assert
//         expect(component.currentPlayer()?.id).toBe('player1');
//         expect(component.opponent()?.id).toBe('player2');
//     });

//     it('should set currentPlayer and opponent correctly when player is defender', () => {
//         // Arrange
//         mockPlayerId.set('player2');
//         mockAttacker.set({
//             id: 'player1',
//             name: 'Player 1',
//             avatar: Avatar.BlueWarrior,
//             health: MAX_HEALTH,
//             maxHealth: MAX_HEALTH,
//         });
//         mockDefender.set({
//             id: 'player2',
//             name: 'Player 2',
//             avatar: Avatar.RedWarrior,
//             health: MAX_HEALTH,
//             maxHealth: MAX_HEALTH,
//         });

//         // Act
//         fixture.detectChanges();

//         // Assert
//         expect(component.currentPlayer()?.id).toBe('player2');
//         expect(component.opponent()?.id).toBe('player1');
//     });

//     it('should expose combatAnimationState to the template', () => {
//         // Assert
//         expect(component.combatAnimationState).toBeDefined();
//         expect(component.combatAnimationState).toBe(CombatAnimationState);
//     });
// });
