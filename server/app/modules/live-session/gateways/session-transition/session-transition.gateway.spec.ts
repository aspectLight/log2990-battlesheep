/* eslint-disable max-lines */
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { GameService } from '@app/modules/game/services/game.service';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { LobbyParticipant } from '@app/modules/live-session/models/participants';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition.service';
import { GameSocketEvent } from '@common/dtos/game-event.dto';
import { StartGameFailureReason, StartLiveSessionRequestDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { SessionTransitionGateway } from './session-transition.gateway';

// Constants to avoid magic numbers
const MAX_PLAYERS_LIMIT = 4;
const LOG_COUNT_WITH_LIVE_SESSION = 4;
const LOG_COUNT_WITHOUT_LIVE_SESSION = 3;

describe('SessionTransitionGateway', () => {
    let gateway: SessionTransitionGateway;
    let sessionRegistryMock: Partial<SessionRegistryService>;
    let sessionTransitionMock: Partial<SessionTransitionService>;
    let gameServiceMock: Partial<GameService>;
    let serverMock: Server;
    let loggerMock: Partial<Logger>;
    let socketMock: Partial<Socket>;

    const ROOM_ID = 'test-room-1';
    const CLIENT_ID = 'test-client-1';
    const GAME_TEMPLATE_ID = 'game-template-1';
    const HOST_ID = CLIENT_ID;

    const createCompleteLobbyParticipant = (id: string): LobbyParticipant => ({
        id,
        name: `Player ${id}`,
        avatar: Avatar.BlueArcher,
        attributeModifier: Attribute.Health,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 5,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 5,
        },
    });

    const createIncompleteLobbyParticipant = (id: string): LobbyParticipant => ({
        id,
    });

    const createMockLobby = (hostId: string, players: LobbyParticipant[] = []): GameLobby => ({
        channelId: ROOM_ID,
        gameTemplateId: GAME_TEMPLATE_ID,
        hostId,
        players,
        maxPlayers: MAX_PLAYERS_LIMIT,
    });

    beforeEach(async () => {
        // Set up mocks
        serverMock = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
            in: jest.fn().mockReturnThis(),
            fetchSockets: jest.fn().mockResolvedValue([{ id: CLIENT_ID }]),
        } as unknown as Server;

        socketMock = {
            id: CLIENT_ID,
        } as Partial<Socket>;

        loggerMock = {
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
        };

        sessionRegistryMock = {
            getSession: jest.fn(),
            deleteSession: jest.fn(),
        } as unknown as SessionRegistryService;

        sessionTransitionMock = {
            transitionToLiveSession: jest.fn(),
        };

        gameServiceMock = {
            getGameMaxPlayer: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SessionTransitionGateway,
                {
                    provide: SessionRegistryService,
                    useValue: sessionRegistryMock,
                },
                {
                    provide: SessionTransitionService,
                    useValue: sessionTransitionMock,
                },
                {
                    provide: GameService,
                    useValue: gameServiceMock,
                },
            ],
        }).compile();

        gateway = module.get<SessionTransitionGateway>(SessionTransitionGateway);

        // Override the logger and server instances
        (gateway as any).logger = loggerMock;
        (gateway as any).server = serverMock;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('lifecycle hooks', () => {
        it('should log initialization message when afterInit is called', () => {
            gateway.afterInit();
            expect(loggerMock.log).toHaveBeenCalledWith('Session Transition Gateway initialized');
        });

        it('should log initialization message when onModuleInit is called', () => {
            gateway.onModuleInit();
            expect(loggerMock.log).toHaveBeenCalledWith('Session Transition Gateway initializing');
        });

        it('should handle errors during onModuleInit', () => {
            jest.spyOn(loggerMock, 'log').mockImplementation(() => {
                throw new Error('Test error');
            });

            gateway.onModuleInit();

            expect(loggerMock.error).toHaveBeenCalledWith(expect.stringContaining('Error during Session Transition Gateway initialization'));
        });

        it('should log shutdown message when onModuleDestroy is called', () => {
            gateway.onModuleDestroy();
            expect(loggerMock.log).toHaveBeenCalledWith('Session Transition Gateway shutting down');
        });

        it('should handle errors during onModuleDestroy', () => {
            jest.spyOn(loggerMock, 'log').mockImplementation(() => {
                throw new Error('Test error');
            });

            gateway.onModuleDestroy();

            expect(loggerMock.error).toHaveBeenCalledWith(expect.stringContaining('Error during Session Transition Gateway cleanup'));
        });
    });

    describe('handleStartGame', () => {
        const startGameRequest: StartLiveSessionRequestDto = {
            roomId: ROOM_ID,
        };

        it('should successfully start a game session', async () => {
            // Setup mocked lobby with 2 complete participants
            const mockLobby = createMockLobby(HOST_ID, [createCompleteLobbyParticipant(HOST_ID), createCompleteLobbyParticipant('player-2')]);

            (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);
            (gameServiceMock.getGameMaxPlayer as jest.Mock).mockResolvedValue(MAX_PLAYERS_LIMIT);
            (sessionTransitionMock.transitionToLiveSession as jest.Mock).mockResolvedValue({
                success: true,
                initResponse: { success: true, sessionId: ROOM_ID },
            });

            const result = await gateway.handleStartGame(socketMock as Socket, startGameRequest);

            expect(result).toEqual({ success: true });
            expect(serverMock.to).toHaveBeenCalledWith(ROOM_ID);
            expect(serverMock.emit).toHaveBeenCalledTimes(2); // Once for game started, once for init response
        });

        it('should handle errors and return a server error response', async () => {
            // Force an error by making sessionRegistry.getSession throw
            (sessionRegistryMock.getSession as jest.Mock).mockImplementation(() => {
                throw new Error('Test error');
            });

            const result = await gateway.handleStartGame(socketMock as Socket, startGameRequest);

            expect(result).toEqual({
                success: false,
                reason: StartGameFailureReason.ServerError,
            });
            expect(loggerMock.error).toHaveBeenCalled();
        });
    });

    describe('validateLobby', () => {
        it('should return invalid if lobby does not exist', async () => {
            (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(null);

            const result = await (gateway as any).validateLobby({ roomId: ROOM_ID, clientId: CLIENT_ID });

            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.RoomNotFound,
            });
        });

        it('should return invalid if client is not the host', async () => {
            const mockLobby = createMockLobby('different-host-id');
            (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);

            const result = await (gateway as any).validateLobby({ roomId: ROOM_ID, clientId: CLIENT_ID });

            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.NotAdmin,
            });
        });

        it('should return invalid if not all players have completed character setup', async () => {
            const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID), createIncompleteLobbyParticipant('player-2')]);
            (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);

            const result = await (gateway as any).validateLobby({ roomId: ROOM_ID, clientId: CLIENT_ID });

            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.IncompleteSetup,
            });
        });

        it('should return valid if all validations pass', async () => {
            const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID), createCompleteLobbyParticipant('player-2')]);
            (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);

            const result = await (gateway as any).validateLobby({ roomId: ROOM_ID, clientId: CLIENT_ID });

            expect(result.isValid).toBe(true);
            expect(result.lobby).toEqual(mockLobby);
        });
    });

    describe('validateLobbyExists', () => {
        it('should return valid result when lobby exists', () => {
            const mockLobby = createMockLobby(HOST_ID);
            (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);

            const result = (gateway as any).validateLobbyExists(ROOM_ID);

            expect(result.isValid).toBe(true);
            expect(result.lobby).toEqual(mockLobby);
        });

        it('should return invalid result when lobby does not exist', () => {
            (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(null);

            const result = (gateway as any).validateLobbyExists(ROOM_ID);

            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.RoomNotFound,
            });
            expect(loggerMock.error).toHaveBeenCalled();
        });
    });

    describe('validateClientIsHost', () => {
        it('should return valid result when client is host', () => {
            const mockLobby = createMockLobby(CLIENT_ID);

            const result = (gateway as any).validateClientIsHost(CLIENT_ID, mockLobby);

            expect(result.isValid).toBe(true);
            expect(result.lobby).toEqual(mockLobby);
            expect(loggerMock.log).toHaveBeenCalled();
        });

        it('should return invalid result when client is not host', () => {
            const mockLobby = createMockLobby('different-host-id');

            const result = (gateway as any).validateClientIsHost(CLIENT_ID, mockLobby);

            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.NotAdmin,
            });
            expect(loggerMock.error).toHaveBeenCalled();
        });
    });

    describe('validateCharacterSetupComplete', () => {
        it('should return valid result when all players have completed setup', () => {
            const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID), createCompleteLobbyParticipant('player-2')]);

            const result = (gateway as any).validateCharacterSetupComplete(ROOM_ID, mockLobby);

            expect(result.isValid).toBe(true);
            expect(result.lobby).toEqual(mockLobby);
        });

        it('should return invalid result when some players have incomplete setup', () => {
            const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID), createIncompleteLobbyParticipant('player-2')]);

            const result = (gateway as any).validateCharacterSetupComplete(ROOM_ID, mockLobby);

            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.IncompleteSetup,
            });
            expect(loggerMock.error).toHaveBeenCalled();
        });
    });

    describe('validatePlayerCount', () => {
        it('should return valid result when player count is within limits', async () => {
            const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID), createCompleteLobbyParticipant('player-2')]);
            (gameServiceMock.getGameMaxPlayer as jest.Mock).mockResolvedValue(MAX_PLAYERS_LIMIT);

            const result = await (gateway as any).validatePlayerCount(ROOM_ID, mockLobby);

            expect(result.isValid).toBe(true);
            expect(loggerMock.log).toHaveBeenCalled();
        });

        it('should return invalid result when not enough players', async () => {
            const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID)]);
            (gameServiceMock.getGameMaxPlayer as jest.Mock).mockResolvedValue(MAX_PLAYERS_LIMIT);

            const result = await (gateway as any).validatePlayerCount(ROOM_ID, mockLobby);

            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.NotEnoughPlayers,
            });
            expect(loggerMock.error).toHaveBeenCalled();
        });

        it('should return invalid result when too many players', async () => {
            const mockLobby = createMockLobby(CLIENT_ID, [
                createCompleteLobbyParticipant(CLIENT_ID),
                createCompleteLobbyParticipant('player-2'),
                createCompleteLobbyParticipant('player-3'),
                createCompleteLobbyParticipant('player-4'),
                createCompleteLobbyParticipant('player-5'),
            ]);
            (gameServiceMock.getGameMaxPlayer as jest.Mock).mockResolvedValue(MAX_PLAYERS_LIMIT);

            const result = await (gateway as any).validatePlayerCount(ROOM_ID, mockLobby);

            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.TooManyPlayers,
            });
            expect(loggerMock.error).toHaveBeenCalled();
        });
    });

    describe('broadcastGameStartNotification', () => {
        it('should emit game started notification to room', () => {
            (gateway as any).broadcastGameStartNotification(ROOM_ID);

            expect(serverMock.to).toHaveBeenCalledWith(ROOM_ID);
            expect(serverMock.emit).toHaveBeenCalledWith(WaitingRoomEvent.GameStartedNotification, { roomId: ROOM_ID });
            expect(loggerMock.log).toHaveBeenCalledTimes(2);
        });
    });

    describe('performSessionTransition', () => {
        it('should successfully transition to live session and broadcast init response', async () => {
            const mockInitResponse = {
                success: true,
                sessionId: ROOM_ID,
                liveSession: { channelId: ROOM_ID },
            };

            (sessionTransitionMock.transitionToLiveSession as jest.Mock).mockResolvedValue({
                success: true,
                initResponse: mockInitResponse,
            });

            const result = await (gateway as any).performSessionTransition(ROOM_ID);

            expect(result.success).toBe(true);
            expect(sessionTransitionMock.transitionToLiveSession).toHaveBeenCalledWith(serverMock, ROOM_ID);
            expect(serverMock.to).toHaveBeenCalledWith(ROOM_ID);
            expect(serverMock.emit).toHaveBeenCalledWith(GameSocketEvent.InitializeResponse, mockInitResponse);
        });

        it('should handle transition failure', async () => {
            (sessionTransitionMock.transitionToLiveSession as jest.Mock).mockResolvedValue({
                success: false,
            });

            const result = await (gateway as any).performSessionTransition(ROOM_ID);

            expect(result.success).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.TransitionFailed,
            });
            expect(loggerMock.error).toHaveBeenCalled();
        });

        it('should handle missing initResponse', async () => {
            (sessionTransitionMock.transitionToLiveSession as jest.Mock).mockResolvedValue({
                success: true,
                initResponse: null,
            });

            const result = await (gateway as any).performSessionTransition(ROOM_ID);

            expect(result.success).toBe(false);
            expect(result.response).toEqual({
                success: false,
                reason: StartGameFailureReason.InitializationFailed,
            });
            expect(loggerMock.error).toHaveBeenCalled();
        });
    });

    describe('broadcastInitResponse', () => {
        it('should emit init response and log details', () => {
            const mockInitResponse = {
                success: true,
                sessionId: ROOM_ID,
                liveSession: {
                    channelId: ROOM_ID,
                    worldMap: {
                        terrain: [['test']],
                    },
                },
            };

            (gateway as any).broadcastInitResponse(ROOM_ID, mockInitResponse);

            expect(serverMock.to).toHaveBeenCalledWith(ROOM_ID);
            expect(serverMock.emit).toHaveBeenCalledWith(GameSocketEvent.InitializeResponse, mockInitResponse);
            expect(loggerMock.log).toHaveBeenCalledTimes(LOG_COUNT_WITH_LIVE_SESSION);
        });

        it('should handle init response without liveSession', () => {
            const mockInitResponse = {
                success: true,
                sessionId: ROOM_ID,
            };

            (gateway as any).broadcastInitResponse(ROOM_ID, mockInitResponse);

            expect(serverMock.to).toHaveBeenCalledWith(ROOM_ID);
            expect(serverMock.emit).toHaveBeenCalledWith(GameSocketEvent.InitializeResponse, mockInitResponse);
            expect(loggerMock.log).toHaveBeenCalledTimes(LOG_COUNT_WITHOUT_LIVE_SESSION); // One fewer log because no liveSession
        });
    });

    describe('handleError', () => {
        it('should log error with message when error is an Error object', () => {
            const errorObj = new Error('Test error');
            errorObj.stack = 'Test stack';

            (gateway as any).handleError('Test message', errorObj);

            expect(loggerMock.error).toHaveBeenCalledWith('Test message: Test error');
            expect(loggerMock.error).toHaveBeenCalledWith('Test stack');
        });

        it('should log error with message when error is not an Error object', () => {
            (gateway as any).handleError('Test message', 'string error');

            expect(loggerMock.error).toHaveBeenCalledWith('Test message: Unknown error');
            expect(loggerMock.error).toHaveBeenCalledWith('No stack trace available');
        });

        it('should handle error objects with a message property but no stack', () => {
            const errorObj = { message: 'Custom error' };

            (gateway as any).handleError('Test message', errorObj);

            // The implementation checks for "instanceof Error", not just if it has a message property
            expect(loggerMock.error).toHaveBeenCalledWith('Test message: Unknown error');
            expect(loggerMock.error).toHaveBeenCalledWith('No stack trace available');
        });
    });

    describe('integration tests', () => {
        describe('full successful flow', () => {
            it('should complete the full game start flow successfully', async () => {
                // Set up all the required mocks for a successful flow
                const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID), createCompleteLobbyParticipant('player-2')]);
                const mockInitResponse = {
                    success: true,
                    sessionId: ROOM_ID,
                    liveSession: { channelId: ROOM_ID },
                };

                (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);
                (gameServiceMock.getGameMaxPlayer as jest.Mock).mockResolvedValue(MAX_PLAYERS_LIMIT);
                (sessionTransitionMock.transitionToLiveSession as jest.Mock).mockResolvedValue({
                    success: true,
                    initResponse: mockInitResponse,
                });

                const result = await gateway.handleStartGame(socketMock as Socket, { roomId: ROOM_ID });

                expect(result).toEqual({ success: true });

                // Verify the sequence of events
                expect(sessionRegistryMock.getSession).toHaveBeenCalledWith(ROOM_ID);
                expect(gameServiceMock.getGameMaxPlayer).toHaveBeenCalledWith(GAME_TEMPLATE_ID);
                expect(serverMock.to).toHaveBeenCalledWith(ROOM_ID);
                expect(serverMock.emit).toHaveBeenCalledWith(WaitingRoomEvent.GameStartedNotification, { roomId: ROOM_ID });
                expect(sessionTransitionMock.transitionToLiveSession).toHaveBeenCalledWith(serverMock, ROOM_ID);
                expect(serverMock.emit).toHaveBeenCalledWith(GameSocketEvent.InitializeResponse, mockInitResponse);
            });
        });

        describe('validateSessionConstraints', () => {
            it('should return null when all validations pass', async () => {
                const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID), createCompleteLobbyParticipant('player-2')]);

                (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);
                (gameServiceMock.getGameMaxPlayer as jest.Mock).mockResolvedValue(MAX_PLAYERS_LIMIT);

                const result = await (gateway as any).validateSessionConstraints({
                    roomId: ROOM_ID,
                    clientId: CLIENT_ID,
                });

                expect(result).toBeNull();
            });

            it('should return validation response when lobby validation fails', async () => {
                (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(null);

                const result = await (gateway as any).validateSessionConstraints({
                    roomId: ROOM_ID,
                    clientId: CLIENT_ID,
                });

                expect(result).toEqual({
                    success: false,
                    reason: StartGameFailureReason.RoomNotFound,
                });
            });

            it('should return validation response when player count validation fails', async () => {
                const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID)]);

                (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);
                (gameServiceMock.getGameMaxPlayer as jest.Mock).mockResolvedValue(MAX_PLAYERS_LIMIT);

                const result = await (gateway as any).validateSessionConstraints({
                    roomId: ROOM_ID,
                    clientId: CLIENT_ID,
                });

                expect(result).toEqual({
                    success: false,
                    reason: StartGameFailureReason.NotEnoughPlayers,
                });
            });
        });

        describe('processGameStart', () => {
            it('should return validation response when validation fails', async () => {
                const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID)]);

                (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);
                (gameServiceMock.getGameMaxPlayer as jest.Mock).mockResolvedValue(MAX_PLAYERS_LIMIT);

                const result = await (gateway as any).processGameStart({
                    roomId: ROOM_ID,
                    clientId: CLIENT_ID,
                });

                expect(result).toEqual({
                    success: false,
                    reason: StartGameFailureReason.NotEnoughPlayers,
                });
            });

            it('should transition to game when validation passes', async () => {
                const mockLobby = createMockLobby(CLIENT_ID, [createCompleteLobbyParticipant(CLIENT_ID), createCompleteLobbyParticipant('player-2')]);
                const mockInitResponse = {
                    success: true,
                    sessionId: ROOM_ID,
                    liveSession: { channelId: ROOM_ID },
                };

                (sessionRegistryMock.getSession as jest.Mock).mockReturnValue(mockLobby);
                (gameServiceMock.getGameMaxPlayer as jest.Mock).mockResolvedValue(MAX_PLAYERS_LIMIT);
                (sessionTransitionMock.transitionToLiveSession as jest.Mock).mockResolvedValue({
                    success: true,
                    initResponse: mockInitResponse,
                });

                const result = await (gateway as any).processGameStart({
                    roomId: ROOM_ID,
                    clientId: CLIENT_ID,
                });

                expect(result).toEqual({ success: true });
            });
        });

        describe('createSessionParams', () => {
            it('should create session params and log request details', () => {
                const result = (gateway as any).createSessionParams(CLIENT_ID, ROOM_ID);

                expect(result).toEqual({ roomId: ROOM_ID, clientId: CLIENT_ID });
                expect(loggerMock.log).toHaveBeenCalledWith(`Request from client ${CLIENT_ID} for room ${ROOM_ID}`);
            });
        });

        describe('initiateGameTransition', () => {
            it('should handle transition failure', async () => {
                (sessionTransitionMock.transitionToLiveSession as jest.Mock).mockResolvedValue({
                    success: false,
                });

                const result = await (gateway as any).initiateGameTransition(ROOM_ID);

                expect(result).toEqual({
                    success: false,
                    reason: StartGameFailureReason.TransitionFailed,
                });
            });

            it('should return success when transition succeeds', async () => {
                const mockInitResponse = {
                    success: true,
                    sessionId: ROOM_ID,
                    liveSession: { channelId: ROOM_ID },
                };

                (sessionTransitionMock.transitionToLiveSession as jest.Mock).mockResolvedValue({
                    success: true,
                    initResponse: mockInitResponse,
                });

                const result = await (gateway as any).initiateGameTransition(ROOM_ID);

                expect(result).toEqual({ success: true });
                expect(loggerMock.log).toHaveBeenCalledWith(`Successfully started game for session ${ROOM_ID}`);
            });
        });
    });
});
