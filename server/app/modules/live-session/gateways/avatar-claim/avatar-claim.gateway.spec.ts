/* eslint-disable @typescript-eslint/no-explicit-any */
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager/avatar-manager.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { ClaimAvatarRequestDto, RoomFailureReason, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { AvatarClaimGateway } from './avatar-claim.gateway';

describe('AvatarClaimGateway', () => {
    let gateway: AvatarClaimGateway;
    let sessionRegistry: SessionRegistryService;
    let avatarManager: AvatarManagerService;
    let mockServer: Server;

    // Mock data
    const mockRoomId = 'room123';
    const mockPlayerId = 'player123';
    const mockAvatar = Avatar.BluePawn;
    const mockSocket = {
        id: mockPlayerId,
    } as Socket;

    const mockLobby: Partial<GameLobby> = {
        channelId: mockRoomId,
        hostId: 'host123',
        players: [{ id: mockPlayerId }, { id: 'player456' }],
        isLocked: false,
        maxPlayers: 4,
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AvatarClaimGateway,
                {
                    provide: SessionRegistryService,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: AvatarManagerService,
                    useValue: {
                        getAvailableAvatars: jest.fn(),
                        isAvatarAvailable: jest.fn(),
                        claimAvatar: jest.fn(),
                        releaseAvatar: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<AvatarClaimGateway>(AvatarClaimGateway);
        sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
        avatarManager = module.get<AvatarManagerService>(AvatarManagerService);

        // Mock server
        mockServer = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Use reflection to set private properties
        Object.defineProperty(gateway, 'server', { value: mockServer });
        Object.defineProperty(gateway, 'playerAvatarMap', { value: new Map() });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('handleClaimAvatar', () => {
        const mockRequest: ClaimAvatarRequestDto = {
            roomId: mockRoomId,
            playerAvatar: mockAvatar,
        };

        it('should successfully claim an available avatar', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);
            jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(true);
            jest.spyOn(avatarManager, 'claimAvatar').mockReturnValue(true);
            jest.spyOn(avatarManager, 'getAvailableAvatars').mockReturnValue([Avatar.RedPawn, Avatar.BluePawn]);

            const broadcastUpdatesSpy = jest.spyOn(gateway as any, 'broadcastUpdates');

            // Act
            const result = gateway.handleClaimAvatar(mockSocket, mockRequest);

            // Assert
            expect(result).toEqual({ success: true });
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockRoomId, mockAvatar);
            expect(avatarManager.claimAvatar).toHaveBeenCalledWith(mockRoomId, mockAvatar);
            expect(broadcastUpdatesSpy).toHaveBeenCalledWith(mockRoomId);
        });

        it('should return failure if room does not exist', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            const result = gateway.handleClaimAvatar(mockSocket, mockRequest);

            // Assert
            expect(result).toEqual({
                success: false,
                reason: RoomFailureReason.RoomNotFound,
            });
            expect(avatarManager.claimAvatar).not.toHaveBeenCalled();
        });

        it('should return failure if avatar is not available', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);
            jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(false);
            jest.spyOn(gateway as any, 'isAvatarClaimedByPlayer').mockReturnValue(false);

            // Act
            const result = gateway.handleClaimAvatar(mockSocket, mockRequest);

            // Assert
            expect(result).toEqual({
                success: false,
                reason: RoomFailureReason.AvatarAlreadyClaimed,
            });
            expect(avatarManager.claimAvatar).not.toHaveBeenCalled();
        });

        it('should allow reclaiming the same avatar by the same player', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);
            jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(false);
            jest.spyOn(gateway as any, 'isAvatarClaimedByPlayer').mockReturnValue(true);
            jest.spyOn(avatarManager, 'claimAvatar').mockReturnValue(true);

            // Act
            const result = gateway.handleClaimAvatar(mockSocket, mockRequest);

            // Assert
            expect(result).toEqual({ success: true });
        });

        it('should return server error if avatar claiming fails', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);
            jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(true);
            jest.spyOn(avatarManager, 'claimAvatar').mockReturnValue(false);

            // Act
            const result = gateway.handleClaimAvatar(mockSocket, mockRequest);

            // Assert
            expect(result).toEqual({
                success: false,
                reason: RoomFailureReason.ServerError,
            });
        });
    });

    describe('broadcastAvailableAvatars', () => {
        it('should broadcast available avatars to the room', () => {
            // Arrange
            const availableAvatars = [Avatar.RedPawn, Avatar.BluePawn];
            jest.spyOn(avatarManager, 'getAvailableAvatars').mockReturnValue(availableAvatars);

            // Act
            (gateway as any).broadcastAvailableAvatars(mockRoomId);

            // Assert
            expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to(mockRoomId).emit).toHaveBeenCalledWith(WaitingRoomEvent.AvailableCharactersChanged, {
                roomId: mockRoomId,
                avatars: availableAvatars,
            });
        });
    });

    describe('broadcastAvatarClaimCount', () => {
        it('should broadcast avatar claim count to the room', () => {
            // Arrange
            const availableAvatars = [Avatar.RedPawn, Avatar.BluePawn];
            jest.spyOn(avatarManager, 'getAvailableAvatars').mockReturnValue(availableAvatars);

            // Act
            (gateway as any).broadcastAvatarClaimCount(mockRoomId);

            // Assert
            expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to(mockRoomId).emit).toHaveBeenCalledWith(WaitingRoomEvent.AvatarClaimCountChanged, {
                roomId: mockRoomId,
                avatars: availableAvatars,
            });
        });
    });

    describe('isAvatarAvailableForPlayer', () => {
        it('should return true if avatar is available', () => {
            // Arrange
            jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(true);
            jest.spyOn(gateway as any, 'isAvatarClaimedByPlayer').mockReturnValue(false);

            // Act
            const result = (gateway as any).isAvatarAvailableForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(true);
            expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockRoomId, mockAvatar);
        });

        it('should return true if avatar is already claimed by the player', () => {
            // Arrange
            jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(false);
            jest.spyOn(gateway as any, 'isAvatarClaimedByPlayer').mockReturnValue(true);

            // Act
            const result = (gateway as any).isAvatarAvailableForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(true);
            expect(gateway['isAvatarClaimedByPlayer']).toHaveBeenCalledWith(mockRoomId, mockPlayerId, mockAvatar);
        });

        it('should return false if avatar is neither available nor claimed by player', () => {
            // Arrange
            jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(false);
            jest.spyOn(gateway as any, 'isAvatarClaimedByPlayer').mockReturnValue(false);

            // Act
            const result = (gateway as any).isAvatarAvailableForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('isAvatarClaimedByPlayer', () => {
        it('should return true if avatar is claimed by the player', () => {
            // Arrange
            const roomMap = new Map<string, Avatar>();
            roomMap.set(mockPlayerId, mockAvatar);
            gateway['playerAvatarMap'].set(mockRoomId, roomMap);

            // Act
            const result = (gateway as any).isAvatarClaimedByPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false if room map does not exist', () => {
            // Act
            const result = (gateway as any).isAvatarClaimedByPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if player has claimed a different avatar', () => {
            // Arrange
            const roomMap = new Map<string, Avatar>();
            roomMap.set(mockPlayerId, Avatar.RedPawn);
            gateway['playerAvatarMap'].set(mockRoomId, roomMap);

            // Act
            const result = (gateway as any).isAvatarClaimedByPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if player has not claimed any avatar', () => {
            // Arrange
            const roomMap = new Map<string, Avatar>();
            roomMap.set('otherPlayer', mockAvatar);
            gateway['playerAvatarMap'].set(mockRoomId, roomMap);

            // Act
            const result = (gateway as any).isAvatarClaimedByPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('releasePlayerAvatar', () => {
        it('should release player avatar if it exists', () => {
            // Arrange
            const roomMap = new Map<string, Avatar>();
            roomMap.set(mockPlayerId, mockAvatar);
            gateway['playerAvatarMap'].set(mockRoomId, roomMap);

            // Act
            (gateway as any).releasePlayerAvatar(mockRoomId, mockPlayerId);

            // Assert
            expect(avatarManager.releaseAvatar).toHaveBeenCalledWith(mockRoomId, mockAvatar);
            expect(roomMap.has(mockPlayerId)).toBe(false);
        });

        it('should do nothing if room map does not exist', () => {
            // Act
            (gateway as any).releasePlayerAvatar(mockRoomId, mockPlayerId);

            // Assert
            expect(avatarManager.releaseAvatar).not.toHaveBeenCalled();
        });

        it('should do nothing if player has not claimed an avatar', () => {
            // Arrange
            const roomMap = new Map<string, Avatar>();
            roomMap.set('otherPlayer', mockAvatar);
            gateway['playerAvatarMap'].set(mockRoomId, roomMap);

            // Act
            (gateway as any).releasePlayerAvatar(mockRoomId, mockPlayerId);

            // Assert
            expect(avatarManager.releaseAvatar).not.toHaveBeenCalled();
            expect(roomMap.has('otherPlayer')).toBe(true);
        });
    });

    describe('claimAvatarForPlayer', () => {
        it('should claim avatar for player if available', () => {
            // Arrange
            jest.spyOn(avatarManager, 'claimAvatar').mockReturnValue(true);

            // Act
            const result = (gateway as any).claimAvatarForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(true);
            expect(avatarManager.claimAvatar).toHaveBeenCalledWith(mockRoomId, mockAvatar);

            // Verify player avatar was tracked
            const roomMap = gateway['playerAvatarMap'].get(mockRoomId);
            expect(roomMap.get(mockPlayerId)).toBe(mockAvatar);
        });

        it('should return false if avatar claiming fails', () => {
            // Arrange
            jest.spyOn(avatarManager, 'claimAvatar').mockReturnValue(false);

            // Act
            const result = (gateway as any).claimAvatarForPlayer(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
            expect(avatarManager.claimAvatar).toHaveBeenCalledWith(mockRoomId, mockAvatar);

            // Verify player avatar was not tracked
            const roomMap = gateway['playerAvatarMap'].get(mockRoomId);
            expect(roomMap.has(mockPlayerId)).toBe(false);
        });
    });

    describe('ensureRoomMapExists', () => {
        it('should create room map if it does not exist', () => {
            // Act
            (gateway as any).ensureRoomMapExists(mockRoomId);

            // Assert
            expect(gateway['playerAvatarMap'].has(mockRoomId)).toBe(true);
            expect(gateway['playerAvatarMap'].get(mockRoomId)).toBeInstanceOf(Map);
        });

        it('should not recreate room map if it already exists', () => {
            // Arrange
            const existingMap = new Map<string, Avatar>();
            existingMap.set(mockPlayerId, mockAvatar);
            gateway['playerAvatarMap'].set(mockRoomId, existingMap);

            // Act
            (gateway as any).ensureRoomMapExists(mockRoomId);

            // Assert
            expect(gateway['playerAvatarMap'].get(mockRoomId)).toBe(existingMap);
            expect(gateway['playerAvatarMap'].get(mockRoomId).get(mockPlayerId)).toBe(mockAvatar);
        });
    });

    describe('trackPlayerAvatar', () => {
        it('should track player avatar in room map', () => {
            // Arrange
            const roomMap = new Map<string, Avatar>();
            gateway['playerAvatarMap'].set(mockRoomId, roomMap);

            // Act
            (gateway as any).trackPlayerAvatar(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(roomMap.get(mockPlayerId)).toBe(mockAvatar);
        });
    });

    describe('validateRoomAndAvatar', () => {
        it('should return valid result for existing room and available avatar', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);
            jest.spyOn(gateway as any, 'isAvatarAvailableForPlayer').mockReturnValue(true);

            // Act
            const result = (gateway as any).validateRoomAndAvatar(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toEqual({ isValid: true });
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(gateway['isAvatarAvailableForPlayer']).toHaveBeenCalledWith(mockRoomId, mockPlayerId, mockAvatar);
        });

        it('should return room not found result if room does not exist', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            const result = (gateway as any).validateRoomAndAvatar(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toEqual({
                isValid: false,
                reason: RoomFailureReason.RoomNotFound,
            });
        });

        it('should return avatar already claimed result if avatar is not available', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as any);
            jest.spyOn(gateway as any, 'isAvatarAvailableForPlayer').mockReturnValue(false);

            // Act
            const result = (gateway as any).validateRoomAndAvatar(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toEqual({
                isValid: false,
                reason: RoomFailureReason.AvatarAlreadyClaimed,
            });
        });
    });

    describe('processAvatarClaim', () => {
        it('should release previous avatar and claim new one', () => {
            // Arrange
            const releasePlayerAvatarSpy = jest.spyOn(gateway as any, 'releasePlayerAvatar');
            const claimAvatarForPlayerSpy = jest.spyOn(gateway as any, 'claimAvatarForPlayer').mockReturnValue(true);

            // Act
            const result = (gateway as any).processAvatarClaim(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(true);
            expect(releasePlayerAvatarSpy).toHaveBeenCalledWith(mockRoomId, mockPlayerId);
            expect(claimAvatarForPlayerSpy).toHaveBeenCalledWith(mockRoomId, mockPlayerId, mockAvatar);
        });

        it('should return false if claiming fails', () => {
            // Arrange
            const releasePlayerAvatarSpy = jest.spyOn(gateway as any, 'releasePlayerAvatar');
            const claimAvatarForPlayerSpy = jest.spyOn(gateway as any, 'claimAvatarForPlayer').mockReturnValue(false);

            // Act
            const result = (gateway as any).processAvatarClaim(mockRoomId, mockPlayerId, mockAvatar);

            // Assert
            expect(result).toBe(false);
            expect(releasePlayerAvatarSpy).toHaveBeenCalledWith(mockRoomId, mockPlayerId);
            expect(claimAvatarForPlayerSpy).toHaveBeenCalledWith(mockRoomId, mockPlayerId, mockAvatar);
        });
    });

    describe('broadcastUpdates', () => {
        it('should broadcast avatars and claim count', () => {
            // Arrange
            const broadcastAvailableAvatarsSpy = jest.spyOn(gateway as any, 'broadcastAvailableAvatars');
            const broadcastAvatarClaimCountSpy = jest.spyOn(gateway as any, 'broadcastAvatarClaimCount');

            // Act
            (gateway as any).broadcastUpdates(mockRoomId);

            // Assert
            expect(broadcastAvailableAvatarsSpy).toHaveBeenCalledWith(mockRoomId);
            expect(broadcastAvatarClaimCountSpy).toHaveBeenCalledWith(mockRoomId);
        });
    });
});
