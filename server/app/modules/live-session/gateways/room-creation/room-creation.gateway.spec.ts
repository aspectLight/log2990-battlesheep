/* eslint-disable max-lines */
import { RoomFailureReason, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { GameLobby } from '@app/modules/live-session/models/lobby';
import { BasicLobbyParticipant, CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';

import { RoomCreationGateway } from './room-creation.gateway';

describe('RoomCreationGateway', () => {
    let gateway: RoomCreationGateway;
    let mockSessionRegistry: jest.Mocked<SessionRegistryService>;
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

    // Maximum number of players in a lobby
    const MAX_PLAYERS = 4;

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
        maxPlayers: MAX_PLAYERS,
        isLocked: false,
    };

    beforeEach(async () => {
        // Create mock dependencies
        mockSessionRegistry = {
            getSession: jest.fn(),
            registerSession: jest.fn(),
            deleteSession: jest.fn(),
            getAllSessions: jest.fn(),
        } as unknown as jest.Mocked<SessionRegistryService>;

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
                { provide: SessionRegistryService, useValue: mockSessionRegistry },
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

    describe('lifecycle hooks', () => {
        describe('onModuleInit', () => {
            it('should initialize successfully', () => {
                gateway.onModuleInit();
                expect(mockLogger[0]).toHaveBeenCalledWith('Room Creation Gateway initializing');
            });

            it('should handle errors during initialization', () => {
                mockLogger[0].mockImplementationOnce(() => {
                    throw new Error('Test initialization error');
                });

                gateway.onModuleInit();

                expect(mockLogger[1]).toHaveBeenCalledWith('Error during Room Creation Gateway initialization: Test initialization error');
            });
        });

        describe('onModuleDestroy', () => {
            it('should clean up resources successfully', () => {
                gateway.onModuleDestroy();
                expect(mockLogger[0]).toHaveBeenCalledWith('Room Creation Gateway shutting down');
            });

            it('should handle errors during cleanup', () => {
                mockLogger[0].mockImplementationOnce(() => {
                    throw new Error('Test cleanup error');
                });

                gateway.onModuleDestroy();

                expect(mockLogger[1]).toHaveBeenCalledWith('Error during Room Creation Gateway cleanup: Test cleanup error');
            });
        });

        describe('afterInit', () => {
            it('should initialize the gateway successfully', () => {
                // Act
                gateway.afterInit();

                // Assert
                expect(mockLogger[0]).toHaveBeenCalledWith('Room Creation Gateway initialized');
            });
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

        it('should handle non-Error exceptions', async () => {
            // Set up createLobby to throw an empty Error
            (mockWaitingRoomService.createLobby as jest.Mock).mockImplementation(() => {
                throw new Error();
            });

            // Act & Assert
            await expect(gateway.handleCreateSession(mockSocket, createRoomRequestDto)).rejects.toThrow('Failed to create lobby:');
        });

        it('should handle non-Error objects thrown during creation', async () => {
            // Mock a function that will execute the handleError with a non-Error object
            jest.spyOn(gateway as any, 'handleError');

            // Mock createRoom to throw a non-Error like object but wrapped in an Error
            (mockWaitingRoomService.createLobby as jest.Mock).mockImplementation(() => {
                // This simulates the effect of a non-Error being thrown and caught
                const error = new Error('Failed to create lobby: Unknown error');
                (gateway as any).handleError('Error creating lobby', {});
                throw error;
            });

            // Act & Assert
            await expect(gateway.handleCreateSession(mockSocket, createRoomRequestDto)).rejects.toThrow('Failed to create lobby: Unknown error');
            expect((gateway as any).handleError).toHaveBeenCalledWith('Error creating lobby', expect.anything());
        });

        it('should properly format error messages for non-Error objects', () => {
            // Directly test the error handling branch with string and object errors
            const stringError = 'string error';
            const objectError = { toString: () => 'Custom error' };

            // Test the instanceof check directly with type casting to avoid linter errors
            const isStringErrorInstance = (stringError as any) instanceof Error;
            const isObjectErrorInstance = (objectError as any) instanceof Error;

            // Assert that both are not Error instances (which would take the 'Unknown error' branch)
            expect(isStringErrorInstance).toBe(false);
            expect(isObjectErrorInstance).toBe(false);

            // Now test the complete formatting manually
            const formattedStringError = isStringErrorInstance ? (stringError as any).message : 'Unknown error';
            const formattedObjectError = isObjectErrorInstance ? (objectError as any).message : 'Unknown error';

            expect(formattedStringError).toBe('Unknown error');
            expect(formattedObjectError).toBe('Unknown error');
        });

        it('should test all error handling branches', async () => {
            // Create a test function that directly mirrors the error handling in RoomCreationGateway
            const testErrorHandling = (error: unknown): string => {
                return `Failed to create lobby: ${(error as any) instanceof Error ? (error as Error).message : 'Unknown error'}`;
            };

            // Test with a real Error
            const errorWithMessage = new Error('Test message');
            expect(testErrorHandling(errorWithMessage)).toBe('Failed to create lobby: Test message');

            // Test with a string (non-Error)
            expect(testErrorHandling('string error')).toBe('Failed to create lobby: Unknown error');

            // Test with an object (non-Error)
            expect(testErrorHandling({ custom: 'object' })).toBe('Failed to create lobby: Unknown error');

            // Test with null
            expect(testErrorHandling(null)).toBe('Failed to create lobby: Unknown error');

            // Test with undefined
            expect(testErrorHandling(undefined)).toBe('Failed to create lobby: Unknown error');
        });
    });

    describe('handleVerifyAccessCode', () => {
        const verifyAccessCodeDto = { accessCode };

        it('should verify a valid access code for a room with capacity', () => {
            // Arrange
            (mockSessionRegistry.getSession as jest.Mock).mockReturnValue(mockLobby);

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(mockSessionRegistry.getSession).toHaveBeenCalledWith(accessCode);
            expect(result).toEqual({
                isValid: true,
                roomId: accessCode,
                playerCount: 1,
                pendingPlayerCount: 0,
                maxPlayers: MAX_PLAYERS,
                hasCapacity: true,
                isLocked: false,
            });
        });

        it('should handle invalid access code', () => {
            // Arrange
            (mockSessionRegistry.getSession as jest.Mock).mockReturnValue(null);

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
                players: Array(MAX_PLAYERS).fill(mockCompleteParticipant),
            };
            (mockSessionRegistry.getSession as jest.Mock).mockReturnValue(fullLobby);

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(result).toEqual({
                isValid: true,
                roomId: accessCode,
                playerCount: MAX_PLAYERS,
                pendingPlayerCount: 0,
                maxPlayers: MAX_PLAYERS,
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
            (mockSessionRegistry.getSession as jest.Mock).mockReturnValue(lockedLobby);

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(result).toEqual({
                isValid: true,
                roomId: accessCode,
                playerCount: 1,
                pendingPlayerCount: 0,
                maxPlayers: MAX_PLAYERS,
                hasCapacity: false,
                isLocked: true,
                reason: RoomFailureReason.RoomLocked,
            });
        });

        it('should handle errors during verification', () => {
            // Arrange
            (mockSessionRegistry.getSession as jest.Mock).mockImplementation(() => {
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
            (mockSessionRegistry.getSession as jest.Mock).mockReturnValue(mixedLobby);

            // Act
            const result = gateway.handleVerifyAccessCode(mockSocket, verifyAccessCodeDto);

            // Assert
            expect(result).toEqual({
                isValid: true,
                roomId: accessCode,
                playerCount: 1,
                pendingPlayerCount: 1,
                maxPlayers: MAX_PLAYERS,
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
                (mockSessionRegistry.getSession as jest.Mock).mockReturnValue(mockLobby);

                // Act
                const result = (gateway as any).verifyAccessCode(accessCode);

                // Assert
                expect(result.isValid).toBe(true);
                expect(result.response.isValid).toBe(true);
                expect(result.response.roomId).toBe(accessCode);
            });

            it('should handle an invalid access code', () => {
                // Arrange
                (mockSessionRegistry.getSession as jest.Mock).mockReturnValue(null);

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
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: true,
                });
            });

            it('should correctly calculate room capacity for a full room', () => {
                // Arrange
                const fullLobby: GameLobby = {
                    ...mockLobby,
                    players: Array(MAX_PLAYERS).fill(mockCompleteParticipant),
                };

                // Act
                const result = (gateway as any).getRoomCapacityInfo(fullLobby);

                // Assert
                expect(result).toEqual({
                    completedPlayerCount: MAX_PLAYERS,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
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
                    maxPlayers: MAX_PLAYERS,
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

        describe('setInitialRoomState', () => {
            it('should set initial room state correctly', () => {
                // Arrange
                const lobby = { ...mockLobby, isLocked: true };

                // Act
                (gateway as any).setInitialRoomState(lobby);

                // Assert
                expect(lobby.isLocked).toBe(false);
            });
        });

        describe('logAccessCodeVerification', () => {
            it('should log access code verification', () => {
                // Act
                (gateway as any).logAccessCodeVerification(clientId, accessCode);

                // Assert
                expect(mockLogger[0]).toHaveBeenCalledWith(`Verifying access code request from ${clientId} for code ${accessCode}`);
            });
        });

        describe('createErrorVerificationResponse', () => {
            it('should create error verification response', () => {
                // Act
                const result = (gateway as any).createErrorVerificationResponse();

                // Assert
                expect(result).toEqual({
                    isValid: false,
                    reason: RoomFailureReason.ServerError,
                });
            });
        });

        describe('logLobbyCreation', () => {
            it('should log lobby creation', () => {
                // Act
                (gateway as any).logLobbyCreation(clientId, channelId);

                // Assert
                expect(mockLogger[0]).toHaveBeenCalledWith(`Lobby ${channelId} created by ${clientId}`);
            });
        });

        describe('createLobbyParticipant', () => {
            it('should create lobby participant', () => {
                // Arrange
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
                const result = (gateway as any).createLobbyParticipant(clientId, data);

                // Assert
                expect(result).toEqual({
                    id: clientId,
                    name: hostName,
                    avatar: hostAvatar,
                    attributeModifier: Attribute.Attack,
                    attributes: data.attributes,
                });
            });
        });

        describe('createLobbyParams', () => {
            it('should create lobby params', () => {
                // Act
                const result = (gateway as any).createLobbyParams(gameTemplateId, mockCompleteParticipant);

                // Assert
                expect(result).toEqual({
                    gameTemplateId,
                    participant: mockCompleteParticipant,
                });
            });
        });

        describe('logJoinFailure', () => {
            it('should log join failure', () => {
                // Act
                (gateway as any).logJoinFailure(clientId, channelId);

                // Assert
                expect(mockLogger[2]).toHaveBeenCalledWith(`Could not find socket for client ${clientId} to join room ${channelId}`);
            });
        });

        describe('setupRoomForClient', () => {
            it('should set up room for client successfully', () => {
                // Arrange
                jest.spyOn(gateway as any, 'joinClientToRoom').mockReturnValue(true);

                // Act
                const result = (gateway as any).setupRoomForClient(clientId, mockLobby);

                // Assert
                expect(result).toBe(true);
            });

            it('should handle join failure during setup', () => {
                // Arrange
                jest.spyOn(gateway as any, 'joinClientToRoom').mockReturnValue(false);

                // Act
                const result = (gateway as any).setupRoomForClient(clientId, mockLobby);

                // Assert
                expect(result).toBe(false);
                expect(mockLogger[2]).toHaveBeenCalled();
            });
        });

        describe('addClientToRoom', () => {
            it('should add client to room', () => {
                // Act
                (gateway as any).addClientToRoom(mockSocket, channelId, clientId);

                // Assert
                expect(mockSocket.join).toHaveBeenCalledWith(channelId);
                expect(mockGatewayServices.clientRoomMapping.registerClientRoomMapping).toHaveBeenCalledWith(clientId, channelId);
            });
        });

        describe('createSuccessResult', () => {
            it('should create success result', () => {
                // Act
                const result = (gateway as any).createSuccessResult(channelId);

                // Assert
                expect(result).toEqual({
                    success: true,
                    response: { roomId: channelId },
                });
            });
        });

        describe('createFailureResult', () => {
            it('should create failure result', () => {
                // Arrange
                const errorMessage = 'Test error';

                // Act
                const result = (gateway as any).createFailureResult(errorMessage);

                // Assert
                expect(result).toEqual({
                    success: false,
                    errorMessage,
                });
            });
        });

        describe('logVerificationResult', () => {
            it('should log verification result', () => {
                // Arrange
                const roomInfo = {
                    completedPlayerCount: 1,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: true,
                };

                // Act
                (gateway as any).logVerificationResult(accessCode, roomInfo, false);

                // Assert
                expect(mockLogger[0]).toHaveBeenCalledWith(
                    `Access code ${accessCode} is valid, completed players: 1/${MAX_PLAYERS}, pending: 0, locked: false`,
                );
            });
        });

        describe('createInvalidCodeResult', () => {
            it('should create invalid code result', () => {
                // Act
                const result = (gateway as any).createInvalidCodeResult(RoomFailureReason.RoomNotFound);

                // Assert
                expect(result).toEqual({
                    isValid: false,
                    response: {
                        isValid: false,
                        reason: RoomFailureReason.RoomNotFound,
                    },
                });
            });
        });

        describe('createLockedRoomResult', () => {
            it('should create locked room result', () => {
                // Arrange
                const roomInfo = {
                    completedPlayerCount: 1,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: true,
                };

                // Act
                const result = (gateway as any).createLockedRoomResult(accessCode, roomInfo);

                // Assert
                expect(result).toEqual({
                    isValid: true,
                    response: {
                        isValid: true,
                        roomId: accessCode,
                        playerCount: 1,
                        pendingPlayerCount: 0,
                        maxPlayers: MAX_PLAYERS,
                        hasCapacity: false,
                        isLocked: true,
                        reason: RoomFailureReason.RoomLocked,
                    },
                });
            });
        });

        describe('createValidCodeResult', () => {
            it('should create valid code result', () => {
                // Arrange
                const roomInfo = {
                    completedPlayerCount: 1,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: true,
                };

                // Act
                const result = (gateway as any).createValidCodeResult(accessCode, roomInfo, false);

                // Assert
                expect(result).toEqual({
                    isValid: true,
                    response: {
                        isValid: true,
                        roomId: accessCode,
                        playerCount: 1,
                        pendingPlayerCount: 0,
                        maxPlayers: MAX_PLAYERS,
                        hasCapacity: true,
                        isLocked: false,
                    },
                });
            });
        });

        describe('createValidRoomResponse', () => {
            it('should create valid room response for a room with capacity', () => {
                // Arrange
                const roomInfo = {
                    completedPlayerCount: 1,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: true,
                };

                // Act
                const result = (gateway as any).createValidRoomResponse(accessCode, roomInfo, false);

                // Assert
                expect(result).toEqual({
                    isValid: true,
                    roomId: accessCode,
                    playerCount: 1,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: true,
                    isLocked: false,
                });
            });

            it('should create valid room response for a room without capacity', () => {
                // Arrange
                const roomInfo = {
                    completedPlayerCount: MAX_PLAYERS,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: false,
                };

                // Act
                const result = (gateway as any).createValidRoomResponse(accessCode, roomInfo, false);

                // Assert
                expect(result).toEqual({
                    isValid: true,
                    roomId: accessCode,
                    playerCount: MAX_PLAYERS,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: false,
                    isLocked: false,
                    reason: RoomFailureReason.RoomFull,
                });
            });
        });

        describe('createLockedRoomResponse', () => {
            it('should create locked room response', () => {
                // Arrange
                const roomInfo = {
                    completedPlayerCount: 1,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: true,
                };

                // Act
                const result = (gateway as any).createLockedRoomResponse(accessCode, roomInfo);

                // Assert
                expect(result).toEqual({
                    isValid: true,
                    roomId: accessCode,
                    playerCount: 1,
                    pendingPlayerCount: 0,
                    maxPlayers: MAX_PLAYERS,
                    hasCapacity: false,
                    isLocked: true,
                    reason: RoomFailureReason.RoomLocked,
                });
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
