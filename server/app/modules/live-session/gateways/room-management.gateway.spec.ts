import { GameLobby } from '@app/modules/live-session/models/lobby';
import { ClientRoomMappingService } from '@app/modules/live-session/services/client-room-mapping.service';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { KickPlayerRequestDto, LeaveRoomRequestDto } from '@common/dto/room-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { RoomManagementGateway } from './room-management.gateway';

describe('RoomManagementGateway', () => {
    let gateway: RoomManagementGateway;
    let mockSessionDependencies: Partial<SessionDependencies>;
    let mockWaitingRoomService;
    let mockGatewayServices: Partial<GatewayServicesConfig>;
    let mockClientRoomMapping: Partial<ClientRoomMappingService>;
    let mockSessionRegistry: Partial<SessionRegistryService>;
    let mockServer: Partial<Server>;
    let mockLogger: Partial<Logger>;

    // Test constants
    const mockRoomId = 'test-room-123';
    const mockHostId = 'host-123';
    const mockPlayerId = 'player-123';
    const mockClientId = 'client-123';

    // Mock socket
    const createMockSocket = (id: string): Partial<Socket> => ({
        id,
        join: jest.fn(),
        leave: jest.fn(),
        emit: jest.fn(),
        to: jest.fn().mockReturnValue({
            emit: jest.fn(),
        }),
    });

    // Mock lobby
    const createMockLobby = (): Partial<GameLobby> => ({
        channelId: mockRoomId,
        hostId: mockHostId,
        players: [{ id: mockHostId }, { id: mockPlayerId }],
        maxPlayers: 4,
        isInLiveMode: false,
    });

    beforeEach(async () => {
        // Create mocks
        mockClientRoomMapping = {
            markIntentionalDisconnect: jest.fn(),
            isIntentionalDisconnect: jest.fn(),
            getClientRoom: jest.fn(),
            removeClientRoomMapping: jest.fn(),
        };

        mockGatewayServices = {
            clientRoomMapping: mockClientRoomMapping as ClientRoomMappingService,
        };

        mockSessionRegistry = {
            getSession: jest.fn(),
            registerSession: jest.fn(),
            deleteSession: jest.fn(),
            sessionExists: jest.fn(),
            getAllSessions: jest.fn(),
        };

        mockSessionDependencies = {
            sessionRegistry: mockSessionRegistry as SessionRegistryService,
        };

        mockWaitingRoomService = {
            removePlayer: jest.fn().mockReturnValue(true),
            removePlayerFromRoom: jest.fn(),
            isPlayerHost: jest.fn(),
        };

        mockServer = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
            emit: jest.fn(),
        };

        mockLogger = {
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
            verbose: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomManagementGateway,
                {
                    provide: SessionDependencies,
                    useValue: mockSessionDependencies,
                },
                {
                    provide: WaitingRoomService,
                    useValue: mockWaitingRoomService,
                },
                {
                    provide: GatewayServicesConfig,
                    useValue: mockGatewayServices,
                },
            ],
        }).compile();

        gateway = module.get<RoomManagementGateway>(RoomManagementGateway);

        // Set mock server and logger
        Object.defineProperty(gateway, 'server', { value: mockServer });
        Object.defineProperty(gateway, 'logger', { value: mockLogger });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('afterInit', () => {
        it('should log initialization message', () => {
            // Call the method
            gateway.afterInit();

            // Verify log was called
            expect(mockLogger.log).toHaveBeenCalledWith('Room Management Gateway initialized');
        });
    });

    describe('handleConnection', () => {
        it('should log client connection', () => {
            // Create mock socket
            const mockSocket = createMockSocket(mockClientId);

            // Call the method
            gateway.handleConnection(mockSocket as Socket);

            // Verify log was called
            expect(mockLogger.log).toHaveBeenCalledWith(`Client connected to room management: ${mockClientId}`);
        });
    });

    describe('handleLeaveSession', () => {
        it('should handle player leaving room', () => {
            // Setup
            const mockSocket = createMockSocket(mockClientId);
            const leaveRequest: LeaveRoomRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            const mockLobby = createMockLobby();
            mockSessionDependencies.sessionRegistry.getSession = jest.fn().mockReturnValue(mockLobby);
            mockWaitingRoomService.removePlayer = jest.fn().mockReturnValue(true);

            // Call the method
            gateway.handleLeaveSession(mockSocket as Socket, leaveRequest);

            // Verify
            expect(mockClientRoomMapping.markIntentionalDisconnect).toHaveBeenCalledWith(mockClientId);
            expect(mockSessionDependencies.sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(mockWaitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(mockSocket.leave).toHaveBeenCalledWith(mockRoomId);
            expect(mockClientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);
        });

        it('should not process if room does not exist', () => {
            // Setup
            const mockSocket = createMockSocket(mockClientId);
            const leaveRequest: LeaveRoomRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            mockSessionDependencies.sessionRegistry.getSession = jest.fn().mockReturnValue(null);

            // Call the method
            gateway.handleLeaveSession(mockSocket as Socket, leaveRequest);

            // Verify
            expect(mockClientRoomMapping.markIntentionalDisconnect).toHaveBeenCalledWith(mockClientId);
            expect(mockSessionDependencies.sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
        });

        it('should not process if player is the host', () => {
            // Setup
            const mockSocket = createMockSocket(mockClientId);
            const leaveRequest: LeaveRoomRequestDto = {
                roomId: mockRoomId,
                playerId: mockHostId,
            };

            const mockLobby = createMockLobby();
            mockSessionDependencies.sessionRegistry.getSession = jest.fn().mockReturnValue(mockLobby);

            // Call the method
            gateway.handleLeaveSession(mockSocket as Socket, leaveRequest);

            // Verify
            expect(mockClientRoomMapping.markIntentionalDisconnect).toHaveBeenCalledWith(mockClientId);
            expect(mockSessionDependencies.sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(mockWaitingRoomService.removePlayer).not.toHaveBeenCalled();
        });

        it('should handle errors during leave process', () => {
            // Setup
            const mockSocket = createMockSocket(mockClientId);
            const leaveRequest: LeaveRoomRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            mockSessionDependencies.sessionRegistry.getSession = jest.fn().mockImplementation(() => {
                throw new Error('Test error');
            });

            // Call the method
            gateway.handleLeaveSession(mockSocket as Socket, leaveRequest);

            // Verify
            expect(mockLogger.error).toHaveBeenCalled();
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

            const mockLobby = createMockLobby();
            mockSessionDependencies.sessionRegistry.getSession = jest.fn().mockReturnValue(mockLobby);
            mockWaitingRoomService.removePlayer = jest.fn().mockReturnValue(true);
            mockWaitingRoomService.isPlayerHost = jest.fn().mockReturnValue(false);

            // Mock validateKickOperation to return valid result
            jest.spyOn(gateway as any, 'validateKickOperation').mockReturnValue({ valid: true, lobby: mockLobby });

            // Mock executeKickOperation to directly return true
            jest.spyOn(gateway as any, 'executeKickOperation').mockReturnValue(true);

            // Mock findSocketById method
            jest.spyOn(gateway as any, 'findSocketById').mockReturnValue(createMockSocket(mockPlayerId) as Socket);

            // Call the method
            const result = gateway.handleKickPlayer(mockSocket as Socket, kickRequest);

            // Verify
            expect(result).toEqual({
                success: true,
                playerId: mockPlayerId,
            });
        });

        it('should handle errors during kick process', () => {
            // Setup
            const mockSocket = createMockSocket(mockHostId);
            const kickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            mockSessionDependencies.sessionRegistry.getSession = jest.fn().mockImplementation(() => {
                throw new Error('Test error');
            });

            // Call the method
            const result = gateway.handleKickPlayer(mockSocket as Socket, kickRequest);

            // Verify
            expect(mockLogger.error).toHaveBeenCalled();
            expect(result).toEqual({
                success: false,
                playerId: mockPlayerId,
            });
        });
    });

    describe('handleDisconnect', () => {
        it('should handle client disconnects normally', () => {
            // Setup
            const mockSocket = createMockSocket(mockClientId);

            mockClientRoomMapping.isIntentionalDisconnect = jest.fn().mockReturnValue(false);
            mockClientRoomMapping.getClientRoom = jest.fn().mockReturnValue(mockRoomId);

            // Mock handleClientDisconnect method
            jest.spyOn(gateway as any, 'handleClientDisconnect').mockImplementation(jest.fn());

            // Call the method
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockClientRoomMapping.isIntentionalDisconnect).toHaveBeenCalledWith(mockClientId);
            expect(mockClientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockClientId);
            expect(gateway['handleClientDisconnect']).toHaveBeenCalledWith(mockClientId, mockRoomId);
        });

        it('should skip processing for intentional disconnects', () => {
            // Setup
            const mockSocket = createMockSocket(mockClientId);

            mockClientRoomMapping.isIntentionalDisconnect = jest.fn().mockReturnValue(true);

            // Call the method
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockClientRoomMapping.isIntentionalDisconnect).toHaveBeenCalledWith(mockClientId);
            expect(mockClientRoomMapping.getClientRoom).not.toHaveBeenCalled();
            expect(mockLogger.log).toHaveBeenCalledWith(expect.stringContaining('intentionally disconnected'));
        });

        it('should handle when no room mapping exists', () => {
            // Setup
            const mockSocket = createMockSocket(mockClientId);

            mockClientRoomMapping.isIntentionalDisconnect = jest.fn().mockReturnValue(false);
            mockClientRoomMapping.getClientRoom = jest.fn().mockReturnValue(null);

            // Call the method
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockClientRoomMapping.isIntentionalDisconnect).toHaveBeenCalledWith(mockClientId);
            expect(mockClientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockClientId);
            expect(mockLogger.debug).toHaveBeenCalledWith(expect.stringContaining('No room mapping found'));
        });

        it('should handle errors during disconnect process', () => {
            // Setup
            const mockSocket = createMockSocket(mockClientId);

            mockClientRoomMapping.isIntentionalDisconnect = jest.fn().mockImplementation(() => {
                throw new Error('Test error');
            });

            // Call the method
            gateway.handleDisconnect(mockSocket as Socket);

            // Verify
            expect(mockLogger.error).toHaveBeenCalled();
        });
    });
});
