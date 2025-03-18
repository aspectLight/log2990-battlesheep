/* eslint-disable max-lines */
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { AvatarClaimGateway } from '@app/modules/live-session/gateways/avatar-claim/avatar-claim.gateway';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { AvatarClaimCountChangedDto, ClaimAvatarRequestDto, RoomFailureReason, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';

describe('AvatarClaimGateway', () => {
    let gateway: AvatarClaimGateway;
    let mockAvatarManager: Partial<AvatarManagerService>;
    let mockSessionRegistry: Partial<SessionRegistryService>;
    let mockLogger: Partial<Logger>;
    let mockServer: Partial<Server>;

    // Test constants
    const mockRoomId = 'test-room-id';
    const mockPlayerId = 'test-player-id';
    const mockAvatar = Avatar.BlueArcher;
    const mockAlternateAvatar = Avatar.RedWarrior;
    const mockUnavailableAvatar = Avatar.YellowPawn;

    // Create mock socket factory
    const createMockSocket = (id: string): Partial<Socket> => ({
        id,
        emit: jest.fn(),
        on: jest.fn(),
    });

    // Create mock lobby
    const mockLobby: GameLobby = {
        channelId: mockRoomId,
        gameTemplateId: 'test-template-id',
        hostId: 'test-host-id',
        players: [{ id: 'test-host-id' }, { id: mockPlayerId }],
        maxPlayers: 5,
    };

    beforeEach(async () => {
        // Mock avatar manager service
        mockAvatarManager = {
            getAvailableAvatars: jest.fn().mockReturnValue([mockAvatar, mockAlternateAvatar]),
            isAvatarAvailable: jest.fn().mockImplementation((roomId: string, avatar: Avatar) => {
                return avatar !== mockUnavailableAvatar;
            }),
            claimAvatar: jest.fn().mockImplementation((roomId: string, avatar: Avatar) => {
                return avatar !== mockUnavailableAvatar;
            }),
            releaseAvatar: jest.fn(),
        };

        // Mock session registry service
        mockSessionRegistry = {
            getSession: jest.fn().mockImplementation((roomId: string) => {
                if (roomId === mockRoomId) return mockLobby;
                return undefined;
            }),
        };

        // Mock logger
        mockLogger = {
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
        };

        // Mock server
        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AvatarClaimGateway,
                {
                    provide: AvatarManagerService,
                    useValue: mockAvatarManager,
                },
                {
                    provide: SessionRegistryService,
                    useValue: mockSessionRegistry,
                },
            ],
        }).compile();

        gateway = module.get<AvatarClaimGateway>(AvatarClaimGateway);

        // Set private properties
        (gateway as any).logger = mockLogger;
        (gateway as any).server = mockServer;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    // Utility method to create avatar claim request
    const createClaimRequest = (roomId: string = mockRoomId, playerAvatar: Avatar = mockAvatar): ClaimAvatarRequestDto => ({
        roomId,
        playerAvatar,
    });

    describe('Gateway initialization', () => {
        it('should be defined', () => {
            expect(gateway).toBeDefined();
        });

        it('should log when afterInit is called', () => {
            gateway.afterInit();
            expect(mockLogger.log).toHaveBeenCalledWith('Avatar Claim Gateway initialized');
        });
    });

    describe('handleClaimAvatar', () => {
        it('should successfully claim an available avatar', () => {
            // Arrange
            const mockClientSocket = createMockSocket(mockPlayerId);
            const request = createClaimRequest();

            // Act
            const result = gateway.handleClaimAvatar(mockClientSocket as Socket, request);

            // Assert
            expect(result.success).toBe(true);
            expect(mockAvatarManager.claimAvatar).toHaveBeenCalledWith(mockRoomId, mockAvatar);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledTimes(2); // For available avatars and claim count
        });

        it('should fail to claim avatar when room not found', () => {
            // Arrange
            const mockClientSocket = createMockSocket(mockPlayerId);
            const request = createClaimRequest('non-existent-room');
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(undefined);

            // Act
            const result = gateway.handleClaimAvatar(mockClientSocket as Socket, request);

            // Assert
            expect(result.success).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
            expect(mockLogger.warn).toHaveBeenCalled();
            expect(mockAvatarManager.claimAvatar).not.toHaveBeenCalled();
        });

        it('should fail to claim avatar that is already claimed', () => {
            // Arrange
            const mockClientSocket = createMockSocket(mockPlayerId);
            const request = createClaimRequest(mockRoomId, mockUnavailableAvatar);
            jest.spyOn(mockAvatarManager, 'isAvatarAvailable').mockReturnValue(false);

            // Act
            const result = gateway.handleClaimAvatar(mockClientSocket as Socket, request);

            // Assert
            expect(result.success).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.AvatarAlreadyClaimed);
            expect(mockLogger.warn).toHaveBeenCalled();
            expect(mockAvatarManager.claimAvatar).not.toHaveBeenCalled();
        });

        it('should return error when avatar claim fails', () => {
            // Arrange
            const mockClientSocket = createMockSocket(mockPlayerId);
            const request = createClaimRequest();
            jest.spyOn(mockAvatarManager, 'claimAvatar').mockReturnValue(false);

            // Act
            const result = gateway.handleClaimAvatar(mockClientSocket as Socket, request);

            // Assert
            expect(result.success).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.ServerError);
            expect(mockServer.emit).not.toHaveBeenCalled();
        });

        it('should handle errors during avatar claim process', () => {
            // Arrange
            const mockClientSocket = createMockSocket(mockPlayerId);
            const request = createClaimRequest();
            jest.spyOn(mockSessionRegistry, 'getSession').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Act
            const result = gateway.handleClaimAvatar(mockClientSocket as Socket, request);

            // Assert
            expect(result.success).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.ServerError);
            expect(mockLogger.error).toHaveBeenCalled();
        });

        it('should release previous avatar before claiming a new one', () => {
            // Arrange
            const mockClientSocket = createMockSocket(mockPlayerId);
            const request = createClaimRequest();

            // Setup player already having an avatar
            const playerAvatarMap = new Map<string, Map<string, Avatar>>();
            const roomMap = new Map<string, Avatar>();
            roomMap.set(mockPlayerId, mockAlternateAvatar);
            playerAvatarMap.set(mockRoomId, roomMap);
            (gateway as any).playerAvatarMap = playerAvatarMap;

            // Act
            const result = gateway.handleClaimAvatar(mockClientSocket as Socket, request);

            // Assert
            expect(result.success).toBe(true);
            expect(mockAvatarManager.releaseAvatar).toHaveBeenCalledWith(mockRoomId, mockAlternateAvatar);
            expect(mockAvatarManager.claimAvatar).toHaveBeenCalledWith(mockRoomId, mockAvatar);
        });
    });

    describe('private method: validateRoomAndAvatar', () => {
        it('should validate a valid room and avatar', () => {
            // Act
            const result = (gateway as any).validateRoomAndAvatar(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.response).toBeUndefined();
        });

        it('should invalidate when room not found', () => {
            // Arrange
            jest.spyOn(mockSessionRegistry, 'getSession').mockReturnValue(undefined);

            // Act
            const result = (gateway as any).validateRoomAndAvatar('non-existent-room', mockPlayerId, mockAvatar);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({ success: false, reason: RoomFailureReason.RoomNotFound });
        });

        it('should invalidate when avatar is not available', () => {
            // Arrange
            jest.spyOn(mockAvatarManager, 'isAvatarAvailable').mockReturnValue(false);
            jest.spyOn(gateway as any, 'isAvatarClaimedByPlayer').mockReturnValue(false);

            // Act
            const result = (gateway as any).validateRoomAndAvatar(mockRoomId, mockPlayerId, mockUnavailableAvatar);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.response).toEqual({ success: false, reason: RoomFailureReason.AvatarAlreadyClaimed });
        });
    });

    describe('private method: processAvatarClaim', () => {
        it('should process avatar claim and return success', () => {
            // Arrange
            jest.spyOn(gateway as any, 'releasePlayerAvatar').mockImplementation(() => {
                // do nothing
            });
            jest.spyOn(gateway as any, 'claimAvatarForPlayer').mockReturnValue(true);

            // Act
            const result = (gateway as any).processAvatarClaim(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result.success).toBe(true);
            expect((gateway as any).releasePlayerAvatar).toHaveBeenCalledWith(mockRoomId, mockPlayerId);
            expect((gateway as any).claimAvatarForPlayer).toHaveBeenCalledWith(mockRoomId, mockPlayerId, mockAvatar);
        });

        it('should return failure when avatar claim fails', () => {
            // Arrange
            jest.spyOn(gateway as any, 'releasePlayerAvatar').mockImplementation(() => {
                // do nothing
            });
            jest.spyOn(gateway as any, 'claimAvatarForPlayer').mockReturnValue(false);

            // Act
            const result = (gateway as any).processAvatarClaim(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result.success).toBe(false);
        });
    });

    describe('private method: broadcastUpdates', () => {
        it('should broadcast avatar availability updates', () => {
            // Act
            (gateway as any).broadcastUpdates(mockRoomId);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledTimes(2);
            expect(mockServer.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.AvailableCharactersChanged,
                expect.objectContaining({
                    roomId: mockRoomId,
                    avatars: expect.any(Array),
                }),
            );
            expect(mockServer.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.AvatarClaimCountChanged,
                expect.objectContaining({
                    roomId: mockRoomId,
                    avatars: expect.any(Array),
                }),
            );
        });
    });

    describe('private method: broadcastAvailableAvatars', () => {
        it('should broadcast available avatars', () => {
            // Act
            (gateway as any).broadcastAvailableAvatars(mockRoomId);

            // Assert
            expect(mockAvatarManager.getAvailableAvatars).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.AvailableCharactersChanged,
                expect.objectContaining({
                    roomId: mockRoomId,
                    avatars: expect.any(Array),
                }),
            );
        });
    });

    describe('private method: broadcastAvatarClaimCount', () => {
        it('should broadcast avatar claim count', () => {
            // Act
            (gateway as any).broadcastAvatarClaimCount(mockRoomId);

            // Assert
            expect(mockAvatarManager.getAvailableAvatars).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.AvatarClaimCountChanged,
                expect.objectContaining({
                    roomId: mockRoomId,
                    avatars: expect.any(Array),
                }),
            );
            expect(mockLogger.log).toHaveBeenCalled();
        });

        it('should create correct payload with available avatars', () => {
            // Arrange
            const mockAvailableAvatars = [Avatar.BlueArcher, Avatar.RedWarrior];
            jest.spyOn(mockAvatarManager, 'getAvailableAvatars').mockReturnValue(mockAvailableAvatars);

            // Act
            (gateway as any).broadcastAvatarClaimCount(mockRoomId);

            // Assert
            const expectedPayload: AvatarClaimCountChangedDto = {
                roomId: mockRoomId,
                avatars: mockAvailableAvatars,
            };
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.AvatarClaimCountChanged, expectedPayload);
        });
    });

    describe('private method: handleError', () => {
        it('should log error with message when error has a message', () => {
            // Arrange
            const errorMessage = 'Test error message';
            const error = new Error(errorMessage);

            // Act
            (gateway as any).handleError('Error prefix', error);

            // Assert
            expect(mockLogger.error).toHaveBeenCalledWith(`Error prefix: ${errorMessage}`);
            expect(mockLogger.error).toHaveBeenCalledWith(error.stack);
        });

        it('should log unknown error when error has no message', () => {
            // Act
            (gateway as any).handleError('Error prefix', {});

            // Assert
            expect(mockLogger.error).toHaveBeenCalledWith('Error prefix: Unknown error');
            expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
        });
    });

    describe('private method: isAvatarAvailableForPlayer', () => {
        it('should return true when avatar is available in general', () => {
            // Arrange
            jest.spyOn(mockAvatarManager, 'isAvatarAvailable').mockReturnValue(true);
            jest.spyOn(gateway as any, 'isAvatarClaimedByPlayer').mockReturnValue(false);

            // Act
            const result = (gateway as any).isAvatarAvailableForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true when avatar is already claimed by the player', () => {
            // Arrange
            jest.spyOn(mockAvatarManager, 'isAvatarAvailable').mockReturnValue(false);
            jest.spyOn(gateway as any, 'isAvatarClaimedByPlayer').mockReturnValue(true);

            // Act
            const result = (gateway as any).isAvatarAvailableForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when avatar is neither available nor claimed by the player', () => {
            // Arrange
            jest.spyOn(mockAvatarManager, 'isAvatarAvailable').mockReturnValue(false);
            jest.spyOn(gateway as any, 'isAvatarClaimedByPlayer').mockReturnValue(false);

            // Act
            const result = (gateway as any).isAvatarAvailableForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('private method: isAvatarClaimedByPlayer', () => {
        it('should return true when avatar is claimed by the player', () => {
            // Arrange
            const playerAvatarMap = new Map<string, Map<string, Avatar>>();
            const roomMap = new Map<string, Avatar>();
            roomMap.set(mockPlayerId, mockAvatar);
            playerAvatarMap.set(mockRoomId, roomMap);
            (gateway as any).playerAvatarMap = playerAvatarMap;

            // Act
            const result = (gateway as any).isAvatarClaimedByPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when room map does not exist', () => {
            // Arrange
            (gateway as any).playerAvatarMap = new Map<string, Map<string, Avatar>>();

            // Act
            const result = (gateway as any).isAvatarClaimedByPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false when player has not claimed any avatar', () => {
            // Arrange
            const playerAvatarMap = new Map<string, Map<string, Avatar>>();
            const roomMap = new Map<string, Avatar>();
            playerAvatarMap.set(mockRoomId, roomMap);
            (gateway as any).playerAvatarMap = playerAvatarMap;

            // Act
            const result = (gateway as any).isAvatarClaimedByPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false when player has claimed a different avatar', () => {
            // Arrange
            const playerAvatarMap = new Map<string, Map<string, Avatar>>();
            const roomMap = new Map<string, Avatar>();
            roomMap.set(mockPlayerId, mockAlternateAvatar);
            playerAvatarMap.set(mockRoomId, roomMap);
            (gateway as any).playerAvatarMap = playerAvatarMap;

            // Act
            const result = (gateway as any).isAvatarClaimedByPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('private method: releasePlayerAvatar', () => {
        it('should release avatar when player has claimed one', () => {
            // Arrange
            const playerAvatarMap = new Map<string, Map<string, Avatar>>();
            const roomMap = new Map<string, Avatar>();
            roomMap.set(mockPlayerId, mockAvatar);
            playerAvatarMap.set(mockRoomId, roomMap);
            (gateway as any).playerAvatarMap = playerAvatarMap;

            // Act
            (gateway as any).releasePlayerAvatar(mockRoomId, mockPlayerId);

            // Assert
            expect(mockAvatarManager.releaseAvatar).toHaveBeenCalledWith(mockRoomId, mockAvatar);
            expect(roomMap.has(mockPlayerId)).toBe(false);
            expect(mockLogger.log).toHaveBeenCalled();
        });

        it('should do nothing when room map does not exist', () => {
            // Arrange
            (gateway as any).playerAvatarMap = new Map<string, Map<string, Avatar>>();

            // Act
            (gateway as any).releasePlayerAvatar(mockRoomId, mockPlayerId);

            // Assert
            expect(mockAvatarManager.releaseAvatar).not.toHaveBeenCalled();
        });

        it('should do nothing when player has not claimed any avatar', () => {
            // Arrange
            const playerAvatarMap = new Map<string, Map<string, Avatar>>();
            const roomMap = new Map<string, Avatar>();
            playerAvatarMap.set(mockRoomId, roomMap);
            (gateway as any).playerAvatarMap = playerAvatarMap;

            // Act
            (gateway as any).releasePlayerAvatar(mockRoomId, mockPlayerId);

            // Assert
            expect(mockAvatarManager.releaseAvatar).not.toHaveBeenCalled();
        });
    });

    describe('private method: claimAvatarForPlayer', () => {
        it('should claim avatar for player and return true when successful', () => {
            // Arrange
            jest.spyOn(gateway as any, 'ensureRoomMapExists').mockImplementation(() => {
                // do nothing
            });
            jest.spyOn(gateway as any, 'trackPlayerAvatar').mockImplementation(() => {
                // do nothing
            });
            jest.spyOn(mockAvatarManager, 'claimAvatar').mockReturnValue(true);

            // Act
            const result = (gateway as any).claimAvatarForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(true);
            expect((gateway as any).ensureRoomMapExists).toHaveBeenCalledWith(mockRoomId);
            expect(mockAvatarManager.claimAvatar).toHaveBeenCalledWith(mockRoomId, mockAvatar);
            expect((gateway as any).trackPlayerAvatar).toHaveBeenCalledWith(mockRoomId, mockPlayerId, mockAvatar);
        });

        it('should return false when avatar claim fails', () => {
            // Arrange
            jest.spyOn(gateway as any, 'ensureRoomMapExists').mockImplementation(() => {});
            jest.spyOn(gateway as any, 'trackPlayerAvatar').mockImplementation(() => {
                // do nothing
            });
            jest.spyOn(mockAvatarManager, 'claimAvatar').mockReturnValue(false);

            // Act
            const result = (gateway as any).claimAvatarForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
            expect((gateway as any).trackPlayerAvatar).not.toHaveBeenCalled();
        });
    });

    describe('private method: ensureRoomMapExists', () => {
        it('should create room map if it does not exist', () => {
            // Arrange
            (gateway as any).playerAvatarMap = new Map<string, Map<string, Avatar>>();

            // Act
            (gateway as any).ensureRoomMapExists(mockRoomId);

            // Assert
            expect((gateway as any).playerAvatarMap.has(mockRoomId)).toBe(true);
            expect((gateway as any).playerAvatarMap.get(mockRoomId)).toBeInstanceOf(Map);
        });

        it('should not create a new room map if it already exists', () => {
            // Arrange
            const playerAvatarMap = new Map<string, Map<string, Avatar>>();
            const existingRoomMap = new Map<string, Avatar>();
            playerAvatarMap.set(mockRoomId, existingRoomMap);
            (gateway as any).playerAvatarMap = playerAvatarMap;

            // Act
            (gateway as any).ensureRoomMapExists(mockRoomId);

            // Assert
            expect((gateway as any).playerAvatarMap.get(mockRoomId)).toBe(existingRoomMap);
        });
    });

    describe('private method: trackPlayerAvatar', () => {
        it('should track player avatar in the room map', () => {
            // Arrange
            const roomMap = new Map<string, Avatar>();
            (gateway as any).playerAvatarMap = new Map<string, Map<string, Avatar>>();
            (gateway as any).playerAvatarMap.set(mockRoomId, roomMap);

            // Act
            (gateway as any).trackPlayerAvatar(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(roomMap.get(mockPlayerId)).toBe(mockAvatar);
            expect(mockLogger.log).toHaveBeenCalled();
        });
    });
});
