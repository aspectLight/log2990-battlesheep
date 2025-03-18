import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { CombatService } from '@app/modules/live-session/services/combat.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { CombatInitializeRequestDto, CombatInitializeResponseDto, CombatResponseStatus, CombatSocketEvent } from '@common/dto/combat-event.dto';
import { GameEndReason } from '@common/dto/game-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { CombatLifecycleGateway } from './combat-lifecycle.gateway';
import { GameEndGateway } from './game-end.gateway';

describe('CombatLifecycleGateway', () => {
    let gateway: CombatLifecycleGateway;
    let combatService: jest.Mocked<CombatService>;
    let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;
    let gameEndGateway: jest.Mocked<GameEndGateway>;
    let server: jest.Mocked<Server>;
    let mockSocket: jest.Mocked<Socket>;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock };

    const mockAttacker: SessionParticipant = {
        id: 'attacker-id',
        name: 'Attacker',
        avatar: Avatar.RedWarrior,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 3,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
        },
        maxAttributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 3,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
        },
        attributeModifier: Attribute.Attack,
        position: { row: 0, col: 0 },
        spawnPoint: { row: 0, col: 0 },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 3,
    };

    const mockDefender: SessionParticipant = {
        id: 'defender-id',
        name: 'Defender',
        avatar: Avatar.BlueWarrior,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 3,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 10,
        },
        maxAttributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 3,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 10,
        },
        attributeModifier: Attribute.Defense,
        position: { row: 1, col: 1 },
        spawnPoint: { row: 1, col: 1 },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 3,
    };

    const mockDefenderNoActions: SessionParticipant = {
        ...mockDefender,
        actionsPerRound: 0,
    };

    const mockDefenderAbandoned: SessionParticipant = {
        ...mockDefender,
        hasAbandoned: true,
    };

    const mockAttackerMultipleWins: SessionParticipant = {
        ...mockAttacker,
        combatsWon: 3,
    };

    const mockChannelId = 'test-channel';
    const mockCombatRequest: CombatInitializeRequestDto = {
        defenderId: mockDefender.id,
        channelId: mockChannelId,
    };

    const mockCombatResult = {
        winnerId: mockAttacker.id,
        attacker: mockAttacker,
        defender: mockDefender,
        newPosition: { row: 5, col: 5 },
    };

    const mockSession: LiveSession = {
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: 'host-id',
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 2,
        },
        state: {
            currentTurnPlayerId: mockAttacker.id,
            nextPlayerId: mockDefender.id,
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        participants: [mockAttacker, mockDefender],
        worldMap: {
            size: GameSize.Medium,
            terrain: [[{ position: { row: 0, col: 0 }, type: TileType.Grass }]],
            objects: [{ position: { row: 1, col: 1 }, type: ItemType.Potion }],
        },
    };

    beforeEach(async () => {
        logger = {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        jest.spyOn(Logger.prototype, 'log').mockImplementation(logger.log);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(logger.warn);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(logger.error);

        mockSocket = {
            id: mockAttacker.id,
            join: jest.fn(),
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
        } as unknown as jest.Mocked<Socket>;

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
            sockets: {
                sockets: new Map([
                    [mockAttacker.id, mockSocket],
                    [mockDefender.id, mockSocket],
                ]),
            },
        } as unknown as jest.Mocked<Server>;

        combatService = {
            processCombat: jest.fn().mockReturnValue(mockCombatResult),
        } as unknown as jest.Mocked<CombatService>;

        sessionOrchestrator = {
            getSession: jest.fn().mockReturnValue(mockSession),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        gameEndGateway = {
            handleGameEndByCombat: jest.fn(),
        } as unknown as jest.Mocked<GameEndGateway>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatLifecycleGateway,
                {
                    provide: CombatService,
                    useValue: combatService,
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: sessionOrchestrator,
                },
                {
                    provide: GameEndGateway,
                    useValue: gameEndGateway,
                },
            ],
        }).compile();

        gateway = module.get<CombatLifecycleGateway>(CombatLifecycleGateway);
        // Use private property access to inject the server
        (gateway as any).server = server;

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('should initialize correctly', () => {
        gateway.afterInit();
        expect(logger.log).toHaveBeenCalledWith('Combat Lifecycle Gateway initialized');
    });

    describe('handleCombatInitialization', () => {
        it('should successfully process combat', () => {
            const response = gateway.handleCombatInitialization(mockSocket, mockCombatRequest);

            expect(response).toEqual({
                status: CombatResponseStatus.Success,
                defenderId: mockDefender.id,
            });

            expect(combatService.processCombat).toHaveBeenCalledWith(mockAttacker, mockDefender, mockChannelId, mockSession.participants);

            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.emit).toHaveBeenCalledWith(
                CombatSocketEvent.Completed,
                expect.objectContaining({
                    channelId: mockChannelId,
                    winnerId: mockAttacker.id,
                    loserId: mockDefender.id,
                }),
            );
        });

        it('should handle error when combat processing fails', () => {
            const error = new Error('Test error');
            jest.spyOn(combatService, 'processCombat').mockImplementation(() => {
                throw error;
            });

            const response = gateway.handleCombatInitialization(mockSocket, mockCombatRequest);

            expect(response).toEqual({
                status: CombatResponseStatus.ServerError,
            });

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error processing combat initiation'));
        });

        it('should reject combat between same player', () => {
            const samPlayerRequest: CombatInitializeRequestDto = {
                defenderId: mockAttacker.id,
                channelId: mockChannelId,
            };

            const response = gateway.handleCombatInitialization(mockSocket, samPlayerRequest);

            expect(response).toEqual({
                status: CombatResponseStatus.SamePlayerError,
            });

            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Combat validation failed'));
            expect(combatService.processCombat).not.toHaveBeenCalled();
        });

        it('should reject combat when session not found', () => {
            sessionOrchestrator.getSession.mockReturnValueOnce(null);

            const response = gateway.handleCombatInitialization(mockSocket, mockCombatRequest);

            expect(response).toEqual({
                status: CombatResponseStatus.SessionNotFound,
            });

            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Session validation failed'));
            expect(combatService.processCombat).not.toHaveBeenCalled();
        });

        it('should reject combat when player not found', () => {
            const invalidPlayerRequest: CombatInitializeRequestDto = {
                defenderId: 'non-existent-id',
                channelId: mockChannelId,
            };

            const response = gateway.handleCombatInitialization(mockSocket, invalidPlayerRequest);

            expect(response).toEqual({
                status: CombatResponseStatus.PlayerNotFound,
            });

            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Session validation failed'));
            expect(combatService.processCombat).not.toHaveBeenCalled();
        });

        it('should reject combat when player has abandoned', () => {
            const sessionWithAbandonedPlayer: LiveSession = {
                ...mockSession,
                participants: [mockAttacker, mockDefenderAbandoned],
            };

            sessionOrchestrator.getSession.mockReturnValueOnce(sessionWithAbandonedPlayer);

            const response = gateway.handleCombatInitialization(mockSocket, mockCombatRequest);

            expect(response).toEqual({
                status: CombatResponseStatus.PlayerAbandoned,
            });

            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Session validation failed'));
            expect(combatService.processCombat).not.toHaveBeenCalled();
        });

        it('should reject combat when player has no actions', () => {
            const sessionWithNoActionsPlayer: LiveSession = {
                ...mockSession,
                participants: [mockAttacker, mockDefenderNoActions],
            };

            sessionOrchestrator.getSession.mockReturnValueOnce(sessionWithNoActionsPlayer);

            const response = gateway.handleCombatInitialization(mockSocket, mockCombatRequest);

            expect(response).toEqual({
                status: CombatResponseStatus.PlayerNoActions,
            });

            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Session validation failed'));
            expect(combatService.processCombat).not.toHaveBeenCalled();
        });

        it('should trigger game end when player reaches win threshold', () => {
            const sessionWithMultiWinPlayer: LiveSession = {
                ...mockSession,
                participants: [mockAttackerMultipleWins, mockDefender],
            };

            sessionOrchestrator.getSession.mockReturnValueOnce(sessionWithMultiWinPlayer);
            sessionOrchestrator.getSession.mockReturnValueOnce(sessionWithMultiWinPlayer);

            const response = gateway.handleCombatInitialization(mockSocket, mockCombatRequest);

            expect(response).toEqual({
                status: CombatResponseStatus.Success,
                defenderId: mockDefender.id,
            });

            expect(gameEndGateway.handleGameEndByCombat).toHaveBeenCalledWith({
                channelId: mockChannelId,
                winnerId: mockAttacker.id,
                reason: GameEndReason.CombatDomination,
            });

            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('has won 3 combats, ending game'));
        });
    });

    describe('error handling', () => {
        it('should extract error message from Error object', () => {
            const error = new Error('Test error message');
            const result = (gateway as any).handleError('Test error', error) as CombatInitializeResponseDto;

            expect(result).toEqual({
                status: CombatResponseStatus.ServerError,
            });

            expect(logger.error).toHaveBeenCalledWith('Test error: Test error message');
        });

        it('should handle unknown error types', () => {
            const error = 'string error';
            const result = (gateway as any).handleError('Test error', error) as CombatInitializeResponseDto;

            expect(result).toEqual({
                status: CombatResponseStatus.ServerError,
            });

            expect(logger.error).toHaveBeenCalledWith('Test error: Unknown error');
        });

        it('should log error stack if available', () => {
            const error = new Error('Test error with stack');
            (gateway as any).handleError('Test error', error);

            expect(logger.error).toHaveBeenCalledWith(expect.stringMatching('Error: Test error with stack'));
        });

        it('should handle missing error stack', () => {
            const error = { message: 'Error without stack' };
            (gateway as any).handleError('Test error', error);

            expect(logger.error).toHaveBeenCalledWith('No stack trace available');
        });
    });
});
