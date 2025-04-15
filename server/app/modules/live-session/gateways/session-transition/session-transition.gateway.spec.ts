/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { GameService } from '@app/modules/game/services/game.service';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition/session-transition.service';

import { GameInitializationResponseDto, GameSocketEvent } from '@common/dtos/game-event.dto';
import { StartGameFailureReason, StartLiveSessionRequestDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';

import { SessionTransitionGateway } from './session-transition.gateway';

describe('SessionTransitionGateway', () => {
    let gateway: SessionTransitionGateway;
    let sessionRegistry: SessionRegistryService;
    let sessionTransition: SessionTransitionService;
    let gameService: GameService;
    let mockServer: Server;

    // Mock data
    const mockRoomId = 'room123';
    const mockClientId = 'host123';
    const mockPlayerId1 = 'player123';

    const mockAttributes: Record<Attribute, number> = {
        [Attribute.Health]: 10,
        [Attribute.Speed]: 8,
        [Attribute.Attack]: 7,
        [Attribute.Defense]: 6,
    };

    const mockCompletePlayers: CompleteLobbyParticipant[] = [
        {
            id: mockClientId,
            name: 'Host',
            avatar: Avatar.BlueWarrior,
            attributeModifier: Attribute.Health,
            attributes: mockAttributes,
        },
        {
            id: mockPlayerId1,
            name: 'Player 1',
            avatar: Avatar.RedWarrior,
            attributeModifier: Attribute.Attack,
            attributes: mockAttributes,
        },
    ];

    const mockIncompletePlayers = [{ id: mockClientId }, { id: mockPlayerId1 }];

    const mockLobby: GameLobby = {
        channelId: mockRoomId,
        gameTemplateId: 'template123',
        hostId: mockClientId,
        players: mockCompletePlayers,
        isLocked: false,
        maxPlayers: 4,
    };

    const mockIncompleteLobby: GameLobby = {
        ...mockLobby,
        players: mockIncompletePlayers,
    };

    const mockSocket = {
        id: mockClientId,
    } as Socket;

    const mockStartGameRequest: StartLiveSessionRequestDto = {
        roomId: mockRoomId,
    };

    const mockInitResponse: GameInitializationResponseDto = {
        success: true,
        sessionId: mockRoomId,
        liveSession: {
            channelId: mockRoomId,
            hostId: mockClientId,
            config: {
                size: GameSize.Medium,
                numberOfPlayers: 2,
            },
            state: {
                activePlayerId: mockClientId,
                currentTurnPlayerId: mockClientId,
                turnTimeRemaining: 60,
                activeParticipantCount: 2,
            },
            participants: [],
            worldMap: {
                size: GameSize.Medium,
                terrain: [],
                objects: [],
            },
        },
    };

    beforeEach(async () => {
        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as any as Server;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SessionTransitionGateway,
                {
                    provide: SessionRegistryService,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: SessionTransitionService,
                    useValue: {
                        transitionToLiveSession: jest.fn(),
                    },
                },
                {
                    provide: GameService,
                    useValue: {
                        getGameMaxPlayer: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<SessionTransitionGateway>(SessionTransitionGateway);
        sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
        sessionTransition = module.get<SessionTransitionService>(SessionTransitionService);
        gameService = module.get<GameService>(GameService);

        // Set the WebSocketServer
        (gateway as any).server = mockServer;
    });

    describe('handleStartGame', () => {
        it('should return failure when lobby does not exist', async () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            const result = await gateway.handleStartGame(mockSocket, mockStartGameRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(result).toEqual({
                success: false,
                reason: StartGameFailureReason.RoomNotFound,
            });
        });

        it('should return failure when client is not the host', async () => {
            // Arrange
            const nonHostSocket = { ...mockSocket, id: 'nonhost123' } as Socket;
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);

            // Act
            const result = await gateway.handleStartGame(nonHostSocket, mockStartGameRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(result).toEqual({
                success: false,
                reason: StartGameFailureReason.NotAdmin,
            });
        });

        it('should return failure when not enough completed players', async () => {
            // Arrange
            const onePlayerLobby = {
                ...mockLobby,
                players: [mockCompletePlayers[0]],
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(onePlayerLobby);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.spyOn(gameService, 'getGameMaxPlayer').mockResolvedValue(4);

            // Act
            const result = await gateway.handleStartGame(mockSocket, mockStartGameRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(onePlayerLobby.gameTemplateId);
            expect(result).toEqual({
                success: false,
                reason: StartGameFailureReason.NotEnoughPlayers,
            });
        });

        it('should return failure when players have incomplete data', async () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockIncompleteLobby);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.spyOn(gameService, 'getGameMaxPlayer').mockResolvedValue(4);

            // Act
            const result = await gateway.handleStartGame(mockSocket, mockStartGameRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockIncompleteLobby.gameTemplateId);
            expect(result).toEqual({
                success: false,
                reason: StartGameFailureReason.NotEnoughPlayers,
            });
        });

        it('should return failure when too many players', async () => {
            // Arrange
            const maxPlayers = 1;
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(gameService, 'getGameMaxPlayer').mockResolvedValue(maxPlayers);

            // Act
            const result = await gateway.handleStartGame(mockSocket, mockStartGameRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockLobby.gameTemplateId);
            expect(result).toEqual({
                success: false,
                reason: StartGameFailureReason.TooManyPlayers,
            });
        });

        it('should return failure when transition fails', async () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.spyOn(gameService, 'getGameMaxPlayer').mockResolvedValue(4);
            jest.spyOn(sessionTransition, 'transitionToLiveSession').mockResolvedValue({
                success: false,
            });

            // Act
            const result = await gateway.handleStartGame(mockSocket, mockStartGameRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockLobby.gameTemplateId);
            expect(sessionTransition.transitionToLiveSession).toHaveBeenCalledWith(mockServer, mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.GameStartedNotification, { roomId: mockRoomId });
            expect(result).toEqual({
                success: false,
                reason: StartGameFailureReason.TransitionFailed,
            });
        });

        it('should return failure when initialization fails', async () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.spyOn(gameService, 'getGameMaxPlayer').mockResolvedValue(4);
            jest.spyOn(sessionTransition, 'transitionToLiveSession').mockResolvedValue({
                success: true,
                initResponse: null,
            });

            // Act
            const result = await gateway.handleStartGame(mockSocket, mockStartGameRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockLobby.gameTemplateId);
            expect(sessionTransition.transitionToLiveSession).toHaveBeenCalledWith(mockServer, mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.GameStartedNotification, { roomId: mockRoomId });
            expect(result).toEqual({
                success: false,
                reason: StartGameFailureReason.InitializationFailed,
            });
        });

        it('should successfully start the game', async () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.spyOn(gameService, 'getGameMaxPlayer').mockResolvedValue(4);
            jest.spyOn(sessionTransition, 'transitionToLiveSession').mockResolvedValue({
                success: true,
                initResponse: mockInitResponse,
            });

            // Act
            const result = await gateway.handleStartGame(mockSocket, mockStartGameRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockLobby.gameTemplateId);
            expect(sessionTransition.transitionToLiveSession).toHaveBeenCalledWith(mockServer, mockRoomId);

            // Verify broadcasts
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.GameStartedNotification, { roomId: mockRoomId });
            expect(mockServer.emit).toHaveBeenCalledWith(GameSocketEvent.InitializeResponse, mockInitResponse);

            expect(result).toEqual({
                success: true,
            });
        });
    });

    describe('private methods through public API', () => {
        it('should successfully call private methods with correct parameters', async () => {
            // This test verifies that all private methods are called correctly by the public method

            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.spyOn(gameService, 'getGameMaxPlayer').mockResolvedValue(4);
            jest.spyOn(sessionTransition, 'transitionToLiveSession').mockResolvedValue({
                success: true,
                initResponse: mockInitResponse,
            });

            // Act
            await gateway.handleStartGame(mockSocket, mockStartGameRequest);

            // Assert - all dependencies should be called with correct parameters
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockLobby.gameTemplateId);
            expect(sessionTransition.transitionToLiveSession).toHaveBeenCalledWith(mockServer, mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);

            // Game started notification should be emitted before transition
            expect(mockServer.emit).toHaveBeenNthCalledWith(1, WaitingRoomEvent.GameStartedNotification, { roomId: mockRoomId });

            // Init response should be emitted after successful transition
            expect(mockServer.emit).toHaveBeenNthCalledWith(2, GameSocketEvent.InitializeResponse, mockInitResponse);
        });
    });
});
