import { RoomEventType } from '@app/modules/live-session/events/event-types';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';

import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager/avatar-manager.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { NameManagerService } from '@app/modules/live-session/services/name-manager/name-manager.service';
import { SessionFactoryService } from '@app/modules/live-session/services/session-factory/session-factory.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { LobbyManagementService } from './lobby-management.service';

describe('LobbyManagementService', () => {
    let service: LobbyManagementService;
    let avatarManager: jest.Mocked<AvatarManagerService>;
    let nameManager: jest.Mocked<NameManagerService>;
    let sessionRegistry: jest.Mocked<SessionRegistryService>;
    let sessionFactory: jest.Mocked<SessionFactoryService>;
    let eventBus: jest.Mocked<EventBusService>;

    const mockChannelId = 'test-channel-123';
    const mockGameTemplateId = 'template-456';
    const mockPlayerId = 'player-789';
    const mockPlayerName = 'TestPlayer';
    const mockAvatar = Avatar.BlueArcher;

    const mockAttributes = {
        [Attribute.Health]: 10,
        [Attribute.Speed]: 10,
        [Attribute.Attack]: 10,
        [Attribute.Defense]: 10,
    };

    const mockCreationParams: LobbyCreationParams = {
        gameTemplateId: mockGameTemplateId,
        participant: {
            id: mockPlayerId,
            name: mockPlayerName,
            avatar: mockAvatar,
            attributeModifier: Attribute.Attack,
            attributes: mockAttributes,
        },
    };

    const mockLobby: GameLobby = {
        channelId: mockChannelId,
        gameTemplateId: mockGameTemplateId,
        hostId: mockPlayerId,
        players: [
            {
                id: mockPlayerId,
                name: mockPlayerName,
                avatar: mockAvatar,
                attributeModifier: Attribute.Attack,
                attributes: mockAttributes,
            },
        ],
        maxPlayers: 4,
        isInLiveMode: false,
    };

    beforeEach(async () => {
        // Create mocks
        avatarManager = {
            getAvailableAvatars: jest.fn(),
            isAvatarAvailable: jest.fn(),
            claimAvatar: jest.fn(),
        } as unknown as jest.Mocked<AvatarManagerService>;

        nameManager = {
            reserveName: jest.fn(),
        } as unknown as jest.Mocked<NameManagerService>;

        sessionRegistry = {
            registerSession: jest.fn(),
            getSession: jest.fn(),
        } as unknown as jest.Mocked<SessionRegistryService>;

        sessionFactory = {
            createLobby: jest.fn(),
        } as unknown as jest.Mocked<SessionFactoryService>;

        eventBus = {
            emit: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                LobbyManagementService,
                { provide: AvatarManagerService, useValue: avatarManager },
                { provide: NameManagerService, useValue: nameManager },
                { provide: SessionRegistryService, useValue: sessionRegistry },
                { provide: SessionFactoryService, useValue: sessionFactory },
                { provide: EventBusService, useValue: eventBus },
            ],
        }).compile();

        service = module.get<LobbyManagementService>(LobbyManagementService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createLobby', () => {
        it('should create a lobby successfully', async () => {
            sessionFactory.createLobby.mockResolvedValue(mockLobby);
            avatarManager.isAvatarAvailable.mockReturnValue(true);

            const result = await service.createLobby(mockCreationParams);

            expect(result).toEqual(mockLobby);
            expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockCreationParams);
            expect(sessionRegistry.registerSession).toHaveBeenCalledWith(mockChannelId, mockLobby);
            expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockChannelId, mockAvatar);
            expect(avatarManager.claimAvatar).toHaveBeenCalledWith(mockChannelId, mockAvatar);
            expect(nameManager.reserveName).toHaveBeenCalledWith(mockChannelId, mockPlayerName);
        });

        it('should return null when avatar is not available', async () => {
            sessionFactory.createLobby.mockResolvedValue(mockLobby);
            avatarManager.isAvatarAvailable.mockReturnValue(false);

            const result = await service.createLobby(mockCreationParams);

            expect(result).toBeNull();
            expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockCreationParams);
            expect(sessionRegistry.registerSession).toHaveBeenCalledWith(mockChannelId, mockLobby);
            expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockChannelId, mockAvatar);
            expect(avatarManager.claimAvatar).not.toHaveBeenCalled();
            expect(nameManager.reserveName).not.toHaveBeenCalled();
        });

        it('should return null when an error occurs', async () => {
            sessionFactory.createLobby.mockRejectedValue(new Error('Creation error'));

            const result = await service.createLobby(mockCreationParams);

            expect(result).toBeNull();
            expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockCreationParams);
            expect(sessionRegistry.registerSession).not.toHaveBeenCalled();
        });
    });

    describe('getAvailableAvatars', () => {
        it('should return available avatars for a channel', () => {
            const mockAvatars = [Avatar.BlueArcher, Avatar.RedWarrior];
            avatarManager.getAvailableAvatars.mockReturnValue(mockAvatars);

            const result = service.getAvailableAvatars(mockChannelId);

            expect(result).toEqual(mockAvatars);
            expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('lockLobby', () => {
        it('should lock a lobby successfully', () => {
            const mockSession = { ...mockLobby, isLocked: false };
            sessionRegistry.getSession.mockReturnValue(mockSession);

            const result = service.lockLobby(mockChannelId);

            expect(result).toBe(true);
            expect(mockSession.isLocked).toBe(true);
            expect(eventBus.emit).toHaveBeenCalledWith(RoomEventType.RoomLockChanged, {
                channelId: mockChannelId,
                isLocked: true,
            });
        });

        it('should not emit event if lobby was already locked', () => {
            const mockSession = { ...mockLobby, isLocked: true };
            sessionRegistry.getSession.mockReturnValue(mockSession);

            const result = service.lockLobby(mockChannelId);

            expect(result).toBe(true);
            expect(mockSession.isLocked).toBe(true);
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should return false when session does not exist', () => {
            sessionRegistry.getSession.mockReturnValue(null);

            const result = service.lockLobby(mockChannelId);

            expect(result).toBe(false);
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should return false when an error occurs', () => {
            sessionRegistry.getSession.mockImplementation(() => {
                throw new Error('Unexpected error');
            });

            const result = service.lockLobby(mockChannelId);

            expect(result).toBe(false);
            expect(eventBus.emit).not.toHaveBeenCalled();
        });
    });

    describe('unlockLobby', () => {
        it('should unlock a lobby successfully', () => {
            const mockLobbyWithCompletedPlayers = {
                ...mockLobby,
                isLocked: true,
                players: [
                    {
                        id: mockPlayerId,
                        name: mockPlayerName,
                        avatar: mockAvatar,
                        attributeModifier: Attribute.Attack,
                        attributes: mockAttributes,
                    },
                ],
                maxPlayers: 2,
            };
            sessionRegistry.getSession.mockReturnValue(mockLobbyWithCompletedPlayers);

            const result = service.unlockLobby(mockChannelId);

            expect(result).toBe(true);
            expect(mockLobbyWithCompletedPlayers.isLocked).toBe(false);
            expect(eventBus.emit).toHaveBeenCalledWith(RoomEventType.RoomLockChanged, {
                channelId: mockChannelId,
                isLocked: false,
            });
        });

        it('should not emit event if lobby was already unlocked', () => {
            const mockSession = { ...mockLobby, isLocked: false };
            sessionRegistry.getSession.mockReturnValue(mockSession);

            const result = service.unlockLobby(mockChannelId);

            expect(result).toBe(true);
            expect(mockSession.isLocked).toBe(false);
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should return false when session does not exist', () => {
            sessionRegistry.getSession.mockReturnValue(null);

            const result = service.unlockLobby(mockChannelId);

            expect(result).toBe(false);
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should return false when lobby is full of completed players', () => {
            const mockFullLobby = {
                ...mockLobby,
                isLocked: true,
                players: [
                    {
                        id: mockPlayerId,
                        name: mockPlayerName,
                        avatar: mockAvatar,
                        attributeModifier: Attribute.Attack,
                        attributes: mockAttributes,
                    },
                    {
                        id: 'player-2',
                        name: 'Player 2',
                        avatar: Avatar.RedWarrior,
                        attributeModifier: Attribute.Defense,
                        attributes: mockAttributes,
                    },
                ],
                maxPlayers: 2,
            };
            sessionRegistry.getSession.mockReturnValue(mockFullLobby);

            const result = service.unlockLobby(mockChannelId);

            expect(result).toBe(false);
            expect(mockFullLobby.isLocked).toBe(true);
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should return false when an error occurs', () => {
            sessionRegistry.getSession.mockImplementation(() => {
                throw new Error('Unexpected error');
            });

            const result = service.unlockLobby(mockChannelId);

            expect(result).toBe(false);
            expect(eventBus.emit).not.toHaveBeenCalled();
        });
    });

    describe('isLobbyLocked', () => {
        it('should return true when lobby is locked', () => {
            const mockSession = { ...mockLobby, isLocked: true };
            sessionRegistry.getSession.mockReturnValue(mockSession);

            const result = service.isLobbyLocked(mockChannelId);

            expect(result).toBe(true);
        });

        it('should return false when lobby is not locked', () => {
            const mockSession = { ...mockLobby, isLocked: false };
            sessionRegistry.getSession.mockReturnValue(mockSession);

            const result = service.isLobbyLocked(mockChannelId);

            expect(result).toBe(false);
        });

        it('should return false when session does not exist', () => {
            sessionRegistry.getSession.mockReturnValue(null);

            const result = service.isLobbyLocked(mockChannelId);

            expect(result).toBe(false);
        });

        it('should return false when an error occurs', () => {
            sessionRegistry.getSession.mockImplementation(() => {
                throw new Error('Unexpected error');
            });

            const result = service.isLobbyLocked(mockChannelId);

            expect(result).toBe(false);
        });
    });

    describe('emitRoomLockChanged', () => {
        it('should emit room lock changed event', () => {
            service.emitRoomLockChanged(mockChannelId, true);

            expect(eventBus.emit).toHaveBeenCalledWith(RoomEventType.RoomLockChanged, {
                channelId: mockChannelId,
                isLocked: true,
            });
        });
    });

    describe('admin/test', () => {
        it('should perform a smoke test of the service', async () => {
            // Setup
            sessionFactory.createLobby.mockResolvedValue(mockLobby);
            avatarManager.isAvatarAvailable.mockReturnValue(true);
            avatarManager.getAvailableAvatars.mockReturnValue([Avatar.BlueArcher, Avatar.RedWarrior]);
            const unlockableLobby = { ...mockLobby, isLocked: true };
            sessionRegistry.getSession.mockReturnValue(unlockableLobby);

            // Test creating a lobby
            const createdLobby = await service.createLobby(mockCreationParams);
            expect(createdLobby).toEqual(mockLobby);

            // Test getting available avatars
            const avatars = service.getAvailableAvatars(mockChannelId);
            expect(avatars).toHaveLength(2);

            // Test locking and unlocking
            const lockResult = service.lockLobby(mockChannelId);
            expect(lockResult).toBe(true);

            const unlockResult = service.unlockLobby(mockChannelId);
            expect(unlockResult).toBe(true);

            // Test checking lock status
            const isLocked = service.isLobbyLocked(mockChannelId);
            expect(isLocked).toBe(false);
        });
    });
});
