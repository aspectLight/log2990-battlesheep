/* eslint-disable max-lines */
import { RoomFailureReason, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { GameLobby } from '../models/lobby';
import { BasicLobbyParticipant, CompleteLobbyParticipant, LobbyParticipant } from '../models/participants';
import { GatewayServicesConfig } from '../services/gateway-services.config';
import { SessionDependencies } from '../services/session-dependencies.service';
import { WaitingRoomService } from '../services/waiting-room.service';
import { RoomCreationGateway } from './room-creation.gateway';

describe('RoomCreationGateway', () => {
    let gateway: RoomCreationGateway;
    let mockSessionDependencies: jest.Mocked<SessionDependencies>;
    let mockWaitingRoomService: jest.Mocked<WaitingRoomService>;
    let mockGatewayServices: jest.Mocked<GatewayServicesConfig>;
    let mockServer: jest.Mocked<Server>;
    let mockLogger: jest.SpyInstance[];
    let mockSocket: jest.Mocked<Socket>;

    const clientId = 'test-client-id';
    const channelId = 'test-channel-id';
    const accessCode = 'test-access-code';
    const gameTemplateId = 'test-game-template-id';
    const hostName = 'test-host-name';
    const hostAvatar = Avatar.BluePawn;

    // Sample lobby participant
    const mockCompleteParticipant: CompleteLobbyParticipant = {
        id: clientId,
        name: hostName,
        avatar: hostAvatar,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 8,
            [Attribute.Health]: 20,
            [Attribute.Speed]: 5,
        },
    };

    // Sample basic participant
    const mockBasicParticipant: BasicLobbyParticipant = {
        id: 'basic-participant-id',
    };

    // Sample game lobby
    const mockLobby: GameLobby = {
        channelId,
        gameTemplateId,
        hostId: clientId,
        players: [mockCompleteParticipant],
        maxPlayers: 4,
        isLocked: false,
    };

    beforeEach(async () => {
        // Create mock dependencies
        mockSessionDependencies = {
            sessionRegistry: {
                getSession: jest.fn(),
                registerSession: jest.fn(),
                deleteSession: jest.fn(),
                getAllSessions: jest.fn(),
            },
        } as unknown as jest.Mocked<SessionDependencies>;

        mockWaitingRoomService = {
            createLobby: jest.fn(),
        } as unknown as jest.Mocked<WaitingRoomService>;

        mockGatewayServices = {
            clientRoomMapping: {
                registerClientRoomMapping: jest.fn(),
            },
            playerDtoMapper: {
                mapPlayersToDto: jest.fn(),
                mapPlayerDtosToParticipants: jest.fn(),
            },
        } as unknown as jest.Mocked<GatewayServicesConfig>;

        // Mock socket and server
        mockSocket = {
            id: clientId,
            join: jest.fn(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Socket>;

        mockServer = {
            sockets: {
                sockets: new Map([[clientId, mockSocket]]),
            },
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        // Mock logger
        mockLogger = [
            jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined),
            jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined),
            jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined),
        ];

        // Create testing module
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomCreationGateway,
                { provide: SessionDependencies, useValue: mockSessionDependencies },
                { provide: WaitingRoomService, useValue: mockWaitingRoomService },
                { provide: GatewayServicesConfig, useValue: mockGatewayServices },
            ],
        }).compile();

        gateway = module.get<RoomCreationGateway>(RoomCreationGateway);

        // Set the server property manually since it's decorated with @WebSocketServer()
        (gateway as any).server = mockServer;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('afterInit', () => {
        it('should initialize the gateway successfully', () => {
            // Act
            gateway.afterInit();

            // Assert
            expect(mockLogger[0]).toHaveBeenCalledWith('Room Creation Gateway initialized');
        });
    });

    describe('handleCreateSession', () => {
        const createRoomRequestDto = {
            gameTemplateId,
            hostName,
            hostAvatar,
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 8,
                [Attribute.Health]: 20,
                [Attribute.Speed]: 5,
            },
        };

        it('should successfully create a room', async () => {
            // Arrange
            (mockWaitingRoomService.createLobby as jest.Mock).mockResolvedValue(mockLobby);

            // Act
            const result = await gateway.handleCreateSession(mockSocket, createRoomRequestDto);

            // Assert
            expect(mockWaitingRoomService.createLobby).toHaveBeenCalled();
            expect(mockSocket.join).toHaveBeenCalledWith(channelId);
            expect(mockGatewayServices.clientRoomMapping.registerClientRoomMapping).toHaveBeenCalledWith(clientId, channelId);
            expect(mockServer.to).toHaveBeenCalledWith(channelId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, expect.any(Object));
            expect(result).toEqual({ roomId: channelId });
        });

        it('should throw an error when createLobby fails', async () => {
            // Arrange
            (mockWaitingRoomService.createLobby as jest.Mock).mockResolvedValue(null);

            // Act & Assert
            await expect(gateway.handleCreateSession(mockSocket, createRoomRequestDto)).rejects.toThrow(
                'Failed to create lobby: Failed to create lobby',
            );
        });

        it('should throw an error when an exception occurs', async () => {
            // Arrange
            const errorMessage = 'Test error';
            (mockWaitingRoomService.createLobby as jest.Mock).mockImplementation(() => {
                throw new Error(errorMessage);
            });

            // Act & Assert
            await expect(gateway.handleCreateSession(mockSocket, createRoomRequestDto)).rejects.toThrow(`Failed to create lobby: ${errorMessage}`);
        });

        it('should handle case when socket is not found', async () => {
            // Arrange
            (mockWaitingRoomService.createLobby as jest.Mock).mockResolvedValue(mockLobby);

            // Modify server to not have the socket
            (mockServer.sockets.sockets as Map<string, Socket>).clear();

            // Act
            const result = await gateway.handleCreateSession(mockSocket, createRoomRequestDto);

            // Assert
            expect(mockWaitingRoomService.createLobby).toHaveBeenCalled();
            expect(mockSocket.join).not.toHaveBeenCalled();
            expect(mockLogger[1]).not.toHaveBeenCalled();
            expect(mockLogger[2]).toHaveBeenCalled();
            expect(result).toEqual({ roomId: channelId });
        });
    });

    describe('handleVerifyAccessCode', () => {
        const verifyAccessCodeDto = { accessCode };

        it('should verify a valid access code for a room with capacity', () => {
            // Arrange
            (mockSessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockLobby);

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(mockSessionDependencies.sessionRegistry.getSession).toHaveBeenCalledWith(accessCode);
            expect(result).toEqual({
                isValid: true,
                roomId: accessCode,
                playerCount: 1,
                pendingPlayerCount: 0,
                maxPlayers: 4,
                hasCapacity: true,
                isLocked: false,
            });
        });

        it('should handle invalid access code', () => {
            // Arrange
            (mockSessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(null);

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(result).toEqual({
                isValid: false,
                reason: RoomFailureReason.RoomNotFound,
            });
        });

        it('should verify a valid access code for a full room', () => {
            // Arrange
            const fullLobby: GameLobby = {
                ...mockLobby,
                players: Array(4).fill(mockCompleteParticipant),
            };
            (mockSessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(fullLobby);

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(result).toEqual({
                isValid: true,
                roomId: accessCode,
                playerCount: 4,
                pendingPlayerCount: 0,
                maxPlayers: 4,
                hasCapacity: false,
                isLocked: false,
                reason: RoomFailureReason.RoomFull,
            });
        });

        it('should verify a valid access code for a locked room', () => {
            // Arrange
            const lockedLobby: GameLobby = {
                ...mockLobby,
                isLocked: true,
            };
            (mockSessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(lockedLobby);

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(result).toEqual({
                isValid: true,
                roomId: accessCode,
                playerCount: 1,
                pendingPlayerCount: 0,
                maxPlayers: 4,
                hasCapacity: false,
                isLocked: true,
                reason: RoomFailureReason.RoomLocked,
            });
        });

        it('should handle errors during verification', () => {
            // Arrange
            (mockSessionDependencies.sessionRegistry.getSession as jest.Mock).mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(mockLogger[1]).toHaveBeenCalled();
            expect(result).toEqual({
                isValid: false,
                reason: RoomFailureReason.ServerError,
            });
        });

        it('should handle a room with mixed participant types', () => {
            // Arrange
            const mixedLobby: GameLobby = {
                ...mockLobby,
                players: [mockCompleteParticipant, mockBasicParticipant],
            };
            (mockSessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mixedLobby);

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(result).toEqual({
                isValid: true,
                roomId: accessCode,
                playerCount: 1,
                pendingPlayerCount: 1,
                maxPlayers: 4,
                hasCapacity: true,
                isLocked: false,
            });
        });
    });

    // Tests for private methods using type assertion
    describe('Private methods', () => {
        describe('createRoom', () => {
            it('should create a room successfully', async () => {
                // Arrange
                (mockWaitingRoomService.createLobby as jest.Mock).mockResolvedValue(mockLobby);
                const data = {
                    gameTemplateId,
                    hostName,
                    hostAvatar,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 8,
                        [Attribute.Health]: 20,
                        [Attribute.Speed]: 5,
                    },
                };

                // Act
                const result = await (gateway as any).createRoom(clientId, data);

                // Assert
                expect(result.success).toBe(true);
                expect(result.response).toEqual({ roomId: channelId });
            });

            it('should return failure when lobby creation fails', async () => {
                // Arrange
                (mockWaitingRoomService.createLobby as jest.Mock).mockResolvedValue(null);
                const data = {
                    gameTemplateId,
                    hostName,
                    hostAvatar,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 8,
                        [Attribute.Health]: 20,
                        [Attribute.Speed]: 5,
                    },
                };

                // Act
                const result = await (gateway as any).createRoom(clientId, data);

                // Assert
                expect(result.success).toBe(false);
                expect(result.errorMessage).toBe('Failed to create lobby');
            });
        });

        describe('verifyAccessCode', () => {
            it('should verify a valid access code', () => {
                // Arrange
                (mockSessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockLobby);

                // Act
                const result = (gateway as any).verifyAccessCode(accessCode);

                // Assert
                expect(result.isValid).toBe(true);
                expect(result.response.isValid).toBe(true);
                expect(result.response.roomId).toBe(accessCode);
            });

            it('should handle an invalid access code', () => {
                // Arrange
                (mockSessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(null);

                // Act
                const result = (gateway as any).verifyAccessCode(accessCode);

                // Assert
                expect(result.isValid).toBe(false);
                expect(result.response.isValid).toBe(false);
                expect(result.response.reason).toBe(RoomFailureReason.RoomNotFound);
            });
        });

        describe('findClientSocket', () => {
            it('should find a client socket', () => {
                // Act
                const socket = (gateway as any).findClientSocket(clientId);

                // Assert
                expect(socket).toBe(mockSocket);
            });

            it('should return undefined when socket not found', () => {
                // Arrange
                (mockServer.sockets.sockets as Map<string, Socket>).clear();

                // Act
                const socket = (gateway as any).findClientSocket(clientId);

                // Assert
                expect(socket).toBeUndefined();
            });
        });

        describe('joinClientToRoom', () => {
            it('should join a client to a room', () => {
                // Act
                const result = (gateway as any).joinClientToRoom(clientId, channelId);

                // Assert
                expect(result).toBe(true);
                expect(mockSocket.join).toHaveBeenCalledWith(channelId);
                expect(mockGatewayServices.clientRoomMapping.registerClientRoomMapping).toHaveBeenCalledWith(clientId, channelId);
            });

            it('should return false when client socket not found', () => {
                // Arrange
                (mockServer.sockets.sockets as Map<string, Socket>).clear();

                // Act
                const result = (gateway as any).joinClientToRoom(clientId, channelId);

                // Assert
                expect(result).toBe(false);
                expect(mockSocket.join).not.toHaveBeenCalled();
            });
        });

        describe('broadcastPlayersChanged', () => {
            it('should broadcast players changed event', () => {
                // Arrange
                const players: LobbyParticipant[] = [mockCompleteParticipant];
                const mockPlayerDto = [
                    {
                        id: clientId,
                        name: hostName,
                        avatar: hostAvatar,
                        attributeModifier: Attribute.Attack,
                        attributes: {
                            [Attribute.Attack]: 10,
                            [Attribute.Defense]: 8,
                            [Attribute.Health]: 20,
                            [Attribute.Speed]: 5,
                        },
                    },
                ];

                const mockParticipantDto = [
                    {
                        playerId: clientId,
                        name: hostName,
                        avatar: hostAvatar,
                        attributeModifier: Attribute.Attack,
                        attributes: {
                            [Attribute.Attack]: 10,
                            [Attribute.Defense]: 8,
                            [Attribute.Health]: 20,
                            [Attribute.Speed]: 5,
                        },
                    },
                ];

                (mockGatewayServices.playerDtoMapper.mapPlayersToDto as jest.Mock).mockReturnValue(mockPlayerDto);
                (mockGatewayServices.playerDtoMapper.mapPlayerDtosToParticipants as jest.Mock).mockReturnValue(mockParticipantDto);

                // Act
                (gateway as any).broadcastPlayersChanged(channelId, players);

                // Assert
                expect(mockServer.to).toHaveBeenCalledWith(channelId);
                expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, {
                    roomId: channelId,
                    participants: expect.any(Array),
                });
            });
        });

        describe('getRoomCapacityInfo', () => {
            it('should get room capacity info', () => {
                // Act
                const result = (gateway as any).getRoomCapacityInfo(mockLobby);

                // Assert
                expect(result).toEqual({
                    completedPlayerCount: 1,
                    pendingPlayerCount: 0,
                    maxPlayers: 4,
                    hasCapacity: true,
                });
            });

            it('should correctly calculate room capacity for a full room', () => {
                // Arrange
                const fullLobby: GameLobby = {
                    ...mockLobby,
                    players: Array(4).fill(mockCompleteParticipant),
                };

                // Act
                const result = (gateway as any).getRoomCapacityInfo(fullLobby);

                // Assert
                expect(result).toEqual({
                    completedPlayerCount: 4,
                    pendingPlayerCount: 0,
                    maxPlayers: 4,
                    hasCapacity: false,
                });
            });

            it('should correctly calculate room capacity for a mixed room', () => {
                // Arrange
                const mixedLobby: GameLobby = {
                    ...mockLobby,
                    players: [mockCompleteParticipant, mockBasicParticipant, mockBasicParticipant],
                };

                // Act
                const result = (gateway as any).getRoomCapacityInfo(mixedLobby);

                // Assert
                expect(result).toEqual({
                    completedPlayerCount: 1,
                    pendingPlayerCount: 2,
                    maxPlayers: 4,
                    hasCapacity: true,
                });
            });
        });

        describe('createLobbyWithParticipant', () => {
            it('should create a lobby with participant', async () => {
                // Arrange
                (mockWaitingRoomService.createLobby as jest.Mock).mockResolvedValue(mockLobby);
                const data = {
                    gameTemplateId,
                    hostName,
                    hostAvatar,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 8,
                        [Attribute.Health]: 20,
                        [Attribute.Speed]: 5,
                    },
                };

                // Act
                const result = await (gateway as any).createLobbyWithParticipant(clientId, data);

                // Assert
                expect(result).toBe(mockLobby);
                expect(mockWaitingRoomService.createLobby).toHaveBeenCalled();
            });
        });

        describe('handleError', () => {
            it('should log an error with stack trace', () => {
                // Arrange
                const error = new Error('Test error');
                error.stack = 'Test stack trace';

                // Act
                (gateway as any).handleError('Test message', error);

                // Assert
                expect(mockLogger[1]).toHaveBeenCalledWith('Test message: Test error');
                expect(mockLogger[1]).toHaveBeenCalledWith('Test stack trace');
            });

            it('should log an error without stack trace', () => {
                // Arrange
                const error = new Error('Test error');
                error.stack = undefined;

                // Act
                (gateway as any).handleError('Test message', error);

                // Assert
                expect(mockLogger[1]).toHaveBeenCalledWith('Test message: Test error');
                expect(mockLogger[1]).toHaveBeenCalledWith('No stack trace available');
            });

            it('should log an unknown error', () => {
                // Act
                (gateway as any).handleError('Test message', 'Not an error');

                // Assert
                expect(mockLogger[1]).toHaveBeenCalledWith('Test message: Unknown error');
                expect(mockLogger[1]).toHaveBeenCalledWith('No stack trace available');
            });
        });
    });
});
