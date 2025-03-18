import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { ToggleRoomLockRequestDto, WaitingRoomEvent } from '@common/dto/room-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { RoomLockGateway } from './room-lock.gateway';

describe('RoomLockGateway', () => {
    let gateway: RoomLockGateway;
    let waitingRoomService: WaitingRoomService;
    let dependencies: SessionDependencies;
    let server: jest.Mocked<Server>;
    let mockSocket: Socket;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock };

    // Mock data
    const mockRoomId = 'test-room-id';
    const mockClientId = 'test-client-id';
    const mockHostId = 'test-host-id';
    const mockNonHostId = 'not-host-id';
    const mockLockRequest: ToggleRoomLockRequestDto = {
        roomId: mockRoomId,
    };

    // Mock lobby/session
    const mockLobby = {
        hostId: mockHostId,
        isLocked: false,
        maxPlayers: 4,
        players: [
            { id: mockHostId, name: 'Host', avatar: 1 },
            { id: 'player1', name: 'Player 1', avatar: 2 },
        ],
        channelId: 'mock-channel-id',
        gameTemplateId: 'mock-game-template-id',
    };

    // Create socket factory
    const createMockSocket = (id: string): Socket => {
        return {
            id,
            join: jest.fn(),
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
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

        // Default socket (non-host)
        mockSocket = createMockSocket(mockClientId);

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        // Create mock implementations with proper typing
        const mockSessionRegistry = {
            getSession: jest.fn().mockImplementation(() => ({ ...mockLobby })),
        };

        dependencies = {
            sessionRegistry: mockSessionRegistry,
        } as unknown as SessionDependencies;

        waitingRoomService = {
            lockLobby: jest.fn().mockImplementation(() => true),
            unlockLobby: jest.fn().mockImplementation(() => true),
        } as unknown as WaitingRoomService;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomLockGateway,
                {
                    provide: SessionDependencies,
                    useValue: dependencies,
                },
                {
                    provide: WaitingRoomService,
                    useValue: waitingRoomService,
                },
            ],
        }).compile();

        gateway = module.get<RoomLockGateway>(RoomLockGateway);
        // Inject the server
        (gateway as any).server = server;

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('should initialize correctly', () => {
        gateway.afterInit();
        expect(logger.log).toHaveBeenCalledWith('Room Lock Gateway initialized');
    });

    describe('handleLockRoom', () => {
        it('should successfully lock a room when client is host', () => {
            // Create a host socket
            const hostSocket = createMockSocket(mockHostId);

            const response = gateway.handleLockRoom(hostSocket, mockLockRequest);

            expect(response).toEqual({
                success: true,
                isLocked: true,
            });

            expect(dependencies.sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(server.to).toHaveBeenCalledWith(mockRoomId);
            expect(server.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.RoomLockStatusChanged,
                expect.objectContaining({
                    roomId: mockRoomId,
                    isLocked: true,
                }),
            );
        });

        it('should fail to lock a room when client is not host', () => {
            // Create a non-host socket
            const nonHostSocket = createMockSocket(mockNonHostId);

            const response = gateway.handleLockRoom(nonHostSocket, mockLockRequest);

            expect(response).toEqual({
                success: false,
                isLocked: false,
            });

            expect(dependencies.sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.lockLobby).not.toHaveBeenCalled();
            expect(server.emit).not.toHaveBeenCalled();
        });

        it('should fail when room does not exist', () => {
            // Set up getSession to return null
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockImplementation(() => null);

            const response = gateway.handleLockRoom(mockSocket, mockLockRequest);

            expect(response).toEqual({
                success: false,
                isLocked: false,
            });

            expect(waitingRoomService.lockLobby).not.toHaveBeenCalled();
        });

        it('should handle errors gracefully', () => {
            // Force an error
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockImplementation(() => {
                throw new Error('Test error');
            });

            const response = gateway.handleLockRoom(mockSocket, mockLockRequest);

            expect(response).toEqual({
                success: false,
                isLocked: false,
            });

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error locking room'));
        });
    });

    describe('handleUnlockRoom', () => {
        it('should successfully unlock a room when client is host', () => {
            // Create a host socket
            const hostSocket = createMockSocket(mockHostId);

            // Create a locked lobby
            const lockedLobby = {
                ...mockLobby,
                isLocked: true,
            };
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockImplementation(() => lockedLobby);

            const response = gateway.handleUnlockRoom(hostSocket, mockLockRequest);

            expect(response).toEqual({
                success: true,
                isLocked: false,
            });

            expect(dependencies.sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(server.to).toHaveBeenCalledWith(mockRoomId);
            expect(server.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.RoomLockStatusChanged,
                expect.objectContaining({
                    roomId: mockRoomId,
                    isLocked: false,
                }),
            );
        });

        it('should fail to unlock a room when client is not host', () => {
            // Create a non-host socket
            const nonHostSocket = createMockSocket(mockNonHostId);

            const response = gateway.handleUnlockRoom(nonHostSocket, mockLockRequest);

            expect(response).toEqual({
                success: false,
                isLocked: false,
            });

            expect(dependencies.sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.unlockLobby).not.toHaveBeenCalled();
            expect(server.emit).not.toHaveBeenCalled();
        });

        it('should fail when room is at max capacity', () => {
            // Create a host socket
            const hostSocket = createMockSocket(mockHostId);

            // Create a room at max capacity
            const fullLobby = {
                ...mockLobby,
                isLocked: true,
                maxPlayers: 3,
                players: [
                    { id: mockHostId, name: 'Host', avatar: 1 },
                    { id: 'player1', name: 'Player 1', avatar: 2, completed: true },
                    { id: 'player2', name: 'Player 2', avatar: 3, completed: true },
                    { id: 'player3', name: 'Player 3', avatar: 4, completed: true },
                ],
            };
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockImplementation(() => fullLobby);

            // Mock a successful unlock for a max capacity room
            jest.spyOn(waitingRoomService, 'unlockLobby').mockReturnValueOnce(true);

            const response = gateway.handleUnlockRoom(hostSocket, mockLockRequest);

            expect(response).toEqual({
                success: true,
                isLocked: false,
            });

            expect(waitingRoomService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
        });

        it('should handle errors gracefully', () => {
            // Force an error
            jest.spyOn(dependencies.sessionRegistry, 'getSession').mockImplementation(() => {
                throw new Error('Test error');
            });

            const response = gateway.handleUnlockRoom(mockSocket, mockLockRequest);

            expect(response).toEqual({
                success: false,
                isLocked: true,
            });

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error unlocking room'));
        });
    });
});
