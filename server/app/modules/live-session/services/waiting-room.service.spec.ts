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
    let loggerSpy: jest.SpyInstance;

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
        // Create mock implementations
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

        // Mock the Logger class
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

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
            // Arrange
            const mockLobbyParams = {
                gameTemplateId: 'game-template-id',
                participant: mockCompletePlayer,
            };

            sessionFactory.createLobby.mockResolvedValue(mockGameLobby);
            avatarManager.isAvatarAvailable.mockReturnValue(true);
            avatarManager.claimAvatar.mockReturnValue(true);
            nameManager.reserveName.mockReturnValue(true);

            // Act
            const result = await service.createLobby(mockLobbyParams);

            // Assert
            expect(result).toEqual(mockGameLobby);
            expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockLobbyParams);
            expect(sessionRegistry.registerSession).toHaveBeenCalledWith(mockGameLobby.channelId, mockGameLobby);
            expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockGameLobby.channelId, mockCompletePlayer.avatar);
            expect(avatarManager.claimAvatar).toHaveBeenCalledWith(mockGameLobby.channelId, mockCompletePlayer.avatar);
            expect(nameManager.reserveName).toHaveBeenCalledWith(mockGameLobby.channelId, mockCompletePlayer.name);
        });

        it('should return null if avatar is not available', async () => {
            // Arrange
            const mockLobbyParams = {
                gameTemplateId: 'game-template-id',
                participant: mockCompletePlayer,
            };

            sessionFactory.createLobby.mockResolvedValue(mockGameLobby);
            avatarManager.isAvatarAvailable.mockReturnValue(false);

            // Act
            const result = await service.createLobby(mockLobbyParams);

            // Assert
            expect(result).toBeNull();
            expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockLobbyParams);
            expect(sessionRegistry.registerSession).toHaveBeenCalledWith(mockGameLobby.channelId, mockGameLobby);
            expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockGameLobby.channelId, mockCompletePlayer.avatar);
            expect(avatarManager.claimAvatar).not.toHaveBeenCalled();
            expect(nameManager.reserveName).not.toHaveBeenCalled();
        });

        it('should return null if an error occurs', async () => {
            // Arrange
            const mockLobbyParams = {
                gameTemplateId: 'game-template-id',
                participant: mockCompletePlayer,
            };

            const error = new Error('Creation error');
            sessionFactory.createLobby.mockRejectedValue(error);

            // Act
            const result = await service.createLobby(mockLobbyParams);

            // Assert
            expect(result).toBeNull();
            expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockLobbyParams);
            expect(sessionRegistry.registerSession).not.toHaveBeenCalled();
        });
    });

    describe('addPlayer', () => {
        it('should add a player to the lobby', () => {
            // Arrange
            const lobby = { ...mockGameLobby, players: [] };
            sessionRegistry.getSession.mockReturnValue(lobby);
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.addPlayer('mock-channel-id', mockBasicPlayer);

            // Assert
            expect(result).toBe(true);
            expect(lobby.players).toContain(mockBasicPlayer);
        });

        it('should return false if lobby does not exist', () => {
            // Arrange
            sessionRegistry.getSession.mockReturnValue(undefined);

            // Act
            const result = service.addPlayer('mock-channel-id', mockBasicPlayer);

            // Assert
            expect(result).toBe(false);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith('mock-channel-id');
        });

        it('should return false if lobby is at max capacity', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                maxPlayers: 2,
                players: [mockCompletePlayer, mockCompletePlayer],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.addPlayer('mock-channel-id', mockBasicPlayer);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if lobby is locked and player is not the host', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                isLocked: true,
                players: [],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.addPlayer('mock-channel-id', mockBasicPlayer);

            // Assert
            expect(result).toBe(false);
        });

        it('should return true if lobby is locked but player is the host', () => {
            // Arrange
            const hostPlayer = { id: 'host-id' };
            const lobby = {
                ...mockGameLobby,
                isLocked: true,
                players: [],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.addPlayer('mock-channel-id', hostPlayer);

            // Assert
            expect(result).toBe(true);
            expect(lobby.players).toContain(hostPlayer);
        });

        it('should return true if player is already in the lobby', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [mockBasicPlayer],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.addPlayer('mock-channel-id', mockBasicPlayer);

            // Assert
            expect(result).toBe(true);
            // Should not add the player twice
            expect(lobby.players.length).toBe(1);
        });

        it('should return false if player is already in another lobby', () => {
            // Arrange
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

            // Act
            const result = service.addPlayer('channel-2', mockBasicPlayer);

            // Assert
            expect(result).toBe(false);
            expect(lobby2.players).not.toContain(mockBasicPlayer);
        });

        it('should auto-lock the lobby when max completed players is reached', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                maxPlayers: 2,
                players: [mockCompletePlayer],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.addPlayer('mock-channel-id', mockCompletePlayer);

            // Assert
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

        it('should not emit room lock event if the lobby was already locked', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                maxPlayers: 2,
                isLocked: true,
                players: [mockCompletePlayer],
            };
            sessionRegistry.getSession.mockReturnValue(lobby);
            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.addPlayer('mock-channel-id', mockCompletePlayer);

            // Assert
            expect(result).toBe(true);
            expect(lobby.isLocked).toBe(true);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });
    });

    describe('completeCharacterCreation', () => {
        it('should complete character creation successfully', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [mockBasicPlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);
            nameManager.suggestUniqueName.mockReturnValue('Player Name');
            nameManager.reserveName.mockReturnValue(true);
            avatarManager.claimAvatar.mockReturnValue(true);

            // Act
            const result = service.completeCharacterCreation(mockCharacterCreationParams);

            // Assert
            expect(result).toBe(true);
            expect(nameManager.suggestUniqueName).toHaveBeenCalledWith(lobby.channelId, mockCharacterCreationParams.name);
            expect(nameManager.reserveName).toHaveBeenCalledWith(lobby.channelId, 'Player Name');
            expect(lobby.players[0]).toEqual(
                expect.objectContaining({
                    id: 'player-id',
                    name: 'Player Name',
                    avatar: Avatar.BlueArcher,
                }),
            );
        });

        it('should return false if player is not in any lobby', () => {
            // Arrange
            sessionRegistry.getAllSessions.mockReturnValue([]);

            // Act
            const result = service.completeCharacterCreation(mockCharacterCreationParams);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if player is not found in the lobby', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [{ id: 'different-player-id' }],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.completeCharacterCreation(mockCharacterCreationParams);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if character creation is already completed', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [mockCompletePlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.completeCharacterCreation(mockCharacterCreationParams);

            // Assert
            expect(result).toBe(false);
        });

        it('should release avatar if name reservation fails', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [mockBasicPlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);
            nameManager.suggestUniqueName.mockReturnValue('Player Name');
            nameManager.reserveName.mockReturnValue(false);

            // Act
            const result = service.completeCharacterCreation(mockCharacterCreationParams);

            // Assert
            expect(result).toBe(false);
            expect(avatarManager.releaseAvatar).toHaveBeenCalledWith(lobby.channelId, mockCharacterCreationParams.avatar);
        });
    });

    describe('removePlayer', () => {
        it('should remove a player from the lobby', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [mockBasicPlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.removePlayer(mockBasicPlayer);

            // Assert
            expect(result).toBe(true);
            expect(lobby.players).toHaveLength(0);
        });

        it('should clean up resources for a complete player', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [mockCompletePlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.removePlayer(mockCompletePlayer);

            // Assert
            expect(result).toBe(true);
            expect(avatarManager.releaseAvatar).toHaveBeenCalledWith(lobby.channelId, mockCompletePlayer.avatar);
            expect(nameManager.releaseName).toHaveBeenCalledWith(lobby.channelId, mockCompletePlayer.name);
        });

        it('should return false if player is not in any lobby', () => {
            // Arrange
            sessionRegistry.getAllSessions.mockReturnValue([]);

            // Act
            const result = service.removePlayer(mockBasicPlayer);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if player is not found in the lobby', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [{ id: 'different-player-id' }],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.removePlayer(mockBasicPlayer);

            // Assert
            expect(result).toBe(false);
        });

        it('should delete the lobby if it becomes empty', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [mockBasicPlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.removePlayer(mockBasicPlayer);

            // Assert
            expect(result).toBe(true);
            expect(sessionRegistry.deleteSession).toHaveBeenCalledWith(lobby.channelId);
        });

        it('should disband the lobby if the host leaves', () => {
            // Arrange
            const hostPlayer = { id: 'host-id' };
            const lobby = {
                ...mockGameLobby,
                players: [hostPlayer, mockCompletePlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.removePlayer(hostPlayer);

            // Assert
            expect(result).toBe(true);
            expect(sessionRegistry.deleteSession).toHaveBeenCalledWith(lobby.channelId);
            expect(avatarManager.releaseAvatar).toHaveBeenCalledWith(lobby.channelId, mockCompletePlayer.avatar);
            expect(nameManager.releaseName).toHaveBeenCalledWith(lobby.channelId, mockCompletePlayer.name);
        });

        it('should auto-unlock the lobby when it was at max capacity and a player leaves', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                maxPlayers: 2,
                isLocked: true,
                players: [mockCompletePlayer, mockCompletePlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.removePlayer(mockCompletePlayer);

            // Assert
            expect(result).toBe(true);
            expect(lobby.isLocked).toBe(false);
            expect(eventEmitter.emit).toHaveBeenCalledWith(
                RoomEventType.RoomLockChanged,
                expect.objectContaining({
                    type: RoomEventType.RoomLockChanged,
                    channelId: lobby.channelId,
                    isLocked: false,
                }),
            );
        });

        it('should not emit room lock event if the lobby was already unlocked', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                maxPlayers: 2,
                isLocked: false,
                players: [mockCompletePlayer, mockCompletePlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.removePlayer(mockCompletePlayer);

            // Assert
            expect(result).toBe(true);
            expect(lobby.isLocked).toBe(false);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });
    });

    describe('getPlayerLobby', () => {
        it('should return the lobby that the player is in', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                players: [mockBasicPlayer],
            };

            sessionRegistry.getAllSessions.mockReturnValue([lobby]);

            // Act
            const result = service.getPlayerLobby(mockBasicPlayer);

            // Assert
            expect(result).toEqual(lobby);
        });

        it('should return null if player is not in any lobby', () => {
            // Arrange
            sessionRegistry.getAllSessions.mockReturnValue([]);

            // Act
            const result = service.getPlayerLobby(mockBasicPlayer);

            // Assert
            expect(result).toBeNull();
        });
    });

    describe('getAvailableAvatars', () => {
        it('should return available avatars for a room', () => {
            // Arrange
            const availableAvatars = [Avatar.BlueArcher, Avatar.RedWarrior];
            avatarManager.getAvailableAvatars.mockReturnValue(availableAvatars);

            // Act
            const result = service.getAvailableAvatars('mock-channel-id');

            // Assert
            expect(result).toEqual(availableAvatars);
            expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith('mock-channel-id');
        });
    });

    describe('lockLobby', () => {
        it('should lock a lobby and emit event if not already locked', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                isLocked: false,
            };

            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.lockLobby('mock-channel-id');

            // Assert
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

        it('should lock a lobby but not emit event if already locked', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                isLocked: true,
            };

            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.lockLobby('mock-channel-id');

            // Assert
            expect(result).toBe(true);
            expect(lobby.isLocked).toBe(true);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });

        it('should return false if lobby does not exist', () => {
            // Arrange
            sessionRegistry.getSession.mockReturnValue(undefined);

            // Act
            const result = service.lockLobby('mock-channel-id');

            // Assert
            expect(result).toBe(false);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });
    });

    describe('unlockLobby', () => {
        it('should unlock a lobby and emit event if previously locked', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                isLocked: true,
                players: [],
            };

            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.unlockLobby('mock-channel-id');

            // Assert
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

        it('should unlock a lobby but not emit event if already unlocked', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                isLocked: false,
                players: [],
            };

            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.unlockLobby('mock-channel-id');

            // Assert
            expect(result).toBe(true);
            expect(lobby.isLocked).toBe(false);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });

        it('should return false if lobby does not exist', () => {
            // Arrange
            sessionRegistry.getSession.mockReturnValue(undefined);

            // Act
            const result = service.unlockLobby('mock-channel-id');

            // Assert
            expect(result).toBe(false);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });

        it('should return false if lobby is at max players', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                maxPlayers: 2,
                isLocked: true,
                players: [mockCompletePlayer, mockCompletePlayer],
            };

            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.unlockLobby('mock-channel-id');

            // Assert
            expect(result).toBe(false);
            expect(lobby.isLocked).toBe(true);
            expect(eventEmitter.emit).not.toHaveBeenCalled();
        });
    });

    describe('isLobbyLocked', () => {
        it('should return true if lobby is locked', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                isLocked: true,
            };

            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.isLobbyLocked('mock-channel-id');

            // Assert
            expect(result).toBe(true);
        });

        it('should return false if lobby is not locked', () => {
            // Arrange
            const lobby = {
                ...mockGameLobby,
                isLocked: false,
            };

            sessionRegistry.getSession.mockReturnValue(lobby);

            // Act
            const result = service.isLobbyLocked('mock-channel-id');

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if lobby does not exist', () => {
            // Arrange
            sessionRegistry.getSession.mockReturnValue(undefined);

            // Act
            const result = service.isLobbyLocked('mock-channel-id');

            // Assert
            expect(result).toBe(false);
        });
    });

    // Testing private methods using type assertion
    describe('private methods', () => {
        describe('emitRoomLockChanged', () => {
            it('should emit room lock changed event', () => {
                // Arrange
                const roomId = 'test-room';
                const isLocked = true;

                // Act
                (service as any).emitRoomLockChanged(roomId, isLocked);

                // Assert
                expect(eventEmitter.emit).toHaveBeenCalledWith(
                    RoomEventType.RoomLockChanged,
                    expect.objectContaining({
                        type: RoomEventType.RoomLockChanged,
                        channelId: roomId,
                        isLocked,
                    }),
                );
            });
        });

        describe('findPlayerLobby', () => {
            it('should find the lobby containing the player', () => {
                // Arrange
                const playerId = 'player-id';
                const lobby = {
                    ...mockGameLobby,
                    players: [{ id: playerId }],
                };

                sessionRegistry.getAllSessions.mockReturnValue([{ ...mockGameLobby, channelId: 'other-channel', players: [] }, lobby]);

                // Act
                const result = (service as any).findPlayerLobby(playerId);

                // Assert
                expect(result).toEqual(lobby);
            });

            it('should return null if player is not in any lobby', () => {
                // Arrange
                const playerId = 'player-id';
                sessionRegistry.getAllSessions.mockReturnValue([{ ...mockGameLobby, players: [{ id: 'other-player' }] }]);

                // Act
                const result = (service as any).findPlayerLobby(playerId);

                // Assert
                expect(result).toBeNull();
            });

            it('should return null if there are no lobbies', () => {
                // Arrange
                sessionRegistry.getAllSessions.mockReturnValue([]);

                // Act
                const result = (service as any).findPlayerLobby('player-id');

                // Assert
                expect(result).toBeNull();
            });
        });
    });
});
