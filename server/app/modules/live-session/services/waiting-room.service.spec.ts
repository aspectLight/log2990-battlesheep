// import { CharacterCreationParams } from '@app/modules/live-session/models/character';
// import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
// import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { AvatarManagerService } from './avatar-manager.service';
// import { NameManagerService } from './name-manager.service';
// import { SessionFactoryService } from './session-factory.service';
// import { SessionRegistryService } from './session-registry.service';
// import { WaitingRoomService } from './waiting-room.service';

// describe('WaitingRoomService', () => {
//     let service: WaitingRoomService;
//     let avatarManager: AvatarManagerService;
//     let nameManager: NameManagerService;
//     let sessionRegistry: SessionRegistryService;
//     let sessionFactory: SessionFactoryService;

//     // Mock data
//     const mockHostId = 'host-123';
//     const mockPlayerId = 'player-123';
//     const mockChannelId = 'channel-123';
//     const mockName = 'Test Player';
//     const mockAvatar = Avatar.BlueWarrior;

//     // Mock basic participant (no character details)
//     const mockBasicParticipant: BasicLobbyParticipant = {
//         id: mockHostId,
//     };

//     // Mock player (with character details)
//     const mockCompleteParticipant: CompleteLobbyParticipant = {
//         id: mockHostId,
//         name: mockName,
//         avatar: mockAvatar,
//         attributeModifier: Attribute.Attack,
//         attributes: {
//             [Attribute.Attack]: 10,
//             [Attribute.Defense]: 10,
//             [Attribute.Health]: 100,
//             [Attribute.Speed]: 5,
//         },
//     };

//     // Mock lobby
//     const mockLobby: GameLobby = {
//         channelId: mockChannelId,
//         gameTemplateId: 'template-123',
//         hostId: mockHostId,
//         maxPlayers: 4,
//         players: [mockCompleteParticipant],
//     };

//     // Mock lobby creation params
//     const mockLobbyCreationParams: LobbyCreationParams = {
//         gameTemplateId: 'template-123',
//         participant: mockCompleteParticipant,
//     };

//     // Mock character creation params
//     const mockCharacterCreationParams: CharacterCreationParams = {
//         playerId: mockPlayerId,
//         name: 'New Player',
//         avatar: Avatar.RedWarrior,
//         attributeModifier: Attribute.Defense,
//         attributes: {
//             [Attribute.Attack]: 8,
//             [Attribute.Defense]: 12,
//             [Attribute.Health]: 90,
//             [Attribute.Speed]: 6,
//         },
//     };

//     beforeEach(async () => {
//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 WaitingRoomService,
//                 {
//                     provide: AvatarManagerService,
//                     useValue: {
//                         isAvatarAvailable: jest.fn(),
//                         claimAvatar: jest.fn(),
//                         releaseAvatar: jest.fn(),
//                         getAvailableAvatars: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: NameManagerService,
//                     useValue: {
//                         reserveName: jest.fn(),
//                         releaseName: jest.fn(),
//                         suggestUniqueName: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: SessionRegistryService,
//                     useValue: {
//                         registerSession: jest.fn(),
//                         getSession: jest.fn(),
//                         deleteSession: jest.fn(),
//                         getAllSessions: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: SessionFactoryService,
//                     useValue: {
//                         createLobby: jest.fn(),
//                     },
//                 },
//             ],
//         }).compile();

//         service = module.get<WaitingRoomService>(WaitingRoomService);
//         avatarManager = module.get<AvatarManagerService>(AvatarManagerService);
//         nameManager = module.get<NameManagerService>(NameManagerService);
//         sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
//         sessionFactory = module.get<SessionFactoryService>(SessionFactoryService);

//         // Mock logger
//         loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
//         jest.spyOn(Logger.prototype, 'warn').mockImplementation();
//         jest.spyOn(Logger.prototype, 'error').mockImplementation();
//     });

