/* eslint-disable max-lines */
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ACTION_RESULT_DISPLAY_DURATION } from '@app/constants/combat.constants';
import { CombatAction } from '@app/enums/combat.enum';
import { ActionResult } from '@app/interfaces/combat/action.interface';
import { CombatParticipant, CombatState } from '@app/interfaces/combat/combat-state.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { CombatActionType, CombatEndReasonType } from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { CombatStateService } from './combat-state.service';

// Constants to avoid magic numbers
const TEST_TICK_BUFFER = 100;
const TEST_TIME_REMAINING = 15;
const FULL_HEALTH = 100;
const DEFENDER_HEALTH = 80;
const TURN_DURATION = 30;

fdescribe('CombatStateService', () => {
    let service: CombatStateService;
    let gamePlayerServiceMock: jasmine.SpyObj<GamePlayerService>;

    const mockCombatState: CombatState = {
        channelId: 'channel123',
        attackerId: 'attacker123',
        defenderId: 'defender456',
        currentAttackerId: 'attacker123',
        turnTimeRemaining: TURN_DURATION,
        turnDuration: TURN_DURATION,
        evasionAttemptsLeft: { attacker123: 2, defender456: 2 },
    };

    const mockActionResult: ActionResult = {
        isSuccessful: true,
        actionTaken: CombatAction.Attack,
        isPlayerAction: true,
        actionType: CombatActionType.Manual,
    };

    const mockPlayers: Player[] = [
        {
            id: 'attacker123',
            name: 'Attacker',
            avatar: Avatar.BlueWarrior,
            position: { row: 1, col: 1 },
            spawnPoint: { row: 0, col: 0 },
            attributes: {
                [Attribute.Health]: FULL_HEALTH,
                [Attribute.Speed]: 5,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 8,
            },
            maxAttributes: {
                [Attribute.Health]: FULL_HEALTH,
                [Attribute.Speed]: 5,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 8,
            },
            attributeModifier: Attribute.Attack,
            combatsWon: 2,
            hasAbandoned: false,
            actionsPerRound: 3,
        },
        {
            id: 'defender456',
            name: 'Defender',
            avatar: Avatar.RedWarrior,
            position: { row: 2, col: 2 },
            spawnPoint: { row: 5, col: 5 },
            attributes: {
                [Attribute.Health]: DEFENDER_HEALTH,
                [Attribute.Speed]: 4,
                [Attribute.Attack]: 8,
                [Attribute.Defense]: 6,
            },
            maxAttributes: {
                [Attribute.Health]: FULL_HEALTH,
                [Attribute.Speed]: 4,
                [Attribute.Attack]: 8,
                [Attribute.Defense]: 6,
            },
            attributeModifier: Attribute.Defense,
            combatsWon: 1,
            hasAbandoned: false,
            actionsPerRound: 3,
        },
    ];

    beforeEach(() => {
        gamePlayerServiceMock = jasmine.createSpyObj('GamePlayerService', ['getPlayers']);
        gamePlayerServiceMock.getPlayers.and.returnValue(mockPlayers);

        TestBed.configureTestingModule({
            providers: [CombatStateService, { provide: GamePlayerService, useValue: gamePlayerServiceMock }],
        });

        service = TestBed.inject(CombatStateService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('updateCombatState', () => {
        it('should update the combat state', () => {
            // Act
            service.updateCombatState(mockCombatState);

            // Assert
            expect(service.combatState()).toEqual(mockCombatState);
        });
    });

    describe('setPlayerId', () => {
        it('should set the player ID', () => {
            // Arrange
            const playerId = 'player-123';

            // Act
            service.setPlayerId(playerId);

            // Assert
            expect(service.playerId()).toEqual(playerId);
        });

        it('should allow setting player ID to null', () => {
            // Act
            service.setPlayerId(null);

            // Assert
            expect(service.playerId()).toBeNull();
        });
    });

    describe('setActionResult', () => {
        it('should set the action result', () => {
            // Act
            service.setActionResult(mockActionResult);

            // Assert
            expect((service as any).lastActionResult()).toEqual(mockActionResult);
        });

        it('should clear the action result after the display duration', fakeAsync(() => {
            // Act
            service.setActionResult(mockActionResult);

            // Advance timer
            tick(ACTION_RESULT_DISPLAY_DURATION);

            // Assert
            expect((service as any).lastActionResult()).toBeNull();
        }));

        it('should clear any existing timeout when setting a new action result', fakeAsync(() => {
            // Act - Set initial result
            service.setActionResult(mockActionResult);

            // Advance timer halfway
            tick(ACTION_RESULT_DISPLAY_DURATION / 2);

            // Set a new result
            const newResult: ActionResult = { ...mockActionResult, isSuccessful: false };
            service.setActionResult(newResult);

            // Advance timer halfway again (not enough to clear the new result)
            tick(ACTION_RESULT_DISPLAY_DURATION / 2);

            // The new result should still be there
            expect((service as any).lastActionResult()).toEqual(newResult);

            // Advance to complete duration
            tick(ACTION_RESULT_DISPLAY_DURATION / 2);

            // Now it should be cleared
            expect((service as any).lastActionResult()).toBeNull();
        }));
    });

    describe('clearLastActionResult', () => {
        it('should clear the action result immediately', () => {
            // Arrange
            service.setActionResult(mockActionResult);

            // Act
            service.clearLastActionResult();

            // Assert
            expect((service as any).lastActionResult()).toBeNull();
        });

        it('should clear any existing timeout', fakeAsync(() => {
            // Arrange - set action result with timeout
            service.setActionResult(mockActionResult);

            // Act - clear it immediately
            service.clearLastActionResult();

            // Advance past display duration with buffer
            tick(ACTION_RESULT_DISPLAY_DURATION + TEST_TICK_BUFFER);

            // Assert - should still be null (no double-clearing)
            expect((service as any).lastActionResult()).toBeNull();
        }));
    });

    describe('setCombatEndReason', () => {
        it('should set the combat end reason', () => {
            // Act
            service.setCombatEndReason(CombatEndReasonType.PlayerVictory);

            // Assert
            expect((service as any).combatEndReason()).toEqual(CombatEndReasonType.PlayerVictory);
        });

        it('should allow setting combat end reason to null', () => {
            // Arrange - set a reason first
            service.setCombatEndReason(CombatEndReasonType.PlayerVictory);

            // Act - clear it
            service.setCombatEndReason(null);

            // Assert
            expect((service as any).combatEndReason()).toBeNull();
        });
    });

    describe('setHasPerformedAction', () => {
        it('should set the hasPerformedAction flag', () => {
            // Act
            service.setHasPerformedAction(true);

            // Assert
            expect(service.hasPerformedAction()).toBeTrue();
        });

        it('should allow setting hasPerformedAction to false', () => {
            // Arrange - set to true first
            service.setHasPerformedAction(true);

            // Act - set to false
            service.setHasPerformedAction(false);

            // Assert
            expect(service.hasPerformedAction()).toBeFalse();
        });
    });

    describe('updateTurnTimeRemaining', () => {
        it('should update only the turnTimeRemaining property', () => {
            // Arrange - set initial state
            service.updateCombatState(mockCombatState);

            // Act
            service.updateTurnTimeRemaining(TEST_TIME_REMAINING);

            // Assert
            const updatedState = service.combatState();
            expect(updatedState?.turnTimeRemaining).toEqual(TEST_TIME_REMAINING);

            // Make sure other properties are unchanged
            expect(updatedState?.attackerId).toEqual(mockCombatState.attackerId);
            expect(updatedState?.defenderId).toEqual(mockCombatState.defenderId);
            expect(updatedState?.currentAttackerId).toEqual(mockCombatState.currentAttackerId);
            expect(updatedState?.turnDuration).toEqual(mockCombatState.turnDuration);
            expect(updatedState?.evasionAttemptsLeft).toEqual(mockCombatState.evasionAttemptsLeft);
        });

        it('should do nothing if combat state is null', () => {
            // Act
            service.updateTurnTimeRemaining(TEST_TIME_REMAINING);

            // Assert - no errors, state remains null
            expect(service.combatState()).toBeNull();
        });
    });

    describe('resetCombatState', () => {
        it('should reset all combat state to initial values', () => {
            // Arrange - set up some state
            service.updateCombatState(mockCombatState);
            service.setActionResult(mockActionResult);
            service.setHasPerformedAction(true);

            // Act
            service.resetCombatState();

            // Assert
            expect(service.combatState()).toBeNull();
            expect((service as any).lastActionResult()).toBeNull();
            expect(service.hasPerformedAction()).toBeFalse();
        });

        it('should clear any existing action result timeout', fakeAsync(() => {
            // Arrange - set action result with timeout
            service.setActionResult(mockActionResult);

            // Act - reset state
            service.resetCombatState();

            // Advance past display duration with buffer
            tick(ACTION_RESULT_DISPLAY_DURATION + TEST_TICK_BUFFER);

            // Assert - should still be null (timeout was cleared)
            expect((service as any).lastActionResult()).toBeNull();
        }));
    });

    describe('mapPlayerToCombatParticipant', () => {
        it('should map Player to CombatParticipant', () => {
            // Arrange
            const player = mockPlayers[0];
            const expected: CombatParticipant = {
                id: player.id,
                name: player.name,
                avatar: player.avatar,
                health: player.attributes[Attribute.Health],
                maxHealth: player.maxAttributes[Attribute.Health],
            };

            // Act
            const result = service.mapPlayerToCombatParticipant(player);

            // Assert
            expect(result).toEqual(expected);
        });
    });

    describe('canEvade', () => {
        it('should return true when player has evasion attempts left', () => {
            // Arrange
            service.updateCombatState(mockCombatState);
            service.setPlayerId('attacker123');

            // Act & Assert
            expect(service.canEvade()).toBeTrue();
        });

        it('should return false when player has no evasion attempts left', () => {
            // Arrange
            const state = {
                ...mockCombatState,
                evasionAttemptsLeft: { attacker123: 0, defender456: 2 },
            };
            service.updateCombatState(state);
            service.setPlayerId('attacker123');

            // Act & Assert
            expect(service.canEvade()).toBeFalse();
        });

        it('should return false when combat state is null', () => {
            // Arrange
            service.setPlayerId('attacker123');

            // Act & Assert
            expect(service.canEvade()).toBeFalse();
        });

        it('should return false when player ID is null', () => {
            // Arrange
            service.updateCombatState(mockCombatState);
            service.setPlayerId(null);

            // Act & Assert
            expect(service.canEvade()).toBeFalse();
        });
    });

    describe('computed signals', () => {
        beforeEach(() => {
            service.updateCombatState(mockCombatState);
        });

        describe('inCombat', () => {
            it('should return true when player is attacker', () => {
                // Arrange
                service.setPlayerId('attacker123');

                // Act & Assert
                expect(service.inCombat()).toBeTrue();
            });

            it('should return true when player is defender', () => {
                // Arrange
                service.setPlayerId('defender456');

                // Act & Assert
                expect(service.inCombat()).toBeTrue();
            });

            it('should return false when player is neither attacker nor defender', () => {
                // Arrange
                service.setPlayerId('observer-789');

                // Act & Assert
                expect(service.inCombat()).toBeFalse();
            });

            it('should return false when combat state is null', () => {
                // Arrange
                service.resetCombatState();
                service.setPlayerId('attacker123');

                // Act & Assert
                expect(service.inCombat()).toBeFalse();
            });

            it('should return false when player ID is null', () => {
                // Arrange
                service.setPlayerId(null);

                // Act & Assert
                expect(service.inCombat()).toBeFalse();
            });
        });

        describe('isPlayerTurn', () => {
            it("should return true when it is player's turn", () => {
                // Arrange
                service.setPlayerId('attacker123');

                // Act & Assert
                expect(service.isPlayerTurn()).toBeTrue();
            });

            it("should return false when it is not player's turn", () => {
                // Arrange
                service.setPlayerId('defender456');

                // Act & Assert
                expect(service.isPlayerTurn()).toBeFalse();
            });

            it('should return false when player is not in combat', () => {
                // Arrange
                service.setPlayerId('observer-789');

                // Act & Assert
                expect(service.isPlayerTurn()).toBeFalse();
            });

            it('should return false when combat state is null', () => {
                // Arrange
                service.resetCombatState();
                service.setPlayerId('attacker123');

                // Act & Assert
                expect(service.isPlayerTurn()).toBeFalse();
            });

            it('should return false when player ID is null', () => {
                // Arrange
                service.setPlayerId(null);

                // Act & Assert
                expect(service.isPlayerTurn()).toBeFalse();
            });
        });

        describe('attacker and defender', () => {
            it('should return attacker participant when attacker exists', () => {
                // Act
                const attacker = service.attacker();

                // Assert
                expect(attacker).not.toBeNull();
                expect(attacker?.id).toEqual('attacker123');
                expect(attacker?.name).toEqual('Attacker');
                expect(attacker?.avatar).toEqual(Avatar.BlueWarrior);
                expect(attacker?.health).toEqual(FULL_HEALTH);
                expect(attacker?.maxHealth).toEqual(FULL_HEALTH);
            });

            it('should return defender participant when defender exists', () => {
                // Act
                const defender = service.defender();

                // Assert
                expect(defender).not.toBeNull();
                expect(defender?.id).toEqual('defender456');
                expect(defender?.name).toEqual('Defender');
                expect(defender?.avatar).toEqual(Avatar.RedWarrior);
                expect(defender?.health).toEqual(DEFENDER_HEALTH);
                expect(defender?.maxHealth).toEqual(FULL_HEALTH);
            });

            it('should return null for attacker when combat state is null', () => {
                // Arrange
                service.resetCombatState();

                // Act & Assert
                expect(service.attacker()).toBeNull();
            });

            it('should return null for defender when combat state is null', () => {
                // Arrange
                service.resetCombatState();

                // Act & Assert
                expect(service.defender()).toBeNull();
            });

            it('should return null for attacker when player not found', () => {
                // Arrange
                const state = {
                    ...mockCombatState,
                    attackerId: 'unknown-player',
                };
                service.updateCombatState(state);

                // Act & Assert
                expect(service.attacker()).toBeNull();
            });

            it('should return null for defender when player not found', () => {
                // Arrange
                const state = {
                    ...mockCombatState,
                    defenderId: 'unknown-player',
                };
                service.updateCombatState(state);

                // Act & Assert
                expect(service.defender()).toBeNull();
            });
        });

        describe('evasionAttemptsLeft', () => {
            it('should return correct number of evasion attempts for player', () => {
                // Arrange
                service.setPlayerId('attacker123');

                // Act & Assert
                expect(service.evasionAttemptsLeft()).toEqual(2);
            });

            it('should return 0 when player not found in evasion attempts', () => {
                // Arrange
                service.setPlayerId('unknown-player');

                // Act & Assert
                expect(service.evasionAttemptsLeft()).toEqual(0);
            });

            it('should return 0 when combat state is null', () => {
                // Arrange
                service.resetCombatState();
                service.setPlayerId('attacker123');

                // Act & Assert
                expect(service.evasionAttemptsLeft()).toEqual(0);
            });

            it('should return 0 when player ID is null', () => {
                // Arrange
                service.setPlayerId(null);

                // Act & Assert
                expect(service.evasionAttemptsLeft()).toEqual(0);
            });
        });

        describe('turnTimeRemaining', () => {
            it('should return correct turn time remaining', () => {
                // Act & Assert
                expect(service.turnTimeRemaining()).toEqual(TURN_DURATION);
            });

            it('should return 0 when combat state is null', () => {
                // Arrange
                service.resetCombatState();

                // Act & Assert
                expect(service.turnTimeRemaining()).toEqual(0);
            });
        });

        describe('turnDuration', () => {
            it('should return correct turn duration', () => {
                // Act & Assert
                expect(service.turnDuration()).toEqual(TURN_DURATION);
            });

            it('should return 0 when combat state is null', () => {
                // Arrange
                service.resetCombatState();

                // Act & Assert
                expect(service.turnDuration()).toEqual(0);
            });
        });
    });
});
