import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { JoinRoomRequestDto, RoomFailureReason, WaitingRoomPlayerDto } from '@common/dto/room-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { RoomJoinGateway } from './room-join.gateway';

describe('RoomJoinGateway', () => {
    let gateway: RoomJoinGateway;
    let dependencies: jest.Mocked<SessionDependencies>;
    let waitingRoomService: jest.Mocked<WaitingRoomService>;
    let gatewayServices: jest.Mocked<GatewayServicesConfig>;
    let server: jest.Mocked<Server>;
    let mockSocket: Socket;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock };

    // Mock data
    const mockRoomId = 'test-room-123';
    const mockAccessCode = 'ACCESS123';
    const mockClientId = 'test-client-456';
    const mockHostId = 'host-player-789';

    // Mock lobby data
    const mockLobby = {
        channelId: mockRoomId,
        gameTemplateId: 'template-1',
        hostId: mockHostId,
        players: [{ id: mockHostId }],
        maxPlayers: 4,
        isLocked: false,
    };

    // Mock player DTOs
    const mockPlayerDtos: WaitingRoomPlayerDto[] = [{ id: mockHostId, isReady: true }];

    // Socket factory
    const createMockSocket = (id: string): Socket => {
        return {
            id,
            join: jest.fn(),
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
            leave: jest.fn(),
            handshake: {},
            rooms: new Set(),
            data: {},
            disconnect: jest.fn(),
        } as unknown as Socket;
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

        mockSocket = createMockSocket(mockClientId);

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
            sockets: {
                adapter: {
                    rooms: new Map(),
                },
            },
        } as unknown as jest.Mocked<Server>;

        dependencies = {
            sessionRegistry: {
                getSession: jest.fn().mockReturnValue(mockLobby),
                updateSession: jest.fn().mockReturnValue(true),
            },
            accessCodeService: {
                isValidFormat: jest.fn().mockReturnValue(true),
                isValidCode: jest.fn().mockReturnValue(true),
            },
        } as unknown as jest.Mocked<SessionDependencies>;

        waitingRoomService = {
            addPlayerToRoom: jest.fn().mockImplementation(() => ({
                success: true,
                lobby: mockLobby,
                players: mockPlayerDtos,
                hostId: mockHostId,
            })),
        } as unknown as jest.Mocked<WaitingRoomService>;

        gatewayServices = {
            clientRoomMapping: {
                getClientRoom: jest.fn().mockImplementation(() => null),
                registerClientRoomMapping: jest.fn(),
                removeClientRoomMapping: jest.fn(),
            },
            playerDtoMapper: {
                mapPlayersToDto: jest.fn().mockReturnValue(mockPlayerDtos),
            },
            playerCleanup: {
                cleanupGhostPlayers: jest.fn(),
            },
        } as unknown as jest.Mocked<GatewayServicesConfig>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomJoinGateway,
                {
                    provide: SessionDependencies,
                    useValue: dependencies,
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
        // Inject the server
        (gateway as any).server = server;

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('should initialize correctly', () => {
        gateway.afterInit();
        expect(logger.log).toHaveBeenCalledWith('Room Join Gateway initialized');
    });

    describe('handleJoinSession', () => {
        it('should successfully join a new room', () => {
            const joinRequest: JoinRoomRequestDto = {
                roomId: mockRoomId,
                accessCode: mockAccessCode,
            };

            const result = gateway.handleJoinSession(mockSocket, joinRequest);

            expect(result).toEqual({
                isJoined: true,
                hostId: mockHostId,
                players: mockPlayerDtos,
            });

            expect(waitingRoomService.addPlayerToRoom).toHaveBeenCalled();
            expect(mockSocket.join).toHaveBeenCalledWith(mockRoomId);
            expect(gatewayServices.clientRoomMapping.registerClientRoomMapping).toHaveBeenCalledWith(mockClientId, mockRoomId);
            expect(server.to).toHaveBeenCalledWith(mockRoomId);
            expect(server.emit).toHaveBeenCalled();
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('successfully joined room'));
        });

        it('should return existing join if client is already in room', () => {
            // Mock that client is already in the room
            jest.spyOn(gatewayServices.clientRoomMapping, 'getClientRoom').mockReturnValueOnce(mockRoomId);

            const joinRequest: JoinRoomRequestDto = {
                roomId: mockRoomId,
                accessCode: mockAccessCode,
            };

            const result = gateway.handleJoinSession(mockSocket, joinRequest);

            expect(result).toEqual({
                isJoined: true,
                hostId: mockHostId,
                players: mockPlayerDtos,
            });

            expect(waitingRoomService.addPlayerToRoom).not.toHaveBeenCalled();
            expect(gatewayServices.playerDtoMapper.mapPlayersToDto).toHaveBeenCalledWith(mockLobby.players);
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('already registered in room'));
        });

        it('should fail when room does not exist', () => {
            // Mock room not found
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockReturnValueOnce(null);

            const joinRequest: JoinRoomRequestDto = {
                roomId: mockRoomId,
                accessCode: mockAccessCode,
            };

            const result = gateway.handleJoinSession(mockSocket, joinRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });

            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('failed to join room'));
        });

        it('should fail when room is locked', () => {
            // Mock a locked room
            const lockedRoom = {
                ...mockLobby,
                isLocked: true,
            };
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockReturnValueOnce(lockedRoom);

            const joinRequest: JoinRoomRequestDto = {
                roomId: mockRoomId,
                accessCode: mockAccessCode,
            };

            const result = gateway.handleJoinSession(mockSocket, joinRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomLocked,
            });

            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('failed to join room'));
        });

        it('should allow host to join a locked room', () => {
            // Mock that client is the host
            const hostSocket = createMockSocket(mockHostId);

            // Mock a locked room
            const lockedRoom = {
                ...mockLobby,
                isLocked: true,
            };
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockReturnValueOnce(lockedRoom);

            const joinRequest: JoinRoomRequestDto = {
                roomId: mockRoomId,
                accessCode: mockAccessCode,
            };

            const result = gateway.handleJoinSession(hostSocket, joinRequest);

            expect(result.isJoined).toBe(true);
            expect(waitingRoomService.addPlayerToRoom).toHaveBeenCalled();
        });

        it('should fail when room is full', () => {
            // Mock room full scenario
            jest.spyOn(gatewayServices.playerCleanup, 'cleanupGhostPlayers').mockImplementationOnce(() => {
                // Don't actually remove any players
                return false;
            });

            // Create a full room with max players (already completed)
            const fullRoom = {
                ...mockLobby,
                players: Array(4)
                    .fill(0)
                    .map((_, i) => ({
                        id: `player-${i}`,
                        completedSetup: true,
                    })),
            };
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockReturnValueOnce(fullRoom);

            const joinRequest: JoinRoomRequestDto = {
                roomId: mockRoomId,
                accessCode: mockAccessCode,
            };

            const result = gateway.handleJoinSession(mockSocket, joinRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomFull,
            });

            expect(gatewayServices.playerCleanup.cleanupGhostPlayers).toHaveBeenCalled();
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('failed to join room'));
        });

        it('should handle player already in room', () => {
            // Mock player already in room
            const roomWithPlayer = {
                ...mockLobby,
                players: [
                    { id: mockHostId },
                    { id: mockClientId }, // Client already in room
                ],
            };
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockReturnValueOnce(roomWithPlayer);

            const joinRequest: JoinRoomRequestDto = {
                roomId: mockRoomId,
                accessCode: mockAccessCode,
            };

            const result = gateway.handleJoinSession(mockSocket, joinRequest);

            expect(result.isJoined).toBe(true);
            expect(mockSocket.join).toHaveBeenCalledWith(mockRoomId);
            expect(gatewayServices.clientRoomMapping.registerClientRoomMapping).toHaveBeenCalled();
            expect(waitingRoomService.addPlayerToRoom).not.toHaveBeenCalled();
        });

        it('should handle player addition failure', () => {
            // Mock player addition failure
            jest.spyOn(waitingRoomService, 'addPlayerToRoom').mockImplementationOnce(() => ({
                success: false,
                failureReason: RoomFailureReason.ServerError,
            }));

            const joinRequest: JoinRoomRequestDto = {
                roomId: mockRoomId,
                accessCode: mockAccessCode,
            };

            const result = gateway.handleJoinSession(mockSocket, joinRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.ServerError,
            });

            expect(waitingRoomService.addPlayerToRoom).toHaveBeenCalled();
            expect(mockSocket.join).not.toHaveBeenCalled();
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('failed to join room'));
        });

        it('should handle exceptions gracefully', () => {
            // Mock an exception during processing
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            const joinRequest: JoinRoomRequestDto = {
                roomId: mockRoomId,
                accessCode: mockAccessCode,
            };

            const result = gateway.handleJoinSession(mockSocket, joinRequest);

            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.ServerError,
            });

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error joining session'));
        });
    });
});
