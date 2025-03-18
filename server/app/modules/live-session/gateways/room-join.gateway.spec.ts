import { BasicLobbyParticipant } from '@app/modules/live-session/models/participants';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { JoinRoomRequestDto, RoomFailureReason, WaitingRoomEvent, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { RoomJoinGateway } from './room-join.gateway';

describe('RoomJoinGateway', () => {
    let gateway: RoomJoinGateway;
    let sessionDependencies: jest.Mocked<SessionDependencies>;
    let waitingRoomService: jest.Mocked<WaitingRoomService>;
    let gatewayServices: jest.Mocked<GatewayServicesConfig>;
    let server: jest.Mocked<Server>;
    let client: jest.Mocked<Socket>;
    let mockLogger: jest.Mocked<Logger>;

    const mockBasicLobbyParticipant: BasicLobbyParticipant = {
        id: 'mockClientId',
    };

    const mockLobby = {
        channelId: 'mockRoomId',
        gameTemplateId: 'mockGameTemplateId',
        hostId: 'mockHostId',
        players: [mockBasicLobbyParticipant],
        maxPlayers: 4,
        isLocked: false,
    };

    const mockLockedLobby = {
        ...mockLobby,
        isLocked: true,
    };

    const mockFullLobby = {
        ...mockLobby,
        players: [
            {
                id: 'player1',
                name: 'Player1',
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Attack,
                attributes: { [Attribute.Health]: 10, [Attribute.Speed]: 8, [Attribute.Attack]: 6, [Attribute.Defense]: 9 },
            },
            {
                id: 'player2',
                name: 'Player2',
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Health,
                attributes: { [Attribute.Health]: 10, [Attribute.Speed]: 8, [Attribute.Attack]: 6, [Attribute.Defense]: 7 },
            },
            {
                id: 'player3',
                name: 'Player3',
                avatar: Avatar.YellowWarrior,
                attributeModifier: Attribute.Speed,
                attributes: { [Attribute.Health]: 7, [Attribute.Speed]: 10, [Attribute.Attack]: 8, [Attribute.Defense]: 6 },
            },
            {
                id: 'player4',
                name: 'Player4',
                avatar: Avatar.BluePawn,
                attributeModifier: Attribute.Defense,
                attributes: { [Attribute.Health]: 8, [Attribute.Speed]: 7, [Attribute.Attack]: 9, [Attribute.Defense]: 10 },
            },
        ],
    };

    const mockPlayerDtos: WaitingRoomPlayerDto[] = [
        {
            id: 'mockClientId',
            name: 'MockPlayerName',
            avatar: Avatar.BlueWarrior,
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 8,
                [Attribute.Attack]: 6,
                [Attribute.Defense]: 9,
            },
        },
    ];

    const mockJoinRoomRequest: JoinRoomRequestDto = {
        roomId: 'mockRoomId',
        accessCode: 'mockAccessCode',
    };

    const createMockSocket = (id = 'mockClientId') => {
        return {
            id,
            join: jest.fn(),
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
            rooms: new Set([id]),
        } as unknown as jest.Mocked<Socket>;
    };

    beforeEach(async () => {
        mockLogger = {
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
        } as unknown as jest.Mocked<Logger>;

        sessionDependencies = {
            sessionRegistry: {
                getSession: jest.fn() as jest.Mock,
                getAllSessions: jest.fn() as jest.Mock,
            },
        } as unknown as jest.Mocked<SessionDependencies>;

        waitingRoomService = {
            addPlayer: jest.fn() as jest.Mock,
        } as unknown as jest.Mocked<WaitingRoomService>;

        gatewayServices = {
            clientRoomMapping: {
                getClientRoom: jest.fn() as jest.Mock,
                registerClientRoomMapping: jest.fn() as jest.Mock,
            },
            playerDtoMapper: {
                mapPlayersToDto: jest.fn().mockReturnValue(mockPlayerDtos) as jest.Mock,
                mapPlayerDtosToParticipants: jest.fn() as jest.Mock,
            },
            playerCleanup: {
                cleanupGhostPlayers: jest.fn() as jest.Mock,
            },
            lobbyBroadcast: {
                broadcastAvailableCharacters: jest.fn() as jest.Mock,
            },
        } as unknown as jest.Mocked<GatewayServicesConfig>;

        server = {
            to: jest.fn().mockReturnThis() as jest.Mock,
            emit: jest.fn() as jest.Mock,
        } as unknown as jest.Mocked<Server>;

        client = createMockSocket();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomJoinGateway,
                {
                    provide: SessionDependencies,
                    useValue: sessionDependencies,
                },
                {
                    provide: WaitingRoomService,
                    useValue: waitingRoomService,
                },
                {
                    provide: GatewayServicesConfig,
                    useValue: gatewayServices,
                },
            ],
        }).compile();

        gateway = module.get<RoomJoinGateway>(RoomJoinGateway);
        // Override logger with mock
        (gateway as any).logger = mockLogger;
        // Set server
        (gateway as any).server = server;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('afterInit', () => {
        it('should log initialization message', () => {
            gateway.afterInit();
            expect(mockLogger.log).toHaveBeenCalledWith('Room Join Gateway initialized');
        });
    });

    describe('handleJoinSession', () => {
        it('should handle client already in room', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue('mockRoomId');
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockLobby);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result).toEqual({
                isJoined: true,
                hostId: 'mockHostId',
                players: mockPlayerDtos,
            });
            expect(gatewayServices.clientRoomMapping.getClientRoom).toHaveBeenCalledWith('mockClientId');
            expect(sessionDependencies.sessionRegistry.getSession).toHaveBeenCalledWith('mockRoomId');
            expect(mockLogger.log).toHaveBeenCalledWith('Client mockClientId is already registered in room mockRoomId');
        });

        it('should return error if client is already in room but room not found', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue('mockRoomId');
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(null);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
            expect(gatewayServices.clientRoomMapping.getClientRoom).toHaveBeenCalledWith('mockClientId');
            expect(sessionDependencies.sessionRegistry.getSession).toHaveBeenCalledWith('mockRoomId');
            expect(mockLogger.warn).toHaveBeenCalledWith('Room mockRoomId not found for client mockClientId');
        });

        it('should process new room join successfully', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockLobby);
            (waitingRoomService.addPlayer as jest.Mock).mockReturnValue(true);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result).toEqual({
                isJoined: true,
                hostId: 'mockHostId',
                players: mockPlayerDtos,
            });
            expect(client.join).toHaveBeenCalledWith('mockRoomId');
            expect(gatewayServices.clientRoomMapping.registerClientRoomMapping).toHaveBeenCalledWith('mockClientId', 'mockRoomId');
            expect(gatewayServices.lobbyBroadcast.broadcastAvailableCharacters).toHaveBeenCalledWith(server, 'mockRoomId');
            expect(mockLogger.log).toHaveBeenCalledWith('Client mockClientId successfully joined room mockRoomId');
        });

        it('should return error when room is locked and client is not host', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockLockedLobby);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomLocked,
            });
            expect(mockLogger.log).toHaveBeenCalledWith('Room mockRoomId is locked, rejecting join request for client mockClientId');
            expect(mockLogger.warn).toHaveBeenCalledWith('Client mockClientId failed to join room mockRoomId: room_locked');
        });

        it('should allow host to join locked room', () => {
            const hostClient = createMockSocket('mockHostId');
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockLockedLobby);
            (waitingRoomService.addPlayer as jest.Mock).mockReturnValue(true);

            const result = gateway.handleJoinSession(hostClient, mockJoinRoomRequest);

            expect(result.isJoined).toBe(true);
            expect(hostClient.join).toHaveBeenCalledWith('mockRoomId');
        });

        it('should handle existing player in lobby', () => {
            const existingPlayerLobby = {
                ...mockLobby,
                players: [{ ...mockBasicLobbyParticipant }],
            };

            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(existingPlayerLobby);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result).toEqual({
                isJoined: true,
                hostId: 'mockHostId',
                players: mockPlayerDtos,
            });
            expect(client.join).toHaveBeenCalledWith('mockRoomId');
            expect(gatewayServices.clientRoomMapping.registerClientRoomMapping).toHaveBeenCalledWith('mockClientId', 'mockRoomId');
        });

        it('should handle full room', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockFullLobby);
            (gatewayServices.playerCleanup.cleanupGhostPlayers as jest.Mock).mockReturnValue(false);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomFull,
            });
            expect(mockLogger.log).toHaveBeenCalledWith('Room mockRoomId is full. Completed players: 4, Max players: 4');
        });

        it('should handle room not found', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(null);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
            expect(mockLogger.log).toHaveBeenCalledWith('Room mockRoomId not found during join request');
        });

        it('should handle failure to add player to room', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockLobby);
            (waitingRoomService.addPlayer as jest.Mock).mockReturnValue(false);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
            expect(mockLogger.log).toHaveBeenCalledWith('Failed to add player mockClientId to room mockRoomId');
        });

        it('should handle error during join session', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockImplementation(() => {
                throw new Error('Test error');
            });

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.ServerError,
            });
            expect(mockLogger.error).toHaveBeenCalledWith('Error joining session: Test error');
        });

        it('should clean up ghost players before checking if room is full', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockFullLobby);
            (gatewayServices.playerCleanup.cleanupGhostPlayers as jest.Mock).mockReturnValue(true);
            (waitingRoomService.addPlayer as jest.Mock).mockReturnValue(true);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result.isJoined).toBe(true);
            expect(gatewayServices.playerCleanup.cleanupGhostPlayers).toHaveBeenCalledWith(mockFullLobby, server, 'joinSession');
        });

        it('should broadcast room updates after successful join', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock).mockReturnValue(mockLobby);
            (waitingRoomService.addPlayer as jest.Mock).mockReturnValue(true);

            gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(server.to).toHaveBeenCalledWith('mockRoomId');
            expect(server.emit).toHaveBeenCalled();
            expect(gatewayServices.lobbyBroadcast.broadcastAvailableCharacters).toHaveBeenCalledWith(server, 'mockRoomId');
        });

        it('should not broadcast updates if getting current lobby fails after adding player', () => {
            (gatewayServices.clientRoomMapping.getClientRoom as jest.Mock).mockReturnValue(undefined);
            (sessionDependencies.sessionRegistry.getSession as jest.Mock)
                .mockReturnValueOnce(mockLobby) // First call - check room exists
                .mockReturnValueOnce(null); // Second call - after adding player
            (waitingRoomService.addPlayer as jest.Mock).mockReturnValue(true);

            const result = gateway.handleJoinSession(client, mockJoinRoomRequest);

            expect(result.isJoined).toBe(false);
            expect(gatewayServices.lobbyBroadcast.broadcastAvailableCharacters).not.toHaveBeenCalled();
        });
    });

    // Test private methods through public methods or through reflective access
    describe('Private methods', () => {
        it('should log updated room state', () => {
            // Using any type to access private method for testing
            (gateway as any).logUpdatedRoomState(mockLobby);

            expect(mockLogger.log).toHaveBeenCalledWith('Room mockRoomId updated state - players: 1/4, player IDs: [mockClientId]');
        });

        it('should broadcast players changed', () => {
            // Using any type to access private method for testing
            (gateway as any).broadcastPlayersChanged('mockRoomId', mockPlayerDtos);

            expect(server.to).toHaveBeenCalledWith('mockRoomId');
            expect(server.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, expect.any(Object));
        });

        it('should broadcast available characters', () => {
            // Using any type to access private method for testing
            (gateway as any).broadcastAvailableCharacters('mockRoomId');

            expect(gatewayServices.lobbyBroadcast.broadcastAvailableCharacters).toHaveBeenCalledWith(server, 'mockRoomId');
        });

        it('should handle error with stack trace', () => {
            const error = new Error('Test error');
            error.stack = 'Test stack trace';

            // Using any type to access private method for testing
            (gateway as any).handleError('Test message', error);

            expect(mockLogger.error).toHaveBeenCalledWith('Test message: Test error');
            expect(mockLogger.error).toHaveBeenCalledWith('Test stack trace');
        });

        it('should handle error without stack trace', () => {
            // Using any type to access private method for testing
            (gateway as any).handleError('Test message', 'String error');

            expect(mockLogger.error).toHaveBeenCalledWith('Test message: String error');
            expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
        });
    });
});
