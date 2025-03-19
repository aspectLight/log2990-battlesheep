/* eslint-disable max-lines */
import { RoomEventType } from '@app/modules/live-session/events/event-types';
import { CharacterCreationParams } from '@app/modules/live-session/interfaces/character.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { AvatarManagerService } from './avatar-manager.service';
import { NameManagerService } from './name-manager.service';
import { SessionFactoryService } from './session-factory.service';
import { SessionRegistryService } from './session-registry.service';
import { WaitingRoomService } from './waiting-room.service';

describe('WaitingRoomService', () => {
    let service: WaitingRoomService;
    let avatarManager: jest.Mocked<AvatarManagerService>;
    let nameManager: jest.Mocked<NameManagerService>;
    let sessionRegistry: jest.Mocked<SessionRegistryService>;
    let sessionFactory: jest.Mocked<SessionFactoryService>;
    let eventEmitter: jest.Mocked<EventEmitter2>;

    const mockGameLobby: GameLobby = {
        channelId: 'mock-channel-id',
        gameTemplateId: 'mock-game-template-id',
        hostId: 'host-id',
        players: [],
        maxPlayers: 4,
    };

    const mockBasicPlayer: BasicLobbyParticipant = {
        id: 'player-id',
    };

    const mockCompletePlayer: CompleteLobbyParticipant = {
        id: 'player-id',
        name: 'Player Name',
        avatar: Avatar.BlueArcher,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
            [Attribute.Health]: 100,
            [Attribute.Speed]: 8,
        },
    };

    const mockCharacterCreationParams: CharacterCreationParams = {
        playerId: 'player-id',
        name: 'Player Name',
        avatar: Avatar.BlueArcher,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
            [Attribute.Health]: 100,
            [Attribute.Speed]: 8,
        },
    };

    beforeEach(async () => {
        avatarManager = {
            getAvailableAvatars: jest.fn(),
            isAvatarAvailable: jest.fn(),
            claimAvatar: jest.fn(),
            releaseAvatar: jest.fn(),
            cleanupRoom: jest.fn(),
        } as unknown as jest.Mocked<AvatarManagerService>;

        nameManager = {
            isNameAvailable: jest.fn(),
            reserveName: jest.fn(),
            releaseName: jest.fn(),
            suggestUniqueName: jest.fn(),
            clearSessionNames: jest.fn(),
        } as unknown as jest.Mocked<NameManagerService>;

        sessionRegistry = {
            registerSession: jest.fn(),
            getSession: jest.fn(),
            deleteSession: jest.fn(),
            sessionExists: jest.fn(),
            getAllSessions: jest.fn(),
        } as unknown as jest.Mocked<SessionRegistryService>;

        sessionFactory = {
            createLobby: jest.fn(),
        } as unknown as jest.Mocked<SessionFactoryService>;

        eventEmitter = {
            emit: jest.fn(),
        } as unknown as jest.Mocked<EventEmitter2>;

        jest.spyOn(Logger.prototype, 'log');
        jest.spyOn(Logger.prototype, 'warn');
        jest.spyOn(Logger.prototype, 'error');

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WaitingRoomService,
                { provide: AvatarManagerService, useValue: avatarManager },
                { provide: NameManagerService, useValue: nameManager },
                { provide: SessionRegistryService, useValue: sessionRegistry },
                { provide: SessionFactoryService, useValue: sessionFactory },
                { provide: EventEmitter2, useValue: eventEmitter },
            ],
        }).compile();

        service = module.get<WaitingRoomService>(WaitingRoomService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('createLobby', () => {
        it('should create a lobby successfully', async () => {
            const mockLobbyParams = {
                gameTemplateId: 'game-template-id',
                participant: mockCompletePlayer,
            };

            sessionFactory.createLobby.mockResolvedValue(mockGameLobby);
            avatarManager.isAvatarAvailable.mockReturnValue(true);
            avatarManager.claimAvatar.mockReturnValue(true);
            nameManager.reserveName.mockReturnValue(true);

            const result = await service.createLobby(mockLobbyParams);

            expect(result).toEqual(mockGameLobby);
            expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockLobbyParams);
            expect(sessionRegistry.registerSession).toHaveBeenCalledWith(mockGameLobby.channelId, mockGameLobby);
            expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockGameLobby.channelId, mockCompletePlayer.avatar);
            expect(avatarManager.claimAvatar).toHaveBeenCalledWith(mockGameLobby.channelId, mockCompletePlayer.avatar);
            expect(nameManager.reserveName).toHaveBeenCalledWith(mockGameLobby.channelId, mockCompletePlayer.name);
        });

        it('should return null if avatar is not available', async () => {
            const mockLobbyParams = {
                gameTemplateId: 'game-template-id',
                participant: mockCompletePlayer,
            };

            sessionFactory.createLobby.mockResolvedValue(mockGameLobby);
            avatarManager.isAvatarAvailable.mockReturnValue(false);

            const result = await service.createLobby(mockLobbyParams);

            expect(result).toBeNull();
            expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockLobbyParams);
            expect(sessionRegistry.registerSession).toHaveBeenCalledWith(mockGameLobby.channelId, mockGameLobby);
            expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockGameLobby.channelId, mockCompletePlayer.avatar);
            expect(avatarManager.claimAvatar).not.toHaveBeenCalled();
            expect(nameManager.reserveName).not.toHaveBeenCalled();
        });

        it('should return null if an error occurs', async () => {
            const mockLobbyParams = {
                gameTemplateId: 'game-template-id',
                participant: mockCompletePlayer,
            };

            const error = new Error('Creation error');
            sessionFactory.createLobby.mockRejectedValue(error);

            const result = await service.createLobby(mockLobbyParams);

            expect(result).toBeNull();
            expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockLobbyParams);
            expect(sessionRegistry.registerSession).not.toHaveBeenCalled();
            expect(Logger.prototype.error).toHaveBeenCalledWith(expect.stringContaining('Failed to create lobby'));
        });
    });

    describe('addPlayer', () => {
        it('should add a player to the lobby', () => {
            const lobby = { ...mockGameLobby, players: [] };
            sessionRegistry.getSession.mockReturnValue(lobby);
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            const result = service.addPlayer('mock-channel-id', mockBasicPlayer);

            expect(result).toBe(true);
            expect(lobby.players).toContain(mockBasicPlayer);
            expect(Logger.prototype.log).toHaveBeenCalledWith(expect.stringContaining('Added player'));
        });

        it('should return false if lobby does not exist', () => {
            sessionRegistry.getSession.mockReturnValue(undefined);

            const result = service.addPlayer('mock-channel-id', mockBasicPlayer);

            expect(result).toBe(false);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('Cannot add player'));
        });

        it('should return false if lobby is at max capacity', () => {
            const lobby = {
                ...mockGameLobby,
                maxPlayers: 2,
                players: [mockCompletePlayer, mockCompletePlayer],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            const result = service.addPlayer('mock-channel-id', mockBasicPlayer);

            expect(result).toBe(false);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('Cannot add player'));
        });

        it('should return true if player is already in the lobby', () => {
            const lobby = {
                ...mockGameLobby,
                players: [mockBasicPlayer],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            const result = service.addPlayer('mock-channel-id', mockBasicPlayer);

            expect(result).toBe(true);
            expect(lobby.players.length).toBe(1);
            expect(Logger.prototype.log).toHaveBeenCalledWith(expect.stringContaining('already in lobby'));
        });

        it('should return false if player is in another lobby', () => {
            const lobby1 = {
                ...mockGameLobby,
                channelId: 'channel-1',
                players: [mockBasicPlayer],
            };
            const lobby2 = {
                ...mockGameLobby,
                channelId: 'channel-2',
                players: [],
            };

            sessionRegistry.getSession.mockReturnValue(lobby2);
            sessionRegistry.getAllSessions.mockReturnValue([lobby1, lobby2]);

            const result = service.addPlayer('channel-2', mockBasicPlayer);

            expect(result).toBe(false);
            expect(lobby2.players).not.toContain(mockBasicPlayer);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('already in lobby'));
        });

        it('should auto-lock the lobby when max completed players is reached', () => {
            const lobby = { ...mockGameLobby, players: [], maxPlayers: 2, isLocked: false };
            sessionRegistry.getSession.mockReturnValue(lobby);
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Add first complete player
            const firstPlayer = { ...mockCompletePlayer, id: 'player1' };
            const result1 = service.addPlayer(lobby.channelId, firstPlayer);
            expect(result1).toBe(true);
            expect(lobby.isLocked).toBe(false);

            // Add second complete player
            const secondPlayer = { ...mockCompletePlayer, id: 'player2' };
            const result = service.addPlayer(lobby.channelId, secondPlayer);

            expect(result).toBe(true);
            expect(lobby.isLocked).toBe(true);
            expect(eventEmitter.emit).toHaveBeenCalledWith(
                RoomEventType.RoomLockChanged,
                expect.objectContaining({
                    channelId: lobby.channelId,
                    isLocked: true,
                }),
            );
        });
    });

    describe('completeCharacterCreation', () => {
        it('should complete character creation successfully', () => {
            const lobby = { ...mockGameLobby, players: [mockBasicPlayer] };
            sessionRegistry.getSession.mockReturnValue(lobby);
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);
            avatarManager.isAvatarAvailable.mockReturnValue(true);
            avatarManager.claimAvatar.mockReturnValue(true);
            nameManager.suggestUniqueName.mockReturnValue(mockCharacterCreationParams.name);
            nameManager.reserveName.mockReturnValue(true);

            const result = service.completeCharacterCreation(mockCharacterCreationParams);

            expect(result).toBe(true);
            expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(lobby.channelId, mockCharacterCreationParams.avatar);
            expect(avatarManager.claimAvatar).toHaveBeenCalledWith(lobby.channelId, mockCharacterCreationParams.avatar);
            expect(nameManager.reserveName).toHaveBeenCalledWith(lobby.channelId, mockCharacterCreationParams.name);
            expect(lobby.players[0]).toEqual({
                id: mockCharacterCreationParams.playerId,
                name: mockCharacterCreationParams.name,
                avatar: mockCharacterCreationParams.avatar,
                attributeModifier: mockCharacterCreationParams.attributeModifier,
                attributes: mockCharacterCreationParams.attributes,
            });
        });

        it('should return false if player is not in any lobby', () => {
            sessionRegistry.getAllSessions.mockReturnValue([]);

            const result = service.completeCharacterCreation(mockCharacterCreationParams);

            expect(result).toBe(false);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('Cannot complete character creation: player'));
        });

        it('should return false if avatar is not available', () => {
            const testParams = {
                playerId: mockBasicPlayer.id,
                avatar: Avatar.BlueArcher,
                name: 'test-name',
                attributeModifier: Attribute.Attack,
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Speed]: 10,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 10,
                },
            };

            const lobby = { ...mockGameLobby, players: [mockBasicPlayer] };
            avatarManager.isAvatarAvailable.mockReturnValue(false);
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            const result = service.completeCharacterCreation(testParams);

            expect(result).toBe(false);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('Avatar blue-archer is not available'));
        });

        it('should return false if name is not available', () => {
            const lobby = {
                ...mockGameLobby,
                players: [mockBasicPlayer],
            };
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);
            avatarManager.isAvatarAvailable.mockReturnValue(true);
            nameManager.isNameAvailable.mockReturnValue(false);
            nameManager.suggestUniqueName.mockReturnValue(mockCharacterCreationParams.name);
            nameManager.reserveName.mockReturnValue(false);

            const result = service.completeCharacterCreation(mockCharacterCreationParams);

            expect(result).toBe(false);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('Failed to reserve name'));
        });
    });

    describe('removePlayer', () => {
        it('should remove a player from the lobby', () => {
            const lobby = {
                ...mockGameLobby,
                players: [mockCompletePlayer],
            };
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            const result = service.removePlayer(mockCompletePlayer);

            expect(result).toBe(true);
            expect(lobby.players).not.toContain(mockCompletePlayer);
        });

        it('should delete the lobby if it becomes empty', () => {
            const lobby = {
                ...mockGameLobby,
                players: [mockCompletePlayer],
            };
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            const result = service.removePlayer(mockCompletePlayer);

            expect(result).toBe(true);
            expect(sessionRegistry.deleteSession).toHaveBeenCalledWith(lobby.channelId);
            expect(Logger.prototype.log).toHaveBeenCalledWith(expect.stringContaining('Deleted empty lobby'));
        });

        it('should disband the lobby if the host leaves', () => {
            const hostPlayer = { id: 'host-id' };
            const lobby = {
                ...mockGameLobby,
                players: [hostPlayer, mockCompletePlayer],
            };
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            const result = service.removePlayer(hostPlayer);

            expect(result).toBe(true);
            expect(sessionRegistry.deleteSession).toHaveBeenCalledWith(lobby.channelId);
            expect(avatarManager.releaseAvatar).toHaveBeenCalledWith(lobby.channelId, mockCompletePlayer.avatar);
            expect(nameManager.releaseName).toHaveBeenCalledWith(lobby.channelId, mockCompletePlayer.name);
            expect(Logger.prototype.log).toHaveBeenCalledWith(expect.stringContaining('Host host-id is leaving lobby'));
        });

        it('should return false if player is not in any lobby', () => {
            sessionRegistry.getAllSessions.mockReturnValue([]);

            const result = service.removePlayer(mockCompletePlayer);

            expect(result).toBe(false);
            expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('Cannot remove player'));
        });
    });

    describe('getPlayerLobby', () => {
        it('should return the lobby that the player is in', () => {
            const lobby = {
                ...mockGameLobby,
                players: [mockCompletePlayer],
            };
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            const result = service.getPlayerLobby(mockCompletePlayer);

            expect(result).toEqual(lobby);
        });

        it('should return null if player is not in any lobby', () => {
            sessionRegistry.getAllSessions.mockReturnValue([]);

            const result = service.getPlayerLobby(mockCompletePlayer);

            expect(result).toBeNull();
        });
    });

    describe('getAvailableAvatars', () => {
        it('should return available avatars for a room', () => {
            const availableAvatars = [Avatar.BlueArcher, Avatar.RedWarrior];
            avatarManager.getAvailableAvatars.mockReturnValue(availableAvatars);

            const result = service.getAvailableAvatars('mock-channel-id');

            expect(result).toEqual(availableAvatars);
            expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith('mock-channel-id');
        });
    });

    describe('lockLobby', () => {
        it('should lock a lobby and emit event', () => {
            const lobby = {
                ...mockGameLobby,
                isLocked: false,
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            const result = service.lockLobby('mock-channel-id');

            expect(result).toBe(true);
            expect(lobby.isLocked).toBe(true);
            expect(eventEmitter.emit).toHaveBeenCalledWith(
                RoomEventType.RoomLockChanged,
                expect.objectContaining({
                    type: RoomEventType.RoomLockChanged,
                    channelId: 'mock-channel-id',
                    isLocked: true,
                }),
            );
        });

        it('should return false if lobby does not exist', () => {
            sessionRegistry.getSession.mockReturnValue(undefined);

            const result = service.lockLobby('mock-channel-id');

            expect(result).toBe(false);
        });

        it('should return true but not emit event if lobby is already locked', () => {
            const lobby = {
                ...mockGameLobby,
                isLocked: true,
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            const result = service.lockLobby('mock-channel-id');

            expect(result).toBe(true);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });
    });

    describe('unlockLobby', () => {
        it('should unlock a lobby and emit event if previously locked', () => {
            const lobby = {
                ...mockGameLobby,
                isLocked: true,
                players: [mockCompletePlayer],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            const result = service.unlockLobby('mock-channel-id');

            expect(result).toBe(true);
            expect(lobby.isLocked).toBe(false);
            expect(eventEmitter.emit).toHaveBeenCalledWith(
                RoomEventType.RoomLockChanged,
                expect.objectContaining({
                    type: RoomEventType.RoomLockChanged,
                    channelId: 'mock-channel-id',
                    isLocked: false,
                }),
            );
        });

        it('should return false if lobby does not exist', () => {
            sessionRegistry.getSession.mockReturnValue(undefined);

            const result = service.unlockLobby('mock-channel-id');

            expect(result).toBe(false);
        });

        it('should return true but not emit event if lobby is already unlocked', () => {
            const lobby = {
                ...mockGameLobby,
                isLocked: false,
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            const result = service.unlockLobby('mock-channel-id');

            expect(result).toBe(true);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });

        it('should return false if lobby is at max players', () => {
            const lobby = {
                ...mockGameLobby,
                maxPlayers: 2,
                isLocked: true,
                players: [mockCompletePlayer, mockCompletePlayer],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            const result = service.unlockLobby('mock-channel-id');

            expect(result).toBe(false);
            expect(lobby.isLocked).toBe(true);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });
    });

    describe('isLobbyLocked', () => {
        it('should return true if lobby is locked', () => {
            const lobby = {
                ...mockGameLobby,
                isLocked: true,
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            const result = service.isLobbyLocked('mock-channel-id');

            expect(result).toBe(true);
        });

        it('should return false if lobby is not locked', () => {
            const lobby = {
                ...mockGameLobby,
                isLocked: false,
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            const result = service.isLobbyLocked('mock-channel-id');

            expect(result).toBe(false);
        });

        it('should return false if lobby does not exist', () => {
            sessionRegistry.getSession.mockReturnValue(undefined);

            const result = service.isLobbyLocked('mock-channel-id');

            expect(result).toBe(false);
        });
    });
});
