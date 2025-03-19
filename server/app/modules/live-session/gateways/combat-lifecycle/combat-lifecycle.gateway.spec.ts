/* eslint-disable max-lines */
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { GameEndGateway } from '@app/modules/live-session/gateways/game-end/game-end.gateway';
import { CombatService } from '@app/modules/live-session/services/combat.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { CombatLifecycleGateway } from './combat-lifecycle.gateway';

import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { CombatInitializeRequestDto, CombatResponseStatus, CombatSocketEvent } from '@common/dtos/combat-event.dto';
import { GameEndReason } from '@common/dtos/game-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';

// Constants
const REQUIRED_COMBAT_WINS = 3;

describe('CombatLifecycleGateway', () => {
    let gateway: CombatLifecycleGateway;
    let mockCombatService: Partial<CombatService>;
    let mockSessionOrchestrator: Partial<LiveSessionOrchestrator>;
    let mockGameEndGateway: Partial<GameEndGateway>;
    let mockServer: Partial<Server>;
    let mockSocket: Partial<Socket>;
    let loggerSpy: jest.SpyInstance;

    // Test constants
    const channelId = 'test-channel';
    const attackerId = 'attacker-id';
    const defenderId = 'defender-id';
    const hostId = 'host-id';

    // Mock participant creation helper
    const createMockParticipant = (id: string, combatsWon = 0, actionsPerRound = 1): SessionParticipant => ({
        id,
        name: `Player-${id}`,
        avatar: id === attackerId ? Avatar.RedPawn : Avatar.BluePawn,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Speed]: 5,
        },
        maxAttributes: {
            [Attribute.Health]: 100,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Speed]: 5,
        },
        attributeModifier: Attribute.Attack,
        position: { row: 0, col: 0 },
        spawnPoint: { row: 0, col: 0 },
        combatsWon,
        hasAbandoned: false,
        actionsPerRound,
    });

    // Mock session creation helper
    const createMockSession = (attackerWins = 0, defenderAbandoned = false, attackerActions = 1): LiveSession => ({
        channelId,
        roomId: channelId,
        hostId,
        participants: [
            createMockParticipant(attackerId, attackerWins, attackerActions),
            {
                ...createMockParticipant(defenderId),
                hasAbandoned: defenderAbandoned,
            },
        ],
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 2,
        },
        state: {
            currentTurnPlayerId: attackerId,
            nextPlayerId: defenderId,
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        worldMap: {
            size: GameSize.Medium,
            terrain: [[]],
            objects: [],
        },
    });

    beforeEach(async () => {
        // Mock logger
        loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
        jest.spyOn(Logger.prototype, 'error').mockImplementation();
        jest.spyOn(Logger.prototype, 'warn').mockImplementation();

        // Create mock services
        mockCombatService = {
            processCombat: jest.fn().mockImplementation((attacker, defender) => ({
                winnerId: attacker.id,
                loserId: defender.id,
            })),
        };

        mockSessionOrchestrator = {
            getSession: jest.fn().mockImplementation(() => createMockSession()),
        };

        mockGameEndGateway = {
            handleGameEndByCombat: jest.fn(),
        };

        // Create mock socket and server
        mockSocket = {
            id: attackerId,
            emit: jest.fn(),
        };

        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        // Create testing module
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatLifecycleGateway,
                { provide: CombatService, useValue: mockCombatService },
                { provide: LiveSessionOrchestrator, useValue: mockSessionOrchestrator },
                { provide: GameEndGateway, useValue: mockGameEndGateway },
            ],
        }).compile();

        gateway = module.get<CombatLifecycleGateway>(CombatLifecycleGateway);

        // Set the server property manually since it's decorated with @WebSocketServer()
        (gateway as any).server = mockServer;
    });

    describe('afterInit', () => {
        it('should initialize the gateway successfully', () => {
            // Act
            gateway.afterInit();

            // Assert
            expect(loggerSpy).toHaveBeenCalledWith('Combat Lifecycle Gateway initialized');
        });
    });

    describe('handleCombatInitialization', () => {
        const createCombatRequest = (): CombatInitializeRequestDto => ({
            defenderId,
            channelId,
        });

        it('should process combat successfully with valid inputs', () => {
            // Arrange
            const request = createCombatRequest();

            // Act
            const result = gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(result).toEqual({
                status: CombatResponseStatus.Success,
                defenderId,
            });
            expect(mockCombatService.processCombat).toHaveBeenCalled();
            expect(mockServer.to).toHaveBeenCalledWith(channelId);
            expect(mockServer.emit).toHaveBeenCalledWith(
                CombatSocketEvent.Completed,
                expect.objectContaining({
                    channelId,
                    winnerId: attackerId,
                    loserId: defenderId,
                }),
            );
        });

        it('should return error when attacker and defender are the same player', () => {
            // Arrange
            const samePlayerRequest: CombatInitializeRequestDto = {
                defenderId: attackerId,
                channelId,
            };

            // Act
            const result = gateway.handleCombatInitialization(mockSocket as Socket, samePlayerRequest);

            // Assert
            expect(result).toEqual({
                status: CombatResponseStatus.SamePlayerError,
            });
            expect(mockCombatService.processCombat).not.toHaveBeenCalled();
        });

        it('should return error when session is not found', () => {
            // Arrange
            const request = createCombatRequest();
            mockSessionOrchestrator.getSession = jest.fn().mockReturnValue(null);

            // Act
            const result = gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(result).toEqual({
                status: CombatResponseStatus.SessionNotFound,
            });
            expect(mockCombatService.processCombat).not.toHaveBeenCalled();
        });

        it('should return error when player is not found in session', () => {
            // Arrange
            const request = createCombatRequest();
            mockSessionOrchestrator.getSession = jest.fn().mockReturnValue({
                ...createMockSession(),
                participants: [createMockParticipant('different-id')],
            });

            // Act
            const result = gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(result).toEqual({
                status: CombatResponseStatus.PlayerNotFound,
            });
            expect(mockCombatService.processCombat).not.toHaveBeenCalled();
        });

        it('should return error when player has abandoned the game', () => {
            // Arrange
            const request = createCombatRequest();
            mockSessionOrchestrator.getSession = jest.fn().mockReturnValue(createMockSession(0, true));

            // Act
            const result = gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(result).toEqual({
                status: CombatResponseStatus.PlayerAbandoned,
            });
            expect(mockCombatService.processCombat).not.toHaveBeenCalled();
        });

        it('should return error when player has no actions left', () => {
            // Arrange
            const request = createCombatRequest();
            mockSessionOrchestrator.getSession = jest.fn().mockReturnValue(createMockSession(0, false, 0));

            // Act
            const result = gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(result).toEqual({
                status: CombatResponseStatus.PlayerNoActions,
            });
            expect(mockCombatService.processCombat).not.toHaveBeenCalled();
        });

        it('should handle exceptions gracefully', () => {
            // Arrange
            const request = createCombatRequest();
            mockSessionOrchestrator.getSession = jest.fn().mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act
            const result = gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(result).toEqual({
                status: CombatResponseStatus.ServerError,
            });
        });
    });

    describe('Combat win condition', () => {
        it('should check win condition after successful combat', () => {
            // Arrange
            const request: CombatInitializeRequestDto = {
                defenderId,
                channelId,
            };

            // Attacker has reached the required number of wins
            mockSessionOrchestrator.getSession = jest.fn().mockReturnValue(createMockSession(REQUIRED_COMBAT_WINS));

            // Act
            gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(mockGameEndGateway.handleGameEndByCombat).toHaveBeenCalledWith({
                channelId,
                winnerId: attackerId,
                reason: GameEndReason.CombatDomination,
            });
        });

        it('should not trigger win condition when player has not reached required wins', () => {
            // Arrange
            const request: CombatInitializeRequestDto = {
                defenderId,
                channelId,
            };

            // Attacker has only 2 wins, not enough for win condition (requires 3)
            mockSessionOrchestrator.getSession = jest.fn().mockReturnValue(createMockSession(2));

            // Act
            gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(mockGameEndGateway.handleGameEndByCombat).not.toHaveBeenCalled();
        });

        it('should not trigger win condition check when session is not found after combat', () => {
            // Arrange
            const request: CombatInitializeRequestDto = {
                defenderId,
                channelId,
            };

            // First call returns a session for the combat processing
            // Second call during win condition check returns null
            mockSessionOrchestrator.getSession = jest.fn().mockReturnValueOnce(createMockSession()).mockReturnValueOnce(null);

            // Act
            gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(mockGameEndGateway.handleGameEndByCombat).not.toHaveBeenCalled();
        });

        it('should not trigger win condition check when player is not found after combat', () => {
            // Arrange
            const request: CombatInitializeRequestDto = {
                defenderId,
                channelId,
            };

            // First call returns a session with the attacker for the combat processing
            // Second call during win condition check returns a session without the attacker
            mockSessionOrchestrator.getSession = jest
                .fn()
                .mockReturnValueOnce(createMockSession())
                .mockReturnValueOnce({
                    ...createMockSession(),
                    participants: [createMockParticipant('different-player')],
                });

            // Act
            gateway.handleCombatInitialization(mockSocket as Socket, request);

            // Assert
            expect(mockGameEndGateway.handleGameEndByCombat).not.toHaveBeenCalled();
        });
    });

    describe('Error handling', () => {
        it('should handle and log errors with stack trace', () => {
            // Arrange
            const errorSpy = jest.spyOn(Logger.prototype, 'error');
            const error = new Error('Test error with stack');

            // Act
            (gateway as any).handleError('Test message', error);

            // Assert
            expect(errorSpy).toHaveBeenCalledWith('Test message: Test error with stack');
            expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Error: Test error with stack'));
        });

        it('should handle errors without stack trace', () => {
            // Arrange
            const errorSpy = jest.spyOn(Logger.prototype, 'error');
            const error = new Error('Error object without stack');
            error.stack = undefined;

            // Act
            (gateway as any).handleError('Test message', error);

            // Assert
            expect(errorSpy).toHaveBeenCalledWith('Test message: Error object without stack');
            expect(errorSpy).toHaveBeenCalledWith('No stack trace available');
        });

        it('should handle non-Error objects', () => {
            // Arrange
            const errorSpy = jest.spyOn(Logger.prototype, 'error');

            // Act
            (gateway as any).handleError('Test message', 'string error');

            // Assert
            expect(errorSpy).toHaveBeenCalledWith('Test message: Unknown error');
        });
    });

    describe('Private method tests', () => {
        // Testing private methods using type assertion to access them

        it('should create participants from request correctly', () => {
            // Arrange
            const request: CombatInitializeRequestDto = {
                defenderId,
                channelId,
            };

            // Act
            const result = (gateway as any).createParticipantsFromRequest(attackerId, request);

            // Assert
            expect(result).toEqual({
                attackerId,
                defenderId,
                channelId,
            });
        });

        it('should create combat process result correctly', () => {
            // Act
            const result = (gateway as any).createCombatProcessResult(attackerId, defenderId);

            // Assert
            expect(result).toEqual({
                success: true,
                winnerId: attackerId,
                loserId: defenderId,
                response: {
                    status: CombatResponseStatus.Success,
                    defenderId,
                },
            });
        });

        it('should extract error message from Error object', () => {
            // Arrange
            const error = new Error('Test error message');

            // Act
            const result = (gateway as any).extractErrorMessage(error);

            // Assert
            expect(result).toBe('Test error message');
        });

        it('should handle unknown error when extracting message', () => {
            // Act
            const result = (gateway as any).extractErrorMessage('not an error object');

            // Assert
            expect(result).toBe('Unknown error');
        });

        it('should create completed event DTO correctly', () => {
            // Act
            const result = (gateway as any).createCompletedEventDto(channelId, attackerId, defenderId);

            // Assert
            expect(result).toEqual({
                channelId,
                winnerId: attackerId,
                loserId: defenderId,
            });
        });

        it('should find combat players correctly', () => {
            // Arrange
            const session = createMockSession();

            // Act
            const result = (gateway as any).findCombatPlayers(session, attackerId, defenderId);

            // Assert
            expect(result).toEqual({
                attacker: session.participants[0],
                defender: session.participants[1],
            });
        });

        it('should handle checkForWinCondition with null session', () => {
            // Arrange
            mockSessionOrchestrator.getSession = jest.fn().mockReturnValue(null);
            const checkWinThresholdSpy = jest.spyOn(gateway as any, 'checkWinThreshold');

            // Act
            (gateway as any).checkForWinCondition(channelId, attackerId);

            // Assert
            expect(mockSessionOrchestrator.getSession).toHaveBeenCalledWith(channelId);
            expect(checkWinThresholdSpy).not.toHaveBeenCalled();
        });

        it('should handle checkForWinCondition with player not found', () => {
            // Arrange
            const sessionWithoutAttacker = {
                ...createMockSession(),
                participants: [createMockParticipant(defenderId)],
            };
            mockSessionOrchestrator.getSession = jest.fn().mockReturnValue(sessionWithoutAttacker);
            const checkWinThresholdSpy = jest.spyOn(gateway as any, 'checkWinThreshold');

            // Act
            (gateway as any).checkForWinCondition(channelId, attackerId);

            // Assert
            expect(mockSessionOrchestrator.getSession).toHaveBeenCalledWith(channelId);
            expect(checkWinThresholdSpy).not.toHaveBeenCalled();
        });
    });
});