//     afterEach(() => {
//         jest.clearAllMocks();
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('createLobby', () => {
//         it('should create a lobby successfully', async () => {
//             jest.spyOn(sessionFactory, 'createLobby').mockResolvedValue(mockLobby);
//             jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(true);
//             jest.spyOn(avatarManager, 'claimAvatar').mockReturnValue(true);
//             jest.spyOn(nameManager, 'reserveName').mockReturnValue(true);

//             const result = await service.createLobby(mockLobbyCreationParams);

//             expect(result).toEqual(mockLobby);
//             expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockLobbyCreationParams);
//             expect(sessionRegistry.registerSession).toHaveBeenCalledWith(mockChannelId, mockLobby);
//             expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockChannelId, mockAvatar);
//             expect(avatarManager.claimAvatar).toHaveBeenCalledWith(mockChannelId, mockAvatar);
//             expect(nameManager.reserveName).toHaveBeenCalledWith(mockChannelId, mockName);
//         });

//         it('should return null if avatar is not available', async () => {
//             jest.spyOn(sessionFactory, 'createLobby').mockResolvedValue(mockLobby);
//             jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(false);

//             const result = await service.createLobby(mockLobbyCreationParams);

//             expect(result).toBeNull();
//             expect(sessionRegistry.registerSession).toHaveBeenCalled();
//             expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockChannelId, mockAvatar);
//             expect(avatarManager.claimAvatar).not.toHaveBeenCalled();
//         });

//         it('should return null if lobby creation throws an error', async () => {
//             jest.spyOn(sessionFactory, 'createLobby').mockRejectedValue(new Error('Test error'));

//             const result = await service.createLobby(mockLobbyCreationParams);

//             expect(result).toBeNull();
//             expect(sessionRegistry.registerSession).not.toHaveBeenCalled();
//         });
//     });

//     describe('addPlayer', () => {
//         it('should add a player to the lobby successfully', () => {
//             const lobby = { ...mockLobby, players: [mockCompleteParticipant] };
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(lobby);
//             // Need to mock getAllSessions to prevent error in findPlayerLobby
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([]);

//             const newPlayer: BasicLobbyParticipant = {
//                 id: mockPlayerId,
//             };

//             const result = service.addPlayer(mockChannelId, newPlayer);

//             expect(result).toBeTruthy();
//             expect(lobby.players).toContain(newPlayer);
//         });

//         it('should return false if lobby is not found', () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

//             const result = service.addPlayer(mockChannelId, {
//                 id: mockPlayerId,
//             });

//             expect(result).toBeFalsy();
//         });

//         it('should return false if lobby is full', () => {
//             const fullLobby = {
//                 ...mockLobby,
//                 players: Array(mockLobby.maxPlayers).fill({ ...mockBasicParticipant }),
//             };
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(fullLobby);

//             const result = service.addPlayer(mockChannelId, {
//                 id: 'new-player',
//             });

//             expect(result).toBeFalsy();
//         });

//         it('should return true if player is already in the lobby', () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);

//             const result = service.addPlayer(mockChannelId, {
//                 id: mockHostId,
//             });

//             expect(result).toBeTruthy();
//             expect(mockLobby.players.length).toBe(1); // Player not added again
//         });

//         it('should return false if player is in another lobby', () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([
//                 {
//                     ...mockLobby,
//                     channelId: 'other-channel',
//                     players: [{ id: mockPlayerId }],
//                 },
//             ]);

//             const result = service.addPlayer(mockChannelId, {
//                 id: mockPlayerId,
//             });

//             expect(result).toBeFalsy();
//         });
//     });

//     describe('completeCharacterCreation', () => {
//         it('should complete character creation successfully', () => {
//             const player: BasicLobbyParticipant = {
//                 id: mockPlayerId,
//             };

//             const lobby = { ...mockLobby, players: [player] };
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([lobby]);
//             jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(true);
//             jest.spyOn(avatarManager, 'claimAvatar').mockReturnValue(true);
//             jest.spyOn(nameManager, 'suggestUniqueName').mockReturnValue('New Player');
//             jest.spyOn(nameManager, 'reserveName').mockReturnValue(true);

//             const result = service.completeCharacterCreation(mockCharacterCreationParams);

//             expect(result).toBeTruthy();
//             expect(avatarManager.isAvatarAvailable).toHaveBeenCalledWith(mockChannelId, mockCharacterCreationParams.avatar);
//             expect(avatarManager.claimAvatar).toHaveBeenCalledWith(mockChannelId, mockCharacterCreationParams.avatar);
//             expect(nameManager.suggestUniqueName).toHaveBeenCalledWith(mockChannelId, mockCharacterCreationParams.name);
//             expect(nameManager.reserveName).toHaveBeenCalled();

//             // Check that player is now a complete participant
//             const completePlayer = lobby.players[0] as CompleteLobbyParticipant;
//             expect(completePlayer.avatar).toBe(mockCharacterCreationParams.avatar);
//             expect(completePlayer.name).toBe('New Player');
//             expect(completePlayer.attributeModifier).toBe(mockCharacterCreationParams.attributeModifier);
//         });

//         it('should return false if player is not in any lobby', () => {
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([]);

//             const result = service.completeCharacterCreation(mockCharacterCreationParams);

//             expect(result).toBeFalsy();
//         });

//         it('should return false if player is not found in the lobby', () => {
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([mockLobby]);

//             const result = service.completeCharacterCreation({
//                 ...mockCharacterCreationParams,
//                 playerId: 'non-existent-player',
//             });

//             expect(result).toBeFalsy();
//         });

//         it('should return false if avatar is not available', () => {
//             const player: BasicLobbyParticipant = {
//                 id: mockPlayerId,
//             };

//             const lobby = { ...mockLobby, players: [player] };
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([lobby]);
//             jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(false);

//             const result = service.completeCharacterCreation(mockCharacterCreationParams);

//             expect(result).toBeFalsy();
//             expect(avatarManager.claimAvatar).not.toHaveBeenCalled();
//             expect(nameManager.reserveName).not.toHaveBeenCalled();
//         });

//         it('should return false and release avatar if name reservation fails', () => {
//             const player: BasicLobbyParticipant = {
//                 id: mockPlayerId,
//             };

//             const lobby = { ...mockLobby, players: [player] };
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([lobby]);
//             jest.spyOn(avatarManager, 'isAvatarAvailable').mockReturnValue(true);
//             jest.spyOn(avatarManager, 'claimAvatar').mockReturnValue(true);
//             jest.spyOn(nameManager, 'suggestUniqueName').mockReturnValue('New Player');
//             jest.spyOn(nameManager, 'reserveName').mockReturnValue(false);

//             const result = service.completeCharacterCreation(mockCharacterCreationParams);

//             expect(result).toBeFalsy();
//             expect(avatarManager.releaseAvatar).toHaveBeenCalledWith(mockChannelId, mockCharacterCreationParams.avatar);
//         });
//     });

//     describe('removePlayer', () => {
//         it('should remove a player successfully', () => {
//             const playerToRemove: BasicLobbyParticipant = {
//                 id: mockPlayerId,
//             };

//             const completePlayer: CompleteLobbyParticipant = {
//                 ...playerToRemove,
//                 name: 'Player Name',
//                 avatar: Avatar.RedWarrior,
//                 attributeModifier: Attribute.Defense,
//                 attributes: {
//                     [Attribute.Attack]: 8,
//                     [Attribute.Defense]: 12,
//                     [Attribute.Health]: 90,
//                     [Attribute.Speed]: 6,
//                 },
//             };

//             const lobby = {
//                 ...mockLobby,
//                 players: [mockCompleteParticipant, completePlayer],
//             };

//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([lobby]);

//             const result = service.removePlayer(playerToRemove);

//             expect(result).toBeTruthy();
//             expect(lobby.players).not.toContain(completePlayer);
//             expect(avatarManager.releaseAvatar).toHaveBeenCalledWith(mockChannelId, completePlayer.avatar);
//             expect(nameManager.releaseName).toHaveBeenCalledWith(mockChannelId, completePlayer.name);
//         });

//         it('should disband the lobby if the host leaves', () => {
//             const hostToRemove: BasicLobbyParticipant = {
//                 id: mockHostId,
//             };

//             const lobby = { ...mockLobby, players: [mockCompleteParticipant] };
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([lobby]);

//             const result = service.removePlayer(hostToRemove);

//             expect(result).toBeTruthy();
//             expect(avatarManager.releaseAvatar).toHaveBeenCalledWith(mockChannelId, mockCompleteParticipant.avatar);
//             expect(nameManager.releaseName).toHaveBeenCalledWith(mockChannelId, mockCompleteParticipant.name);
//             expect(sessionRegistry.deleteSession).toHaveBeenCalledWith(mockChannelId);
//         });

//         it('should return false if player is not in any lobby', () => {
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([]);

//             const result = service.removePlayer({
//                 id: 'non-existent-player',
//             });

//             expect(result).toBeFalsy();
//         });

//         it('should delete the lobby if it becomes empty', () => {
//             const playerToRemove: BasicLobbyParticipant = {
//                 id: 'player-id',
//             };

//             const lobby = {
//                 ...mockLobby,
//                 hostId: 'other-host',
//                 players: [playerToRemove],
//             };

//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([lobby]);

//             const result = service.removePlayer(playerToRemove);

//             expect(result).toBeTruthy();
//             expect(sessionRegistry.deleteSession).toHaveBeenCalledWith(mockChannelId);
//         });
//     });

//     describe('getPlayerLobby', () => {
//         it('should return the lobby a player is in', () => {
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([mockLobby]);

//             const result = service.getPlayerLobby({
//                 id: mockHostId,
//             });

//             expect(result).toEqual(mockLobby);
//         });

//         it('should return null if player is not in any lobby', () => {
//             jest.spyOn(sessionRegistry, 'getAllSessions').mockReturnValue([mockLobby]);

//             const result = service.getPlayerLobby({
//                 id: 'non-existent-player',
//             });

//             expect(result).toBeNull();
//         });
//     });

//     describe('getAvailableAvatars', () => {
//         it('should return all available avatars for a lobby', () => {
//             const availableAvatars = [Avatar.BlueWarrior, Avatar.RedWarrior];
//             jest.spyOn(avatarManager, 'getAvailableAvatars').mockReturnValue(availableAvatars);

//             const result = service.getAvailableAvatars(mockChannelId);

//             expect(result).toEqual(availableAvatars);
//             expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith(mockChannelId);
//         });
//     });
// });
