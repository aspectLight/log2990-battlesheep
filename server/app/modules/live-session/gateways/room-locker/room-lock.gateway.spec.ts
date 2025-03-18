/* eslint-disable max-lines */
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { RoomFailureReason, ToggleRoomLockRequestDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { RoomLockGateway } from './room-lock.gateway';

describe('RoomLockGateway', () => {
    let gateway: RoomLockGateway;
    let mockSessionRegistry: Partial<SessionRegistryService>;
    let mockWaitingRoomService: Partial<WaitingRoomService>;
    let mockLogger: Partial<Logger>;
    let mockServer: Partial<Server>;

    const mockRoomId = 'test-room-id';
    const mockClientId = 'test-client-id';
    const mockHostClientId = 'test-host-id';
    const mockNonAdminId = 'non-admin-id';

    // Room capacity constants
    const MAX_PLAYERS = 5;
    const BELOW_CAPACITY_PLAYERS = 3;

    // Create socket factory function
    const createMockSocket = (id: string): Partial<Socket> => ({
        id,
        emit: jest.fn(),
    });

    // Sample mock data
    const mockLobby: GameLobby = {
        channelId: mockRoomId,
        gameTemplateId: 'test-game-template',
        hostId: mockHostClientId,
        players: [{ id: mockHostClientId }, { id: 'player-1' }, { id: 'player-2' }],
        maxPlayers: MAX_PLAYERS,
        isLocked: false,
    };

    const mockLockedLobby: GameLobby = {
        ...mockLobby,
        isLocked: true,
    };

    const mockFullLobby: GameLobby = {
        ...mockLobby,
        players: [
            {
                id: mockHostClientId,
                name: 'Host',
                avatar: Avatar.BluePawn,
                attributeModifier: Attribute.Health,
                attributes: { [Attribute.Health]: 10, [Attribute.Speed]: 5, [Attribute.Attack]: 7, [Attribute.Defense]: 8 },
            },
            {
                id: 'player-1',
                name: 'Player1',
                avatar: Avatar.RedPawn,
                attributeModifier: Attribute.Attack,
                attributes: { [Attribute.Health]: 8, [Attribute.Speed]: 7, [Attribute.Attack]: 10, [Attribute.Defense]: 5 },
            },
            {
                id: 'player-2',
                name: 'Player2',
                avatar: Avatar.YellowPawn,
                attributeModifier: Attribute.Speed,
                attributes: { [Attribute.Health]: 7, [Attribute.Speed]: 10, [Attribute.Attack]: 6, [Attribute.Defense]: 7 },
            },
            {
                id: 'player-3',
                name: 'Player3',
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Defense,
                attributes: { [Attribute.Health]: 9, [Attribute.Speed]: 6, [Attribute.Attack]: 8, [Attribute.Defense]: 10 },
            },
            {
                id: 'player-4',
                name: 'Player4',
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Health,
                attributes: { [Attribute.Health]: 10, [Attribute.Speed]: 8, [Attribute.Attack]: 7, [Attribute.Defense]: 6 },
            },
        ],
        maxPlayers: MAX_PLAYERS,
        isLocked: true,
    };

    beforeEach(async () => {
        // Mock server
        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        // Mock logger
        mockLogger = {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        // Mock session registry service
        mockSessionRegistry = {
            getSession: jest.fn().mockImplementation((roomId: string) => {
                if (roomId === mockRoomId) return mockLobby;
                return null;
            }),
        };

        // Mock waiting room service
        mockWaitingRoomService = {
            lockLobby: jest.fn().mockReturnValue(true),
            unlockLobby: jest.fn().mockReturnValue(true),
            isLobbyLocked: jest.fn().mockReturnValue(false),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomLockGateway,
                {
                    provide: SessionRegistryService,
                    useValue: mockSessionRegistry,
                },
                {
                    provide: WaitingRoomService,
                    useValue: mockWaitingRoomService,
                },
            ],
        }).compile();

        gateway = module.get<RoomLockGateway>(RoomLockGateway);

        // Override the logger
        (gateway as any).logger = mockLogger;

        // Set the server property
        (gateway as any).server = mockServer;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    // Utility method to create room lock request data
    const createRoomLockRequest = (roomId: string = mockRoomId): ToggleRoomLockRequestDto => ({
        roomId,
    });

    describe('Gateway initialization', () => {
        it('should be defined', () => {
            expect(gateway).toBeDefined();
        });

        it('should log when afterInit is called', () => {
            gateway.afterInit();
            expect(mockLogger.log).toHaveBeenCalledWith('Room Lock Gateway initialized');
        });

        it('should log when onModuleInit is called', () => {
            gateway.onModuleInit();
            expect(mockLogger.log).toHaveBeenCalledWith('Room Lock Gateway initializing');
        });

        it('should handle errors during onModuleInit', () => {
            jest.spyOn(mockLogger, 'log').mockImplementation(() => {
                throw new Error('Test error');
            });

            gateway.onModuleInit();

            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error during Room Lock Gateway initialization'));
        });

        it('should log when onModuleDestroy is called', () => {
            gateway.onModuleDestroy();
            expect(mockLogger.log).toHaveBeenCalledWith('Room Lock Gateway shutting down');
        });

        it('should handle errors during onModuleDestroy', () => {
            jest.spyOn(mockLogger, 'log').mockImplementation(() => {
                throw new Error('Test error');
            });

            gateway.onModuleDestroy();

            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error during Room Lock Gateway cleanup'));
        });
    });

    describe('handleLockRoom', () => {
        it('should successfully lock a room when request is valid', () => {
            // Setup
            const mockHostSocket = createMockSocket(mockHostClientId);
            const request = createRoomLockRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLobby);

            // Execute
            const result = gateway.handleLockRoom(mockHostSocket as Socket, request);

            // Verify
            expect(result.success).toBe(true);
            expect(result.isLocked).toBe(true);
            expect(mockWaitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.RoomLockStatusChanged,
                expect.objectContaining({
                    roomId: mockRoomId,
                    isLocked: true,
                }),
            );
        });

        it('should handle errors during room locking', () => {
            // Setup
            const mockClientSocket = createMockSocket(mockClientId);
            const request = createRoomLockRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Execute
            const result = gateway.handleLockRoom(mockClientSocket as Socket, request);

            // Verify
            expect(result.success).toBe(false);
            expect(result.isLocked).toBe(false);
            expect(mockLogger.error).toHaveBeenCalled();
        });

        it('should fail to lock room when room not found', () => {
            // Setup
            const mockClientSocket = createMockSocket(mockClientId);
            const request = createRoomLockRequest('non-existent-room');
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

            // Execute
            const result = gateway.handleLockRoom(mockClientSocket as Socket, request);

            // Verify
            expect(result.success).toBe(false);
            expect(mockWaitingRoomService.lockLobby).not.toHaveBeenCalled();
            expect(mockLogger.warn).toHaveBeenCalled();
        });

        it('should fail to lock room when client is not admin', () => {
            // Setup
            const mockNonAdminSocket = createMockSocket(mockNonAdminId);
            const request = createRoomLockRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLobby);

            // Execute
            const result = gateway.handleLockRoom(mockNonAdminSocket as Socket, request);

            // Verify
            expect(result.success).toBe(false);
            expect(result.isLocked).toBe(false);
            expect(mockWaitingRoomService.lockLobby).not.toHaveBeenCalled();
            expect(mockLogger.warn).toHaveBeenCalled();
        });

        it('should return failure when waiting room service fails to lock lobby', () => {
            // Setup
            const mockHostSocket = createMockSocket(mockHostClientId);
            const request = createRoomLockRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(mockWaitingRoomService, 'lockLobby').mockReturnValue(false);

            // Execute
            const result = gateway.handleLockRoom(mockHostSocket as Socket, request);

            // Verify
            expect(result.success).toBe(false);
            expect(result.isLocked).toBe(true);
            expect(mockWaitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockLogger.warn).toHaveBeenCalled();
        });
    });

    describe('handleUnlockRoom', () => {
        it('should successfully unlock a room when request is valid', () => {
            // Setup
            const mockHostSocket = createMockSocket(mockHostClientId);
            const request = createRoomLockRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLockedLobby);

            // Execute
            const result = gateway.handleUnlockRoom(mockHostSocket as Socket, request);

            // Verify
            expect(result.success).toBe(true);
            expect(result.isLocked).toBe(false);
            expect(mockWaitingRoomService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.RoomLockStatusChanged,
                expect.objectContaining({
                    roomId: mockRoomId,
                    isLocked: false,
                }),
            );
        });

        it('should handle errors during room unlocking', () => {
            // Setup
            const mockClientSocket = createMockSocket(mockClientId);
            const request = createRoomLockRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Execute
            const result = gateway.handleUnlockRoom(mockClientSocket as Socket, request);

            // Verify
            expect(result.success).toBe(false);
            expect(result.isLocked).toBe(true);
            expect(mockLogger.error).toHaveBeenCalled();
        });

        it('should fail to unlock room when room not found', () => {
            // Setup
            const mockClientSocket = createMockSocket(mockClientId);
            const request = createRoomLockRequest('non-existent-room');
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

            // Execute
            const result = gateway.handleUnlockRoom(mockClientSocket as Socket, request);

            // Verify
            expect(result.success).toBe(false);
            expect(mockWaitingRoomService.unlockLobby).not.toHaveBeenCalled();
            expect(mockLogger.warn).toHaveBeenCalled();
        });

        it('should fail to unlock room when client is not admin', () => {
            // Setup
            const mockNonAdminSocket = createMockSocket(mockNonAdminId);
            const request = createRoomLockRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLockedLobby);

            // Execute
            const result = gateway.handleUnlockRoom(mockNonAdminSocket as Socket, request);

            // Verify
            expect(result.success).toBe(false);
            expect(result.isLocked).toBe(true);
            expect(mockWaitingRoomService.unlockLobby).not.toHaveBeenCalled();
            expect(mockLogger.warn).toHaveBeenCalled();
        });

        it('should fail to unlock room when room is at capacity', () => {
            // Setup
            const mockHostSocket = createMockSocket(mockHostClientId);
            const request = createRoomLockRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockFullLobby);

            // Execute
            const result = gateway.handleUnlockRoom(mockHostSocket as Socket, request);

            // Verify
            expect(result.success).toBe(false);
            expect(result.isLocked).toBe(true);
            expect(mockWaitingRoomService.unlockLobby).not.toHaveBeenCalled();
            expect(mockLogger.warn).toHaveBeenCalled();
        });

        it('should return failure when waiting room service fails to unlock lobby', () => {
            // Setup
            const mockHostSocket = createMockSocket(mockHostClientId);
            const request = createRoomLockRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLockedLobby);
            jest.spyOn(mockWaitingRoomService, 'unlockLobby').mockReturnValue(false);

            // Execute
            const result = gateway.handleUnlockRoom(mockHostSocket as Socket, request);

            // Verify
            expect(result.success).toBe(false);
            expect(result.isLocked).toBe(true);
            expect(mockWaitingRoomService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockLogger.warn).toHaveBeenCalled();
        });
    });

    // Tests for private methods using type casting
    describe('Private Methods', () => {
        describe('processRoomLock', () => {
            it('should return success for a valid lock operation', () => {
                // Type cast to access private method
                const processRoomLock = (gateway as any).processRoomLock.bind(gateway);

                // Setup
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLobby);

                // Execute
                const result = processRoomLock(mockHostClientId, mockRoomId, true);

                // Verify
                expect(result.success).toBe(true);
                expect(result.isLocked).toBe(true);
            });

            it('should return failure when room is not found', () => {
                // Type cast to access private method
                const processRoomLock = (gateway as any).processRoomLock.bind(gateway);

                // Setup
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

                // Execute
                const result = processRoomLock(mockClientId, 'non-existent-room', true);

                // Verify
                expect(result.success).toBe(false);
                expect(result.errorReason).toBe(RoomFailureReason.RoomNotFound);
            });

            it('should return failure when client is not the room host', () => {
                // Type cast to access private method
                const processRoomLock = (gateway as any).processRoomLock.bind(gateway);

                // Setup
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLobby);

                // Execute
                const result = processRoomLock('non-host-id', mockRoomId, true);

                // Verify
                expect(result.success).toBe(false);
                expect(result.errorReason).toBe(RoomFailureReason.NotAdmin);
            });
        });

        describe('fetchLobby', () => {
            it('should return a lobby when it exists', () => {
                // Type cast to access private method
                const fetchLobby = (gateway as any).fetchLobby.bind(gateway);

                // Setup
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(mockLobby);

                // Execute
                const result = fetchLobby(mockRoomId);

                // Verify
                expect(result).toBe(mockLobby);
            });

            it('should return null when lobby does not exist', () => {
                // Type cast to access private method
                const fetchLobby = (gateway as any).fetchLobby.bind(gateway);

                // Setup
                jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(null);

                // Execute
                const result = fetchLobby('non-existent-room');

                // Verify
                expect(result).toBeNull();
            });
        });

        describe('isClientRoomHost', () => {
            it('should return true when client is the room host', () => {
                // Type cast to access private method
                const isClientRoomHost = (gateway as any).isClientRoomHost.bind(gateway);

                // Execute
                const result = isClientRoomHost(mockHostClientId, mockLobby);

                // Verify
                expect(result).toBe(true);
            });

            it('should return false when client is not the room host', () => {
                // Type cast to access private method
                const isClientRoomHost = (gateway as any).isClientRoomHost.bind(gateway);

                // Execute
                const result = isClientRoomHost('non-host-id', mockLobby);

                // Verify
                expect(result).toBe(false);
            });
        });

        describe('createRoomNotFoundResult', () => {
            it('should return the correct result object', () => {
                // Type cast to access private method
                const createRoomNotFoundResult = (gateway as any).createRoomNotFoundResult.bind(gateway);

                // Execute
                const result = createRoomNotFoundResult();

                // Verify
                expect(result).toEqual({
                    success: false,
                    isLocked: false,
                    errorReason: RoomFailureReason.RoomNotFound,
                });
            });
        });

        describe('createNotAdminResult', () => {
            it('should return the correct result object with locked status from lobby', () => {
                // Type cast to access private method
                const createNotAdminResult = (gateway as any).createNotAdminResult.bind(gateway);

                // Execute
                const result = createNotAdminResult(mockLockedLobby);

                // Verify
                expect(result).toEqual({
                    success: false,
                    isLocked: true,
                    errorReason: RoomFailureReason.NotAdmin,
                });
            });

            it('should return the correct result object with unlocked status from lobby', () => {
                // Type cast to access private method
                const createNotAdminResult = (gateway as any).createNotAdminResult.bind(gateway);

                // Execute
                const result = createNotAdminResult(mockLobby);

                // Verify
                expect(result).toEqual({
                    success: false,
                    isLocked: false,
                    errorReason: RoomFailureReason.NotAdmin,
                });
            });
        });

        describe('handleRoomLock', () => {
            it('should return success when room is locked successfully', () => {
                // Type cast to access private method
                const handleRoomLock = (gateway as any).handleRoomLock.bind(gateway);

                // Setup
                jest.spyOn(mockWaitingRoomService, 'lockLobby').mockReturnValue(true);

                // Execute
                const result = handleRoomLock(mockRoomId);

                // Verify
                expect(result).toEqual({
                    success: true,
                    isLocked: true,
                });
                expect(mockWaitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
            });

            it('should return failure when room lock fails', () => {
                // Type cast to access private method
                const handleRoomLock = (gateway as any).handleRoomLock.bind(gateway);

                // Setup
                jest.spyOn(mockWaitingRoomService, 'lockLobby').mockReturnValue(false);

                // Execute
                const result = handleRoomLock(mockRoomId);

                // Verify
                expect(result).toEqual({
                    success: false,
                    isLocked: true,
                });
                expect(mockWaitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
            });
        });

        describe('handleRoomUnlock', () => {
            it('should return failure when room is at capacity', () => {
                // Type cast to access private method
                const handleRoomUnlock = (gateway as any).handleRoomUnlock.bind(gateway);

                // Execute
                const result = handleRoomUnlock(mockRoomId, mockFullLobby);

                // Verify
                expect(result).toEqual({
                    success: false,
                    isLocked: true,
                });
            });

            it('should return success when room is unlocked successfully', () => {
                // Type cast to access private method
                const handleRoomUnlock = (gateway as any).handleRoomUnlock.bind(gateway);

                // Setup
                jest.spyOn(mockWaitingRoomService, 'unlockLobby').mockReturnValue(true);

                // Execute
                const result = handleRoomUnlock(mockRoomId, mockLobby);

                // Verify
                expect(result).toEqual({
                    success: true,
                    isLocked: false,
                });
                expect(mockWaitingRoomService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
            });

            it('should return failure when room unlock fails', () => {
                // Type cast to access private method
                const handleRoomUnlock = (gateway as any).handleRoomUnlock.bind(gateway);

                // Setup
                jest.spyOn(mockWaitingRoomService, 'unlockLobby').mockReturnValue(false);

                // Execute
                const result = handleRoomUnlock(mockRoomId, mockLobby);

                // Verify
                expect(result).toEqual({
                    success: false,
                    isLocked: true,
                });
                expect(mockWaitingRoomService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
            });
        });

        describe('isRoomAtCapacity', () => {
            it('should return true when room is at capacity', () => {
                // Type cast to access private method
                const isRoomAtCapacity = (gateway as any).isRoomAtCapacity.bind(gateway);

                // Execute
                const result = isRoomAtCapacity(MAX_PLAYERS, MAX_PLAYERS, mockRoomId);

                // Verify
                expect(result).toBe(true);
                expect(mockLogger.log).toHaveBeenCalled();
            });

            it('should return false when room is not at capacity', () => {
                // Type cast to access private method
                const isRoomAtCapacity = (gateway as any).isRoomAtCapacity.bind(gateway);

                // Execute
                const result = isRoomAtCapacity(BELOW_CAPACITY_PLAYERS, MAX_PLAYERS, mockRoomId);

                // Verify
                expect(result).toBe(false);
                expect(mockLogger.log).not.toHaveBeenCalled();
            });
        });

        describe('createCapacityReachedResult', () => {
            it('should return the correct result object', () => {
                // Type cast to access private method
                const createCapacityReachedResult = (gateway as any).createCapacityReachedResult.bind(gateway);

                // Execute
                const result = createCapacityReachedResult();

                // Verify
                expect(result).toEqual({
                    success: false,
                    isLocked: true,
                });
            });
        });

        describe('performRoomUnlock', () => {
            it('should return success when unlock is successful', () => {
                // Type cast to access private method
                const performRoomUnlock = (gateway as any).performRoomUnlock.bind(gateway);

                // Setup
                jest.spyOn(mockWaitingRoomService, 'unlockLobby').mockReturnValue(true);

                // Execute
                const result = performRoomUnlock(mockRoomId);

                // Verify
                expect(result).toEqual({
                    success: true,
                    isLocked: false,
                });
            });

            it('should return failure when unlock fails', () => {
                // Type cast to access private method
                const performRoomUnlock = (gateway as any).performRoomUnlock.bind(gateway);

                // Setup
                jest.spyOn(mockWaitingRoomService, 'unlockLobby').mockReturnValue(false);

                // Execute
                const result = performRoomUnlock(mockRoomId);

                // Verify
                expect(result).toEqual({
                    success: false,
                    isLocked: true,
                });
            });
        });

        describe('broadcastLockStatusChange', () => {
            it('should broadcast the lock status change', () => {
                // Type cast to access private method
                const broadcastLockStatusChange = (gateway as any).broadcastLockStatusChange.bind(gateway);

                // Execute
                broadcastLockStatusChange(mockRoomId, true);

                // Verify
                expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
                expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.RoomLockStatusChanged, {
                    roomId: mockRoomId,
                    isLocked: true,
                });
                expect(mockLogger.log).toHaveBeenCalled();
            });
        });

        describe('handleError', () => {
            it('should log error message and stack trace when error object has stack', () => {
                // Type cast to access private method
                const handleError = (gateway as any).handleError.bind(gateway);

                // Setup
                const errorWithStack = new Error('Test error');

                // Execute
                handleError('Error message', errorWithStack);

                // Verify
                expect(mockLogger.error).toHaveBeenCalledWith('Error message: Test error');
                expect(mockLogger.error).toHaveBeenCalledWith(errorWithStack.stack);
            });

            it('should log error message and default message when error has no stack', () => {
                // Type cast to access private method
                const handleError = (gateway as any).handleError.bind(gateway);

                // Setup
                jest.spyOn(mockLogger, 'error').mockImplementation();

                // Use a string instead of an object with message property
                // This will trigger the "Unknown error" case
                const errorObject = 'Custom error';

                // Execute
                handleError('Error message', errorObject);

                // Verify - use nth call tracking
                expect(mockLogger.error).toHaveBeenNthCalledWith(1, 'Error message: Unknown error');
                expect(mockLogger.error).toHaveBeenNthCalledWith(2, 'No stack trace available');
            });

            it('should handle error objects with message property', () => {
                // Type cast to access private method
                const handleError = (gateway as any).handleError.bind(gateway);

                // Setup
                jest.spyOn(mockLogger, 'error').mockImplementation();

                // The handleError method does not correctly extract message from non-Error objects
                // that have a message property, it treats them as non-Error objects
                const errorObject = { message: 'Custom error' };

                // Execute
                handleError('Error message', errorObject);

                // Verify
                expect(mockLogger.error).toHaveBeenNthCalledWith(1, 'Error message: Unknown error');
                expect(mockLogger.error).toHaveBeenNthCalledWith(2, 'No stack trace available');
            });

            it('should handle non-Error objects', () => {
                // Type cast to access private method
                const handleError = (gateway as any).handleError.bind(gateway);

                // Execute
                handleError('Error message', 'String error');

                // Verify
                expect(mockLogger.error).toHaveBeenCalledWith('Error message: Unknown error');
                expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
            });
        });
    });
});
