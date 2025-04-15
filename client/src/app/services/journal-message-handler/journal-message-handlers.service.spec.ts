/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';

import { JOURNAL_MESSAGES } from '@app/constants/journal-messages.constants';
import { DiceRolls } from '@app/interfaces/combat/dice.interface';
import { CombatDataMapperService } from '@app/services/combat-data-mapper/combat-data-mapper.service';
import { BoardChangeOperation, BoardUpdatedEventDto } from '@common/dtos/board-event.dto';
import {
    CombatAction,
    CombatActionCompletedEventDto,
    CombatActionType,
    CombatCompletedEventDto,
    CombatEndReasonType,
    CombatInitializedEventDto,
    CombatTurnEventDto,
} from '@common/dtos/combat-event.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { JournalMessageHandlersService } from './journal-message-handlers.service';

fdescribe('JournalMessageHandlersService', () => {
    let service: JournalMessageHandlersService;
    let combatDataMapperSpy: jasmine.SpyObj<CombatDataMapperService>;

    // Mock data
    const myPlayerId = 'player-1';
    const opponentId = 'player-2';
    const otherPlayerId = 'player-3';

    // Mock function to get player names
    const getPlayerNameFn = (id: string): string => {
        const names: Record<string, string> = {
            ['player-1']: 'Player 1',
            ['player-2']: 'Player 2',
            ['player-3']: 'Player 3',
        };
        return names[id] || 'Unknown Player';
    };

    beforeEach(() => {
        const combatDataMapperSpyObj = jasmine.createSpyObj('CombatDataMapperService', ['mapToDiceRolls']);

        TestBed.configureTestingModule({
            providers: [JournalMessageHandlersService, { provide: CombatDataMapperService, useValue: combatDataMapperSpyObj }],
        });

        service = TestBed.inject(JournalMessageHandlersService);
        combatDataMapperSpy = TestBed.inject(CombatDataMapperService) as jasmine.SpyObj<CombatDataMapperService>;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('isPlayerInvolvedInCombat', () => {
        it('should return true when player is attacker', () => {
            // Arrange
            const playerId = 'player-1';
            const attackerId = 'player-1';
            const defenderId = 'player-2';

            // Act
            const result = (service as any).isPlayerInvolvedInCombat(playerId, attackerId, defenderId);

            // Assert
            expect(result).toBeTrue();
        });

        it('should return true when player is defender', () => {
            // Arrange
            const playerId = 'player-2';
            const attackerId = 'player-1';
            const defenderId = 'player-2';

            // Act
            const result = (service as any).isPlayerInvolvedInCombat(playerId, attackerId, defenderId);

            // Assert
            expect(result).toBeTrue();
        });

        it('should return false when player is neither attacker nor defender', () => {
            // Arrange
            const playerId = 'player-3';
            const attackerId = 'player-1';
            const defenderId = 'player-2';

            // Act
            const result = (service as any).isPlayerInvolvedInCombat(playerId, attackerId, defenderId);

            // Assert
            expect(result).toBeFalse();
        });
    });

    describe('isValidPlayerId', () => {
        it('should return true for valid player ID', () => {
            // Arrange
            const playerId = 'player-1';

            // Act
            const result = (service as any).isValidPlayerId(playerId);

            // Assert
            expect(result).toBeTrue();
        });

        it('should return false for undefined player ID', () => {
            // Arrange
            const playerId = undefined;

            // Act
            const result = (service as any).isValidPlayerId(playerId);

            // Assert
            expect(result).toBeFalse();
        });

        it('should return false for empty player ID', () => {
            // Arrange
            const playerId = '';

            // Act
            const result = (service as any).isValidPlayerId(playerId);

            // Assert
            expect(result).toBeFalse();
        });

        it('should return false for null player ID', () => {
            // Arrange
            const playerId = null as any;

            // Act
            const result = (service as any).isValidPlayerId(playerId);

            // Assert
            expect(result).toBeFalse();
        });
    });

    describe('getCombatStartMessage', () => {
        let combatInitializedData: CombatInitializedEventDto;

        beforeEach(() => {
            combatInitializedData = {
                channelId: 'channel-1',
                attackerId: opponentId,
                defenderId: myPlayerId,
                currentAttackerId: opponentId,
                turnTimeRemaining: 30,
                turnDuration: 30,
                evasionAttemptsLeft: {},
            };
        });

        it('should return attacker message when player is attacker', () => {
            // Arrange
            const attackerData = {
                ...combatInitializedData,
                attackerId: myPlayerId,
                defenderId: opponentId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatStart.youInitiated(getPlayerNameFn(opponentId));

            // Act
            const result = service.getCombatStartMessage(myPlayerId, attackerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return defender message when player is defender', () => {
            // Arrange
            const defenderData = {
                ...combatInitializedData,
                attackerId: opponentId,
                defenderId: myPlayerId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatStart.againstYou(getPlayerNameFn(opponentId));

            // Act
            const result = service.getCombatStartMessage(myPlayerId, defenderData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return observer message when player is neither attacker nor defender', () => {
            // Arrange
            const observerData = {
                ...combatInitializedData,
                attackerId: opponentId,
                defenderId: otherPlayerId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatStart.betweenPlayers(getPlayerNameFn(opponentId), getPlayerNameFn(otherPlayerId));

            // Act
            const result = service.getCombatStartMessage(myPlayerId, observerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });
    });

    describe('getCombatActionMessage', () => {
        let mockDiceRolls: DiceRolls;

        beforeEach(() => {
            mockDiceRolls = {
                attackerRoll: 3,
                defenderRoll: 2,
                attackerSides: 4,
                defenderSides: 4,
                attackerTotal: 5,
                defenderTotal: 3,
                attackerBase: 2,
                defenderBase: 1,
            };

            combatDataMapperSpy.mapToDiceRolls.and.returnValue(mockDiceRolls);
        });

        it('should return attacker success message when player is attacker and attack succeeds', () => {
            // Arrange
            const attackerData: CombatActionCompletedEventDto = {
                channelId: 'channel-1',
                attackerId: myPlayerId,
                defenderId: opponentId,
                actionTaken: CombatAction.Attack,
                isSuccessful: true,
                actionType: CombatActionType.Manual,
                attackerRoll: { value: 3, sides: 4 },
                defenderRoll: { value: 2, sides: 4 },
                attackerTotal: 5,
                defenderTotal: 3,
            };

            const expectedParams = {
                attackBase: mockDiceRolls.attackerBase,
                attackRoll: mockDiceRolls.attackerRoll,
                attackSides: mockDiceRolls.attackerSides,
                defenseBase: mockDiceRolls.defenderBase,
                defenseRoll: mockDiceRolls.defenderRoll,
                defenseSides: mockDiceRolls.defenderSides,
            };

            const expectedMessage = JOURNAL_MESSAGES.attack.youSucceeded(getPlayerNameFn(opponentId), expectedParams);

            // Act
            const result = service.getCombatActionMessage(myPlayerId, attackerData, getPlayerNameFn);

            // Assert
            expect(combatDataMapperSpy.mapToDiceRolls).toHaveBeenCalledWith(attackerData);
            expect(result).toBe(expectedMessage);
        });

        it('should return attacker failure message when player is attacker and attack fails', () => {
            // Arrange
            const attackerData: CombatActionCompletedEventDto = {
                channelId: 'channel-1',
                attackerId: myPlayerId,
                defenderId: opponentId,
                actionTaken: CombatAction.Attack,
                isSuccessful: false,
                actionType: CombatActionType.Manual,
                attackerRoll: { value: 3, sides: 4 },
                defenderRoll: { value: 2, sides: 4 },
                attackerTotal: 5,
                defenderTotal: 3,
            };

            const expectedParams = {
                attackBase: mockDiceRolls.attackerBase,
                attackRoll: mockDiceRolls.attackerRoll,
                attackSides: mockDiceRolls.attackerSides,
                defenseBase: mockDiceRolls.defenderBase,
                defenseRoll: mockDiceRolls.defenderRoll,
                defenseSides: mockDiceRolls.defenderSides,
            };

            const expectedMessage = JOURNAL_MESSAGES.attack.youFailed(getPlayerNameFn(opponentId), expectedParams);

            // Act
            const result = service.getCombatActionMessage(myPlayerId, attackerData, getPlayerNameFn);

            // Assert
            expect(combatDataMapperSpy.mapToDiceRolls).toHaveBeenCalledWith(attackerData);
            expect(result).toBe(expectedMessage);
        });

        it('should return defender message when player is defender and is attacked successfully', () => {
            // Arrange
            const defenderData: CombatActionCompletedEventDto = {
                channelId: 'channel-1',
                attackerId: opponentId,
                defenderId: myPlayerId,
                actionTaken: CombatAction.Attack,
                isSuccessful: true,
                actionType: CombatActionType.Manual,
                attackerRoll: { value: 3, sides: 4 },
                defenderRoll: { value: 2, sides: 4 },
                attackerTotal: 5,
                defenderTotal: 3,
            };

            const expectedParams = {
                attackBase: mockDiceRolls.attackerBase,
                attackRoll: mockDiceRolls.attackerRoll,
                attackSides: mockDiceRolls.attackerSides,
                defenseBase: mockDiceRolls.defenderBase,
                defenseRoll: mockDiceRolls.defenderRoll,
                defenseSides: mockDiceRolls.defenderSides,
            };

            const expectedMessage = JOURNAL_MESSAGES.attack.againstYouSucceeded(getPlayerNameFn(opponentId), expectedParams);

            // Act
            const result = service.getCombatActionMessage(myPlayerId, defenderData, getPlayerNameFn);

            // Assert
            expect(combatDataMapperSpy.mapToDiceRolls).toHaveBeenCalledWith(defenderData);
            expect(result).toBe(expectedMessage);
        });

        it('should return observer message when player is observing an attack', () => {
            // Arrange
            const observerData: CombatActionCompletedEventDto = {
                channelId: 'channel-1',
                attackerId: opponentId,
                defenderId: otherPlayerId,
                actionTaken: CombatAction.Attack,
                isSuccessful: true,
                actionType: CombatActionType.Manual,
                attackerRoll: { value: 3, sides: 4 },
                defenderRoll: { value: 2, sides: 4 },
                attackerTotal: 5,
                defenderTotal: 3,
            };

            const expectedParams = {
                attackBase: mockDiceRolls.attackerBase,
                attackRoll: mockDiceRolls.attackerRoll,
                attackSides: mockDiceRolls.attackerSides,
                defenseBase: mockDiceRolls.defenderBase,
                defenseRoll: mockDiceRolls.defenderRoll,
                defenseSides: mockDiceRolls.defenderSides,
            };

            const expectedMessage = JOURNAL_MESSAGES.attack.playerSucceeded(
                getPlayerNameFn(opponentId),
                getPlayerNameFn(otherPlayerId),
                expectedParams,
            );

            // Act
            const result = service.getCombatActionMessage(myPlayerId, observerData, getPlayerNameFn);

            // Assert
            expect(combatDataMapperSpy.mapToDiceRolls).toHaveBeenCalledWith(observerData);
            expect(result).toBe(expectedMessage);
        });

        it('should return evasion message when action is evade and player is attacker', () => {
            // Arrange
            const evasionData: CombatActionCompletedEventDto = {
                channelId: 'channel-1',
                attackerId: myPlayerId,
                defenderId: opponentId,
                actionTaken: CombatAction.Evade,
                isSuccessful: true,
                actionType: CombatActionType.Manual,
                attackerRoll: { value: 3, sides: 4 },
                defenderRoll: { value: 2, sides: 4 },
                attackerTotal: 5,
                defenderTotal: 3,
            };

            const expectedMessage = JOURNAL_MESSAGES.evasion.youSucceeded(getPlayerNameFn(opponentId));

            // Act
            const result = service.getCombatActionMessage(myPlayerId, evasionData, getPlayerNameFn);

            // Assert
            expect(combatDataMapperSpy.mapToDiceRolls).toHaveBeenCalledWith(evasionData);
            expect(result).toBe(expectedMessage);
        });
    });

    describe('getCombatTurnHandler', () => {
        let combatTurnData: CombatTurnEventDto;

        beforeEach(() => {
            combatTurnData = {
                channelId: 'channel-1',
                attackerId: opponentId,
                defenderId: myPlayerId,
                currentAttackerId: opponentId,
                turnTimeRemaining: 30,
                turnDuration: 30,
                evasionAttemptsLeft: {},
            };
        });

        it('should return your turn message when player is involved and it is their turn', () => {
            // Arrange
            const yourTurnData = {
                ...combatTurnData,
                currentAttackerId: myPlayerId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatTurn.yourTurn;

            // Act
            const messageHandler = service.getCombatTurnHandler(myPlayerId, yourTurnData, getPlayerNameFn);
            const result = messageHandler();

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return opponent turn message when player is involved but it is not their turn', () => {
            // Arrange
            const opponentTurnData = {
                ...combatTurnData,
                attackerId: myPlayerId,
                defenderId: opponentId,
                currentAttackerId: opponentId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatTurn.playerTurn(getPlayerNameFn(opponentId));

            // Act
            const messageHandler = service.getCombatTurnHandler(myPlayerId, opponentTurnData, getPlayerNameFn);
            const result = messageHandler();

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return generic combat message when player is not involved', () => {
            // Arrange
            const observerData = {
                ...combatTurnData,
                attackerId: opponentId,
                defenderId: otherPlayerId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatStart.betweenPlayers(getPlayerNameFn(opponentId), getPlayerNameFn(otherPlayerId));

            // Act
            const messageHandler = service.getCombatTurnHandler(myPlayerId, observerData, getPlayerNameFn);
            const result = messageHandler();

            // Assert
            expect(result).toBe(expectedMessage);
        });
    });

    describe('getCombatVictoryMessage', () => {
        let combatCompletedData: CombatCompletedEventDto;

        beforeEach(() => {
            combatCompletedData = {
                channelId: 'channel-1',
                winnerId: opponentId,
                loserId: myPlayerId,
                endReason: CombatEndReasonType.PlayerVictory,
                attackerId: opponentId,
                defenderId: myPlayerId,
            };
        });

        it('should return generic message when winnerId is invalid', () => {
            // Arrange
            const noWinnerData = {
                ...combatCompletedData,
                winnerId: undefined,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.generic;

            // Act
            const result = (service as any).getCombatVictoryMessage(myPlayerId, noWinnerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return winner message when player won', () => {
            // Arrange
            const winnerData = {
                ...combatCompletedData,
                winnerId: myPlayerId,
                loserId: opponentId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.youWon;

            // Act
            const result = (service as any).getCombatVictoryMessage(myPlayerId, winnerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return loser message when player lost', () => {
            // Arrange
            const loserData = {
                ...combatCompletedData,
                winnerId: opponentId,
                loserId: myPlayerId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.youLost(getPlayerNameFn(opponentId));

            // Act
            const result = (service as any).getCombatVictoryMessage(myPlayerId, loserData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return observer message when player is not involved', () => {
            // Arrange
            const observerData = {
                ...combatCompletedData,
                winnerId: opponentId,
                loserId: otherPlayerId,
                attackerId: opponentId,
                defenderId: otherPlayerId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.betweenPlayersWithWinner(
                getPlayerNameFn(opponentId),
                getPlayerNameFn(otherPlayerId),
                getPlayerNameFn(opponentId),
            );

            // Act
            const result = (service as any).getCombatVictoryMessage(myPlayerId, observerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should handle missing attackerId and defenderId in victory message for observers', () => {
            // Arrange
            const missingIdsData = {
                ...combatCompletedData,
                winnerId: opponentId,
                loserId: otherPlayerId,
                attackerId: undefined,
                defenderId: undefined,
            };

            // Should use winner/loser IDs as fallbacks for the between players message
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.betweenPlayersWithWinner(
                getPlayerNameFn(opponentId), // winner used as player1
                getPlayerNameFn(otherPlayerId), // loser used as player2
                getPlayerNameFn(opponentId), // winner
            );

            // Act
            const result = (service as any).getCombatVictoryMessage(myPlayerId, missingIdsData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });
    });

    describe('getCombatEvasionMessage', () => {
        let combatCompletedData: CombatCompletedEventDto;

        beforeEach(() => {
            combatCompletedData = {
                channelId: 'channel-1',
                winnerId: opponentId,
                loserId: myPlayerId,
                endReason: CombatEndReasonType.PlayerEvasion,
                attackerId: opponentId,
                defenderId: myPlayerId,
            };
        });

        it('should return generic message when winnerId is invalid', () => {
            // Arrange
            const invalidWinnerData = {
                ...combatCompletedData,
                winnerId: undefined as any,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.generic;

            // Act
            const result = (service as any).getCombatEvasionMessage(myPlayerId, invalidWinnerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return generic message when loserId is invalid', () => {
            // Arrange
            const invalidLoserData = {
                ...combatCompletedData,
                loserId: undefined as any,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.generic;

            // Act
            const result = (service as any).getCombatEvasionMessage(myPlayerId, invalidLoserData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return evader message when player evaded', () => {
            // Arrange
            const evaderData = {
                ...combatCompletedData,
                winnerId: opponentId,
                loserId: myPlayerId,
                attackerId: opponentId,
                defenderId: myPlayerId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.youEvaded(getPlayerNameFn(opponentId));

            // Act
            const result = (service as any).getCombatEvasionMessage(myPlayerId, evaderData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return attacker message when opponent evaded player', () => {
            // Arrange
            const attackerData = {
                ...combatCompletedData,
                winnerId: myPlayerId,
                loserId: opponentId,
                attackerId: myPlayerId,
                defenderId: opponentId,
            };

            // When the player is the attacker and the opponent is the defender who evades
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.opponentEvaded(getPlayerNameFn(opponentId));

            // Act
            const result = (service as any).getCombatEvasionMessage(myPlayerId, attackerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return observer message when player is not involved', () => {
            // Arrange
            const observerData = {
                ...combatCompletedData,
                winnerId: opponentId,
                loserId: otherPlayerId,
                attackerId: opponentId,
                defenderId: otherPlayerId,
            };
            // The loser is the one who evades
            const evaderId = otherPlayerId;
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.playerEvaded(
                getPlayerNameFn(opponentId),
                getPlayerNameFn(otherPlayerId),
                getPlayerNameFn(evaderId),
            );

            // Act
            const result = (service as any).getCombatEvasionMessage(myPlayerId, observerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });
    });

    describe('getCombatAbandonmentMessage', () => {
        let combatCompletedData: CombatCompletedEventDto;

        beforeEach(() => {
            combatCompletedData = {
                channelId: 'channel-1',
                winnerId: opponentId,
                loserId: myPlayerId,
                endReason: CombatEndReasonType.PlayerAbandonment,
                attackerId: opponentId,
                defenderId: myPlayerId,
            };
        });

        it('should return generic message when winnerId is invalid', () => {
            // Arrange
            const invalidWinnerData = {
                ...combatCompletedData,
                winnerId: undefined,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.generic;

            // Act
            const result = (service as any).getCombatAbandonmentMessage(myPlayerId, invalidWinnerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return generic message when loserId is invalid', () => {
            // Arrange
            const invalidLoserData = {
                ...combatCompletedData,
                loserId: undefined,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.generic;

            // Act
            const result = (service as any).getCombatAbandonmentMessage(myPlayerId, invalidLoserData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return abandoned message when opponent abandoned the player', () => {
            // Arrange
            const abandonedData = {
                ...combatCompletedData,
                winnerId: myPlayerId,
                loserId: opponentId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.opponentAbandoned(getPlayerNameFn(opponentId));

            // Act
            const result = (service as any).getCombatAbandonmentMessage(myPlayerId, abandonedData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return abandoner message when player abandoned the fight', () => {
            // Arrange
            const abandonerData = {
                ...combatCompletedData,
                winnerId: opponentId,
                loserId: myPlayerId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.youAbandoned(getPlayerNameFn(opponentId));

            // Act
            const result = (service as any).getCombatAbandonmentMessage(myPlayerId, abandonerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return observer message when player is not involved', () => {
            // Arrange
            const observerData = {
                ...combatCompletedData,
                winnerId: opponentId,
                loserId: otherPlayerId,
                attackerId: opponentId,
                defenderId: otherPlayerId,
            };
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.playerAbandoned(
                getPlayerNameFn(opponentId),
                getPlayerNameFn(otherPlayerId),
                getPlayerNameFn(otherPlayerId),
            );

            // Act
            const result = (service as any).getCombatAbandonmentMessage(myPlayerId, observerData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should handle missing attackerId and defenderId in abandonment message for observers', () => {
            // Arrange
            const missingIdsData = {
                ...combatCompletedData,
                winnerId: opponentId,
                loserId: otherPlayerId,
                attackerId: undefined,
                defenderId: undefined,
            };

            // Should use playerAbandoned with winner/loser IDs when attacker/defender IDs are missing
            const expectedMessage = JOURNAL_MESSAGES.combatEnd.playerAbandoned(
                getPlayerNameFn(opponentId), // winner
                getPlayerNameFn(otherPlayerId), // loser
                getPlayerNameFn(otherPlayerId), // loser is the one who abandoned
            );

            // Act
            const result = (service as any).getCombatAbandonmentMessage(myPlayerId, missingIdsData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });
    });

    describe('getDoorStateChangeMessage', () => {
        let boardUpdatedData: BoardUpdatedEventDto;

        beforeEach(() => {
            boardUpdatedData = {
                channelId: 'channel-1',
                operationType: BoardChangeOperation.Changed,
                targetElement: {
                    position: { row: 1, col: 1 },
                    doorState: DoorState.Open,
                    tileType: TileType.Door,
                },
                playerId: opponentId,
            };
        });

        it('should return empty string when doorState is undefined', () => {
            // Arrange
            const noDoorStateData = {
                ...boardUpdatedData,
                targetElement: {
                    ...boardUpdatedData.targetElement,
                    doorState: undefined,
                },
            };

            // Act
            const result = service.getDoorStateChangeMessage(myPlayerId, noDoorStateData, getPlayerNameFn);

            // Assert
            expect(result).toBe('');
        });

        it('should return opening door message when player opened the door', () => {
            // Arrange
            const openDoorData = {
                ...boardUpdatedData,
                playerId: myPlayerId,
                targetElement: {
                    ...boardUpdatedData.targetElement,
                    doorState: DoorState.Open,
                },
            };
            const expectedMessage = JOURNAL_MESSAGES.door.youOpened;

            // Act
            const result = service.getDoorStateChangeMessage(myPlayerId, openDoorData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return closing door message when player closed the door', () => {
            // Arrange
            const closeDoorData = {
                ...boardUpdatedData,
                playerId: myPlayerId,
                targetElement: {
                    ...boardUpdatedData.targetElement,
                    doorState: DoorState.Closed,
                },
            };
            const expectedMessage = JOURNAL_MESSAGES.door.youClosed;

            // Act
            const result = service.getDoorStateChangeMessage(myPlayerId, closeDoorData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return player opened door message when another player opened the door', () => {
            // Arrange
            const playerOpenedDoorData = {
                ...boardUpdatedData,
                playerId: opponentId,
                targetElement: {
                    ...boardUpdatedData.targetElement,
                    doorState: DoorState.Open,
                },
            };
            const expectedMessage = JOURNAL_MESSAGES.door.playerOpened(getPlayerNameFn(opponentId));

            // Act
            const result = service.getDoorStateChangeMessage(myPlayerId, playerOpenedDoorData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return door opened message when no player ID is provided', () => {
            // Arrange
            const noPlayerIdData = {
                ...boardUpdatedData,
                playerId: '',
                targetElement: {
                    ...boardUpdatedData.targetElement,
                    doorState: DoorState.Open,
                },
            };
            const expectedMessage = JOURNAL_MESSAGES.door.opened;

            // Act
            const result = service.getDoorStateChangeMessage(myPlayerId, noPlayerIdData, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });
    });

    describe('getDebugModeChangeMessage', () => {
        it('should return enabled message for admin when debug mode is enabled', () => {
            // Arrange
            const adminId = myPlayerId;
            const enabled = true;
            const expectedMessage = JOURNAL_MESSAGES.debugMode.youEnabled;

            // Act
            const result = service.getDebugModeChangeMessage(myPlayerId, adminId, enabled);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return disabled message for admin when debug mode is disabled', () => {
            // Arrange
            const adminId = myPlayerId;
            const enabled = false;
            const expectedMessage = JOURNAL_MESSAGES.debugMode.youDisabled;

            // Act
            const result = service.getDebugModeChangeMessage(myPlayerId, adminId, enabled);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return enabled message for observer when debug mode is enabled', () => {
            // Arrange
            const adminId = opponentId;
            const enabled = true;
            const expectedMessage = JOURNAL_MESSAGES.debugMode.adminEnabled;

            // Act
            const result = service.getDebugModeChangeMessage(myPlayerId, adminId, enabled);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it('should return disabled message for observer when debug mode is disabled', () => {
            // Arrange
            const adminId = opponentId;
            const enabled = false;
            const expectedMessage = JOURNAL_MESSAGES.debugMode.adminDisabled;

            // Act
            const result = service.getDebugModeChangeMessage(myPlayerId, adminId, enabled);

            // Assert
            expect(result).toBe(expectedMessage);
        });
    });

    describe('getTurnChangeMessage', () => {
        it("should return your turn message when it is player's turn", () => {
            // Arrange
            const currentPlayerId = myPlayerId;
            const expectedMessage = JOURNAL_MESSAGES.turn.yourTurn;

            // Act
            const result = service.getTurnChangeMessage(myPlayerId, currentPlayerId, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });

        it("should return player turn message when it is not player's turn", () => {
            // Arrange
            const currentPlayerId = opponentId;
            const expectedMessage = JOURNAL_MESSAGES.turn.playerTurn(getPlayerNameFn(opponentId));

            // Act
            const result = service.getTurnChangeMessage(myPlayerId, currentPlayerId, getPlayerNameFn);

            // Assert
            expect(result).toBe(expectedMessage);
        });
    });

    describe('getCombatEndMessage', () => {
        let combatCompletedData: CombatCompletedEventDto;

        beforeEach(() => {
            combatCompletedData = {
                channelId: 'channel-1',
                winnerId: opponentId,
                loserId: myPlayerId,
                endReason: CombatEndReasonType.PlayerVictory,
                attackerId: opponentId,
                defenderId: myPlayerId,
            };
        });

        it('should call getCombatVictoryMessage when end reason is PlayerVictory', () => {
            // Arrange
            const victoryData = {
                ...combatCompletedData,
                endReason: CombatEndReasonType.PlayerVictory,
            };
            spyOn<any>(service, 'getCombatVictoryMessage').and.returnValue('Victory Message');

            // Act
            const result = service.getCombatEndMessage(myPlayerId, victoryData, getPlayerNameFn);

            // Assert
            expect((service as any).getCombatVictoryMessage).toHaveBeenCalledWith(myPlayerId, victoryData, getPlayerNameFn);
            expect(result).toBe('Victory Message');
        });

        it('should call getCombatEvasionMessage when end reason is PlayerEvasion', () => {
            // Arrange
            const evasionData = {
                ...combatCompletedData,
                endReason: CombatEndReasonType.PlayerEvasion,
            };
            spyOn<any>(service, 'getCombatEvasionMessage').and.returnValue('Evasion Message');

            // Act
            const result = service.getCombatEndMessage(myPlayerId, evasionData, getPlayerNameFn);

            // Assert
            expect((service as any).getCombatEvasionMessage).toHaveBeenCalledWith(myPlayerId, evasionData, getPlayerNameFn);
            expect(result).toBe('Evasion Message');
        });

        it('should call getCombatAbandonmentMessage when end reason is PlayerAbandonment', () => {
            // Arrange
            const abandonmentData = {
                ...combatCompletedData,
                endReason: CombatEndReasonType.PlayerAbandonment,
            };
            spyOn<any>(service, 'getCombatAbandonmentMessage').and.returnValue('Abandonment Message');

            // Act
            const result = service.getCombatEndMessage(myPlayerId, abandonmentData, getPlayerNameFn);

            // Assert
            expect((service as any).getCombatAbandonmentMessage).toHaveBeenCalledWith(myPlayerId, abandonmentData, getPlayerNameFn);
            expect(result).toBe('Abandonment Message');
        });
    });

    describe('formatPlayerList', () => {
        it('should return empty string for empty list', () => {
            // Act
            const result = (service as any).formatPlayerList([]);

            // Assert
            expect(result).toBe('');
        });

        it('should return the name for a single player', () => {
            // Act
            const result = (service as any).formatPlayerList(['Player 1']);

            // Assert
            expect(result).toBe('Player 1');
        });

        it('should format list with two players correctly', () => {
            // Act
            const result = (service as any).formatPlayerList(['Player 1', 'Player 2']);

            // Assert
            expect(result).toBe('Player 1 et Player 2');
        });

        it('should format list with multiple players correctly', () => {
            // Act
            const result = (service as any).formatPlayerList(['Player 1', 'Player 2', 'Player 3']);

            // Assert
            expect(result).toBe('Player 1, Player 2 et Player 3');
        });
    });

    describe('getGameEndMessage', () => {
        let allPlayers: any[];

        beforeEach(() => {
            allPlayers = [
                { id: 'player-1', name: 'Player 1', hasAbandoned: false },
                { id: 'player-2', name: 'Player 2', hasAbandoned: false },
                { id: 'player-3', name: 'Player 3', hasAbandoned: false },
                { id: 'player-4', name: 'Player 4', hasAbandoned: true }, // Abandoned player
            ];
        });

        it('should return victory message when current player is winner with no other active players', () => {
            // Arrange
            const myId = 'player-1';
            const winnerId = 'player-1';
            const playersWithOnlyWinner = [
                { id: 'player-1', name: 'Player 1', hasAbandoned: false },
                { id: 'player-2', name: 'Player 2', hasAbandoned: true },
                { id: 'player-3', name: 'Player 3', hasAbandoned: true },
            ];

            // Act
            const result = service.getGameEndMessage(myId, winnerId, playersWithOnlyWinner, getPlayerNameFn);

            // Assert
            expect(result).toBe(JOURNAL_MESSAGES.gameEnd.youWon);
        });

        it('should return victory against specific players message when current player is winner', () => {
            // Arrange
            const myId = 'player-1';
            const winnerId = 'player-1';

            // Act
            const result = service.getGameEndMessage(myId, winnerId, allPlayers, getPlayerNameFn);

            // Assert
            expect(result).toBe(JOURNAL_MESSAGES.gameEnd.youWonAgainst('Player 2 et Player 3'));
        });

        it('should return loss message when current player is active but not winner', () => {
            // Arrange
            const myId = 'player-2';
            const winnerId = 'player-1';

            // Act
            const result = service.getGameEndMessage(myId, winnerId, allPlayers, getPlayerNameFn);

            // Assert
            expect(result).toBe(JOURNAL_MESSAGES.gameEnd.youLostTo('Player 1'));
        });

        it('should return player won message when current player is not active or winner', () => {
            // Arrange
            const myId = 'player-4'; // Abandoned player
            const winnerId = 'player-1';

            // Act
            const result = service.getGameEndMessage(myId, winnerId, allPlayers, getPlayerNameFn);

            // Assert
            expect(result).toBe(JOURNAL_MESSAGES.gameEnd.playerWonAgainst('Player 1', 'Player 2 et Player 3'));
        });

        it('should return simple player won message when there are no other active players', () => {
            // Arrange
            const myId = 'player-4'; // Abandoned player
            const winnerId = 'player-1';
            const playersWithOnlyWinner = [
                { id: 'player-1', name: 'Player 1', hasAbandoned: false },
                { id: 'player-2', name: 'Player 2', hasAbandoned: true },
                { id: 'player-3', name: 'Player 3', hasAbandoned: true },
                { id: 'player-4', name: 'Player 4', hasAbandoned: true },
            ];

            // Act
            const result = service.getGameEndMessage(myId, winnerId, playersWithOnlyWinner, getPlayerNameFn);

            // Assert
            expect(result).toBe(JOURNAL_MESSAGES.gameEnd.playerWon('Player 1'));
        });
    });
});
