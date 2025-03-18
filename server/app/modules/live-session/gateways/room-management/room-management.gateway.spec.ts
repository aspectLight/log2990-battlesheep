/* eslint-disable max-lines */
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { KickPlayerRequestDto, LeaveRoomRequestDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { RoomManagementGateway } from './room-management.gateway';

describe('RoomManagementGateway', () => {
    let gateway: RoomManagementGateway;
    let mockSessionRegistry: Partial<SessionRegistryService>;
    let mockWaitingRoomService: Partial<WaitingRoomService>;
    let mockGatewayServicesConfig: Partial<GatewayServicesConfig>;
    let mockLogger: Partial<Logger>;
    let mockServer: Partial<Server>;

    // Test constants
    const mockRoomId = 'test-room-id';
    const mockHostId = 'test-host-id';
    const mockPlayerId = 'test-player-id';
    const mockPlayer2Id = 'test-player2-id';

    // Create socket factory function
    const createMockSocket = (id: string): Partial<Socket> => ({
        id,
        leave: jest.fn(),
        emit: jest.fn(),
    });

    // Sample mock data
    const mockLobby: GameLobby = {
        channelId: mockRoomId,
        gameTemplateId: 'test-game-template',
        hostId: mockHostId,
        players: [{ id: mockHostId }, { id: mockPlayerId }, { id: mockPlayer2Id }],
        maxPlayers: 5,
        isLocked: false,
    };

    const mockLiveLobby: GameLobby = {
        ...mockLobby,
        isInLiveMode: true,
    };

    const mockClientRoomMapping = {
        logger: new Logger('MockClientRoomMapping'),
        clientRoomMap: new Map<string, string>(),
        intentionalDisconnects: new Set<string>(),
        registerClientRoomMapping: jest.fn(),
        markIntentionalDisconnect: jest.fn(),
        removeClientRoomMapping: jest.fn(),
        getClientRoom: jest.fn(),
        isIntentionalDisconnect: jest.fn(),
    };

    const mockPlayerCleanup = {
        logger: new Logger('MockPlayerCleanup'),
        cleanupGhostPlayers: jest.fn(),
    };

    const mockPlayerDtoMapper = {
        mapPlayersToDto: jest.fn().mockReturnValue([]),
        mapPlayerDtosToParticipants: jest.fn().mockReturnValue([]),
    };

    const mockLobbyBroadcast = {
        logger: new Logger('MockLobbyBroadcast'),
        sessionRegistry: { getSession: jest.fn() },
        avatarManager: { getAvailableAvatars: jest.fn() },
        playerDtoMapper: mockPlayerDtoMapper,
        broadcastLobbyUpdate: jest.fn(),
        broadcastAvailableCharacters: jest.fn(),
    };

    beforeEach(async () => {
        // Reset mocks
        jest.clearAllMocks();

        // Mock server
        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
            sockets: {
                sockets: new Map(),
            } as any,
        };

        // Mock logger
        mockLogger = {
            log: jest.fn(),
            debug: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        // Mock session registry
        mockSessionRegistry = {
            getSession: jest.fn().mockImplementation((roomId: string) => {
                if (roomId === mockRoomId) return mockLobby;
                return null;
            }),
        };

        // Mock waiting room service
        mockWaitingRoomService = {
            removePlayer: jest.fn().mockReturnValue(true),
        };

        // Mock gateway services config
        mockGatewayServicesConfig = {
            clientRoomMapping: mockClientRoomMapping as any,
            playerCleanup: mockPlayerCleanup as any,
            playerDtoMapper: mockPlayerDtoMapper as any,
            lobbyBroadcast: mockLobbyBroadcast as any,
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomManagementGateway,
                {
                    provide: SessionRegistryService,
                    useValue: mockSessionRegistry,
                },
                {
                    provide: WaitingRoomService,
                    useValue: mockWaitingRoomService,
                },
                {
                    provide: GatewayServicesConfig,
                    useValue: mockGatewayServicesConfig,
                },
            ],
        }).compile();

        gateway = module.get<RoomManagementGateway>(RoomManagementGateway);

        // Override the logger
        (gateway as any).logger = mockLogger;

        // Set the server property
        (gateway as any).server = mockServer;
    });

    describe('Gateway initialization', () => {
        it('should be defined', () => {
            expect(gateway).toBeDefined();
        });

        it('should log when afterInit is called', () => {
            gateway.afterInit();
            expect(mockLogger.log).toHaveBeenCalledWith('Room Management Gateway initialized');
        });

        it('should log when handleConnection is called', () => {
            const mockSocket = createMockSocket('test-socket-id');
            gateway.handleConnection(mockSocket as Socket);
            expect(mockLogger.log).toHaveBeenCalledWith('Client connected to room management: test-socket-id');
        });

        it('should log when onModuleInit is called', () => {
            gateway.onModuleInit();
            expect(mockLogger.log).toHaveBeenCalledWith('Room Management Gateway initializing');
        });

        it('should handle errors during onModuleInit', () => {
            jest.spyOn(mockLogger, 'log').mockImplementation(() => {
                throw new Error('Test error');
            });

            gateway.onModuleInit();

            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error during Room Management Gateway initialization'));
        });

        it('should log when onModuleDestroy is called', () => {
            gateway.onModuleDestroy();
            expect(mockLogger.log).toHaveBeenCalledWith('Room Management Gateway shutting down');
        });

        it('should handle errors during onModuleDestroy', () => {
            jest.spyOn(mockLogger, 'log').mockImplementation(() => {
                throw new Error('Test error');
            });

            gateway.onModuleDestroy();

            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error during Room Management Gateway cleanup'));
        });
    });

    describe('handleLeaveSession', () => {
        it('should mark client for intentional disconnect when leaving', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            const leaveRequest: LeaveRoomRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            // Execute
            gateway.handleLeaveSession(mockSocket as Socket, leaveRequest);

            // Verify
            expect(mockClientRoomMapping.markIntentionalDisconnect).toHaveBeenCalledWith(mockPlayerId);
            expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(mockSocket.leave).toHaveBeenCalledWith(mockRoomId);
            expect(mockClientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);
        });

        it('should do nothing if lobby not found', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            const leaveRequest: LeaveRoomRequestDto = {
                roomId: 'non-existent-room',
                playerId: mockPlayerId,
            };
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

            // Execute
            gateway.handleLeaveSession(mockSocket as Socket, leaveRequest);

            // Verify
            expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
            expect(mockSocket.leave).not.toHaveBeenCalled();
        });

        it('should not process host leaving via handleLeaveSession', () => {
            // Setup
            const mockSocket = createMockSocket(mockHostId);
            const leaveRequest: LeaveRoomRequestDto = {
                roomId: mockRoomId,
                playerId: mockHostId,
            };

            // Execute
            gateway.handleLeaveSession(mockSocket as Socket, leaveRequest);

            // Verify
            expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
            expect(mockSocket.leave).not.toHaveBeenCalled();
        });

        it('should handle error during leave session', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            const leaveRequest: LeaveRoomRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            jest.spyOn(mockSessionRegistry, 'getSession').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Execute
            gateway.handleLeaveSession(mockSocket as Socket, leaveRequest);

            // Verify
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error leaving session'));
        });

        it('should not remove player if waitingRoomService fails', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            const leaveRequest: LeaveRoomRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            jest.spyOn(mockWaitingRoomService, 'removePlayer').mockReturnValue(false);

            // Execute
            gateway.handleLeaveSession(mockSocket as Socket, leaveRequest);

            // Verify
            expect(mockSocket.leave).not.toHaveBeenCalled();
            expect(mockClientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
        });
    });

    describe('handleKickPlayer', () => {
        it('should successfully kick a player', () => {
            // Setup
            const mockSocket = createMockSocket(mockHostId);
            const kickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            // Execute
            const result = gateway.handleKickPlayer(mockSocket as Socket, kickRequest);

            // Verify
            expect(result.success).toBe(true);
            expect(result.playerId).toBe(mockPlayerId);
            expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(mockClientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);
        });

        it('should handle admin kicking themselves', () => {
            // Setup
            const mockSocket = createMockSocket(mockHostId);
            const kickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: mockHostId,
            };

            // Set up mock socket for the player
            (mockServer.sockets as any).sockets.set(mockPlayerId, createMockSocket(mockPlayerId));
            (mockServer.sockets as any).sockets.set(mockPlayer2Id, createMockSocket(mockPlayer2Id));

            // Execute
            const result = gateway.handleKickPlayer(mockSocket as Socket, kickRequest);

            // Verify
            expect(result.success).toBe(true);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.AdminLeftNotification, {
                roomId: mockRoomId,
            });
            expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockHostId });
        });

        it('should handle invalid room in kick operation', () => {
            // Setup
            const mockSocket = createMockSocket(mockHostId);
            const kickRequest: KickPlayerRequestDto = {
                roomId: 'non-existent-room',
                playerId: mockPlayerId,
            };
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

            // Execute
            const result = gateway.handleKickPlayer(mockSocket as Socket, kickRequest);

            // Verify
            expect(result.success).toBe(false);
            expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
        });

        it('should handle non-admin trying to kick a player', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            const kickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayer2Id,
            };

            // Execute
            const result = gateway.handleKickPlayer(mockSocket as Socket, kickRequest);

            // Verify
            expect(result.success).toBe(false);
            expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
        });

        it('should handle errors during kick player', () => {
            // Setup
            const mockSocket = createMockSocket(mockHostId);
            const kickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            jest.spyOn(mockSessionRegistry, 'getSession').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Execute
            const result = gateway.handleKickPlayer(mockSocket as Socket, kickRequest);

            // Verify
            expect(result.success).toBe(false);
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error kicking player'));
        });

        it('should handle failure to remove kicked player', () => {
            // Setup
            const mockSocket = createMockSocket(mockHostId);
            const kickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            jest.spyOn(mockWaitingRoomService, 'removePlayer').mockReturnValue(false);

            // Execute
            const result = gateway.handleKickPlayer(mockSocket as Socket, kickRequest);

            // Verify
            expect(result.success).toBe(false);
            expect(mockClientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
        });
    });

    describe('handleDisconnect', () => {
        it('should handle intentional disconnects', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            jest.spyOn(mockClientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(true);

            // Execute
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockLogger.log).toHaveBeenCalledWith(`Client ${mockPlayerId} intentionally disconnected`);
            expect(mockClientRoomMapping.getClientRoom).not.toHaveBeenCalled();
        });

        it('should handle client disconnect when room is found', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            jest.spyOn(mockClientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(mockClientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);

            // Execute
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(mockClientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);
        });

        it('should handle client disconnect when room is not found', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            jest.spyOn(mockClientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(mockClientRoomMapping, 'getClientRoom').mockReturnValue(undefined);

            // Execute
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockLogger.debug).toHaveBeenCalledWith(`No room mapping found for client ${mockPlayerId}`);
            expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
        });

        it('should handle lobby in live mode during disconnect', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            jest.spyOn(mockClientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(mockClientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLiveLobby);

            // Execute
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockLogger.log).toHaveBeenCalledWith(
                `Room ${mockRoomId} is in live mode, skipping waiting room disconnect logic for ${mockPlayerId}`,
            );
            expect(mockClientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);
            expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
        });

        it('should handle host disconnect', () => {
            // Setup
            const mockSocket = createMockSocket(mockHostId);
            jest.spyOn(mockClientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(mockClientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);

            // Execute
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.AdminLeftNotification, {
                roomId: mockRoomId,
            });
            expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockHostId });
        });

        it('should handle error during disconnect', () => {
            // Setup
            const mockSocket = createMockSocket(mockPlayerId);
            jest.spyOn(mockClientRoomMapping, 'isIntentionalDisconnect').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Execute
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error handling disconnect'));
        });
    });

    // Tests for private methods using type casting
    describe('Private Methods', () => {
        describe('processKickPlayer', () => {
            it('should process admin kicking a player successfully', () => {
                // Type cast to access private method
                const processKickPlayer = (gateway as any).processKickPlayer.bind(gateway);

                // Execute
                const result = processKickPlayer(mockHostId, { playerId: mockPlayerId, roomId: mockRoomId });

                // Verify
                expect(result.success).toBe(true);
                expect(result.playerId).toBe(mockPlayerId);
            });

            it('should fail validation if validation fails', () => {
                // Type cast to access private methods
                const processKickPlayer = (gateway as any).processKickPlayer.bind(gateway);
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

                // Execute
                const result = processKickPlayer(mockHostId, { playerId: mockPlayerId, roomId: 'invalid-room' });

                // Verify
                expect(result.success).toBe(false);
            });
        });

        describe('validateKickOperation', () => {
            it('should validate admin kick operation successfully', () => {
                // Type cast to access private method
                const validateKickOperation = (gateway as any).validateKickOperation.bind(gateway);

                // Execute
                const result = validateKickOperation(mockHostId, mockRoomId);

                // Verify
                expect(result.valid).toBe(true);
                expect(result.lobby).toBeDefined();
            });

            it('should fail validation if room not found', () => {
                // Type cast to access private method
                const validateKickOperation = (gateway as any).validateKickOperation.bind(gateway);
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

                // Execute
                const result = validateKickOperation(mockHostId, 'invalid-room');

                // Verify
                expect(result.valid).toBe(false);
                expect(result.lobby).toBeUndefined();
            });

            it('should fail validation if client is not admin', () => {
                // Type cast to access private method
                const validateKickOperation = (gateway as any).validateKickOperation.bind(gateway);

                // Execute
                const result = validateKickOperation(mockPlayerId, mockRoomId);

                // Verify
                expect(result.valid).toBe(false);
            });
        });

        describe('executeKickOperation', () => {
            it('should handle admin leaving', () => {
                // Type cast to access private method
                const executeKickOperation = (gateway as any).executeKickOperation.bind(gateway);
                jest.spyOn(gateway as any, 'handleAdminLeaving').mockImplementation();

                // Execute
                const result = executeKickOperation(mockHostId, mockHostId, mockRoomId);

                // Verify
                expect(result).toBe(true);
                expect((gateway as any).handleAdminLeaving).toHaveBeenCalledWith(mockHostId, mockRoomId);
            });

            it('should handle player kick', () => {
                // Type cast to access private method
                const executeKickOperation = (gateway as any).executeKickOperation.bind(gateway);
                jest.spyOn(gateway as any, 'handlePlayerKick').mockReturnValue(true);

                // Execute
                const result = executeKickOperation(mockHostId, mockPlayerId, mockRoomId);

                // Verify
                expect(result).toBe(true);
                expect((gateway as any).handlePlayerKick).toHaveBeenCalledWith(mockPlayerId, mockRoomId);
            });
        });

        describe('handleAdminLeaving', () => {
            it('should properly handle admin leaving', () => {
                // Type cast to access private method
                const handleAdminLeaving = (gateway as any).handleAdminLeaving.bind(gateway);

                // Set up mock sockets for players
                const mockHostSocket = createMockSocket(mockHostId);
                (mockServer.sockets as any).sockets.set(mockHostId, mockHostSocket);

                // Execute
                handleAdminLeaving(mockHostId, mockRoomId);

                // Verify
                expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
                expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.AdminLeftNotification, { roomId: mockRoomId });
                expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockHostId });
                expect(mockHostSocket.leave).toHaveBeenCalledWith(mockRoomId);
                expect(mockClientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockHostId);
            });
        });

        describe('disconnectPlayers', () => {
            it('should disconnect multiple players', () => {
                // Type cast to access private method
                const disconnectPlayers = (gateway as any).disconnectPlayers.bind(gateway);
                const disconnectSinglePlayer = jest.spyOn(gateway as any, 'disconnectSinglePlayer').mockImplementation();

                // Execute
                disconnectPlayers([{ id: mockPlayerId }, { id: mockPlayer2Id }], mockRoomId);

                // Verify
                expect(disconnectSinglePlayer).toHaveBeenCalledTimes(2);
                expect(disconnectSinglePlayer).toHaveBeenCalledWith(mockPlayerId, mockRoomId);
                expect(disconnectSinglePlayer).toHaveBeenCalledWith(mockPlayer2Id, mockRoomId);
            });
        });

        describe('disconnectSinglePlayer', () => {
            it('should disconnect a single player with socket', () => {
                // Type cast to access private method
                const disconnectSinglePlayer = (gateway as any).disconnectSinglePlayer.bind(gateway);
                const mockPlayerSocket = createMockSocket(mockPlayerId);

                // Setup socket
                jest.spyOn(gateway as any, 'findSocketById').mockReturnValue(mockPlayerSocket);

                // Execute
                disconnectSinglePlayer(mockPlayerId, mockRoomId);

                // Verify
                expect(mockPlayerSocket.leave).toHaveBeenCalledWith(mockRoomId);
                expect(mockClientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);
                expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            });

            it('should handle disconnecting player with no socket', () => {
                // Type cast to access private method
                const disconnectSinglePlayer = (gateway as any).disconnectSinglePlayer.bind(gateway);

                // Setup socket not found
                jest.spyOn(gateway as any, 'findSocketById').mockReturnValue(undefined);

                // Execute
                disconnectSinglePlayer(mockPlayerId, mockRoomId);

                // Verify - when the socket is not found, the implementation doesn't call
                // removeClientRoomMapping or removePlayer, so we shouldn't expect these calls
                expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
                expect(mockClientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
            });
        });

        describe('handlePlayerKick', () => {
            it('should successfully kick a player', () => {
                // Type cast to access private method
                const handlePlayerKick = (gateway as any).handlePlayerKick.bind(gateway);
                const mockPlayerSocket = createMockSocket(mockPlayerId);

                // Setup socket
                jest.spyOn(gateway as any, 'findSocketById').mockReturnValue(mockPlayerSocket);

                // Execute
                const result = handlePlayerKick(mockPlayerId, mockRoomId);

                // Verify
                expect(result).toBe(true);
                expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
                expect(mockPlayerSocket.leave).toHaveBeenCalledWith(mockRoomId);
                expect(mockClientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);
                expect(mockServer.to).toHaveBeenCalledWith(mockPlayerId);
                expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayerKickedNotification, {
                    roomId: mockRoomId,
                    playerId: mockPlayerId,
                });
            });

            it('should handle failure to remove player', () => {
                // Type cast to access private method
                const handlePlayerKick = (gateway as any).handlePlayerKick.bind(gateway);

                // Setup failure to remove player
                jest.spyOn(mockWaitingRoomService, 'removePlayer').mockReturnValue(false);

                // Execute
                const result = handlePlayerKick(mockPlayerId, mockRoomId);

                // Verify
                expect(result).toBe(false);
                expect(mockClientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
            });
        });

        describe('handleClientDisconnect', () => {
            it('should handle client disconnect in normal mode', () => {
                // Type cast to access private method
                const handleClientDisconnect = (gateway as any).handleClientDisconnect.bind(gateway);

                // Setup spy on player disconnect
                jest.spyOn(gateway as any, 'handlePlayerDisconnect').mockImplementation();

                // Execute
                handleClientDisconnect(mockPlayerId, mockRoomId);

                // Verify
                expect((gateway as any).handlePlayerDisconnect).toHaveBeenCalledWith(mockPlayerId, mockRoomId);
            });

            it('should handle client disconnect in live mode', () => {
                // Type cast to access private method
                const handleClientDisconnect = (gateway as any).handleClientDisconnect.bind(gateway);

                // Setup live mode lobby
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLiveLobby);
                jest.spyOn(gateway as any, 'handleLiveModeLobbyDisconnect').mockImplementation();

                // Execute
                handleClientDisconnect(mockPlayerId, mockRoomId);

                // Verify
                expect((gateway as any).handleLiveModeLobbyDisconnect).toHaveBeenCalledWith(mockPlayerId, mockRoomId);
            });

            it('should handle host disconnect', () => {
                // Type cast to access private method
                const handleClientDisconnect = (gateway as any).handleClientDisconnect.bind(gateway);

                // Setup spy on host disconnect
                jest.spyOn(gateway as any, 'handleHostDisconnect').mockImplementation();

                // Execute
                handleClientDisconnect(mockHostId, mockRoomId);

                // Verify
                expect((gateway as any).handleHostDisconnect).toHaveBeenCalledWith(mockHostId, mockRoomId, mockLobby);
            });

            it('should do nothing if lobby not found', () => {
                // Type cast to access private method
                const handleClientDisconnect = (gateway as any).handleClientDisconnect.bind(gateway);

                // Setup lobby not found
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

                // Execute
                handleClientDisconnect(mockPlayerId, mockRoomId);

                // Verify
                expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
            });
        });

        describe('handleHostDisconnect', () => {
            it('should properly handle host disconnect', () => {
                // Type cast to access private method
                const handleHostDisconnect = (gateway as any).handleHostDisconnect.bind(gateway);
                const disconnectPlayers = jest.spyOn(gateway as any, 'disconnectPlayers').mockImplementation();

                // Execute
                handleHostDisconnect(mockHostId, mockRoomId, mockLobby);

                // Verify
                expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
                expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.AdminLeftNotification, { roomId: mockRoomId });
                expect(disconnectPlayers).toHaveBeenCalledWith(expect.arrayContaining([{ id: mockPlayerId }, { id: mockPlayer2Id }]), mockRoomId);
                expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockHostId });
            });
        });

        describe('broadcastUpdatedParticipants', () => {
            it('should broadcast updated participant list', () => {
                // Type cast to access private method
                const broadcastUpdatedParticipants = (gateway as any).broadcastUpdatedParticipants.bind(gateway);

                // Execute
                broadcastUpdatedParticipants(mockRoomId);

                // Verify
                expect(mockPlayerCleanup.cleanupGhostPlayers).toHaveBeenCalledWith(mockLobby, mockServer, 'disconnect');
                expect(mockPlayerDtoMapper.mapPlayersToDto).toHaveBeenCalledWith(mockLobby.players);
                expect(mockPlayerDtoMapper.mapPlayerDtosToParticipants).toHaveBeenCalled();
                expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
                expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, expect.any(Object));
                expect(mockLobbyBroadcast.broadcastAvailableCharacters).toHaveBeenCalledWith(mockServer, mockRoomId);
            });

            it('should do nothing if lobby not found', () => {
                // Type cast to access private method
                const broadcastUpdatedParticipants = (gateway as any).broadcastUpdatedParticipants.bind(gateway);

                // Setup lobby not found
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

                // Execute
                broadcastUpdatedParticipants(mockRoomId);

                // Verify
                expect(mockPlayerCleanup.cleanupGhostPlayers).not.toHaveBeenCalled();
                expect(mockPlayerDtoMapper.mapPlayersToDto).not.toHaveBeenCalled();
            });
        });

        describe('findSocketById', () => {
            it('should find socket by client ID', () => {
                // Type cast to access private method
                const findSocketById = (gateway as any).findSocketById.bind(gateway);

                // Setup mock socket
                const mockPlayerSocket = createMockSocket(mockPlayerId);
                (mockServer.sockets as any).sockets.set(mockPlayerId, mockPlayerSocket);

                // Execute
                const result = findSocketById(mockPlayerId);

                // Verify
                expect(result).toBe(mockPlayerSocket);
            });

            it('should return undefined when socket not found', () => {
                // Type cast to access private method
                const findSocketById = (gateway as any).findSocketById.bind(gateway);

                // Execute
                const result = findSocketById('non-existent-id');

                // Verify
                expect(result).toBeUndefined();
            });
        });

        describe('handleError', () => {
            it('should log error with message and stack trace', () => {
                // Type cast to access private method
                const handleError = (gateway as any).handleError.bind(gateway);

                // Setup error with stack
                const errorWithStack = new Error('Test error');

                // Execute
                handleError('Error message', errorWithStack);

                // Verify
                expect(mockLogger.error).toHaveBeenCalledWith('Error message: Test error');
                expect(mockLogger.error).toHaveBeenCalledWith(errorWithStack.stack);
            });

            it('should log error without stack trace', () => {
                // Type cast to access private method
                const handleError = (gateway as any).handleError.bind(gateway);

                // Execute
                handleError('Error message', 'String error');

                // Verify
                expect(mockLogger.error).toHaveBeenCalledWith('Error message: Unknown error');
                expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
            });

            it('should handle error object without stack', () => {
                // Type cast to access private method
                const handleError = (gateway as any).handleError.bind(gateway);

                // Setup error without stack
                const errorObj = { message: 'Error without stack' };

                // Execute
                handleError('Error message', errorObj);

                // Verify - the handleError implementation treats objects without instanceof Error check
                // as unknown errors, so it will output "Unknown error" instead of the message
                expect(mockLogger.error).toHaveBeenCalledWith('Error message: Unknown error');
                expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
            });
        });
    });
});
