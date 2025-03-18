// import { GameLobby } from '@app/modules/live-session/models/lobby';
// import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
// import { WaitingRoomPlayerDto } from '@common/dto/session/waiting-room-player.dto';
// import { WaitingRoomEvent } from '@common/dto/session/waiting-room.event-type';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Server, Socket } from 'socket.io';
// import { DefaultEventsMap } from 'socket.io/dist/typed-events';
// import { AvatarManagerService } from './avatar-manager.service';
// import { SessionGatewayUtilsService } from './session-gateway-utils.service';
// import { SessionRegistryService } from './session-registry.service';

// describe('SessionGatewayUtilsService', () => {
//     let service: SessionGatewayUtilsService;
//     let sessionRegistry: SessionRegistryService;
//     let avatarManager: AvatarManagerService;
//     let mockServer: Server;

//     // Mock data
//     const mockChannelId = 'channel-123';
//     const mockHostId = 'host-123';
//     const mockPlayerId = 'player-123';

//     // Mock basic participant
//     const mockBasicParticipant: BasicLobbyParticipant = {
//         id: mockPlayerId,
//     };

//     // Mock complete participant
//     const mockCompleteParticipant: CompleteLobbyParticipant = {
//         id: mockHostId,
//         name: 'Test Player',
//         avatar: Avatar.BlueWarrior,
//         attributeModifier: Attribute.Attack,
//         attributes: {
//             [Attribute.Attack]: 10,
//             [Attribute.Defense]: 10,
//             [Attribute.Health]: 100,
//             [Attribute.Speed]: 5,
//         },
//     };

//     // Mock lobby
//     let mockLobby: GameLobby;

//     // Helper function to create a server with specific connected sockets
//     const createServerWithSockets = (connectedIds: string[]) => {
//         const socketMap = new Map<string, Socket<DefaultEventsMap>>();

//         for (const id of connectedIds) {
//             socketMap.set(id, { id } as Socket<DefaultEventsMap>);
//         }

//         const server = {
//             to: jest.fn().mockReturnThis(),
//             emit: jest.fn(),
//             sockets: {
//                 sockets: socketMap,
//             },
//         } as unknown as Server;

//         return server;
//     };

//     beforeEach(async () => {
//         // Create mock server with host connected
//         mockServer = createServerWithSockets([mockHostId]);

//         // Reset the mock lobby for each test
//         mockLobby = {
//             channelId: mockChannelId,
//             gameTemplateId: 'template-123',
//             hostId: mockHostId,
//             maxPlayers: 4,
//             players: [{ ...mockCompleteParticipant }, { ...mockBasicParticipant }],
//         };

//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 SessionGatewayUtilsService,
//                 {
//                     provide: SessionRegistryService,
//                     useValue: {
//                         getSession: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: AvatarManagerService,
//                     useValue: {
//                         getAvailableAvatars: jest.fn(),
//                     },
//                 },
//             ],
//         }).compile();

//         service = module.get<SessionGatewayUtilsService>(SessionGatewayUtilsService);
//         sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
//         avatarManager = module.get<AvatarManagerService>(AvatarManagerService);
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('mapPlayersToDto', () => {
//         it('should map basic participants to DTOs with only ID', () => {
//             const result = service.mapPlayersToDto([mockBasicParticipant]);

//             expect(result).toHaveLength(1);
//             expect(result[0].id).toBe(mockPlayerId);
//             expect(result[0].name).toBeUndefined();
//             expect(result[0].avatar).toBeUndefined();
//             expect(result[0].attributeModifier).toBeUndefined();
//             expect(result[0].attributes).toBeUndefined();
//         });

//         it('should map complete participants to DTOs with all properties', () => {
//             const result = service.mapPlayersToDto([mockCompleteParticipant]);

//             expect(result).toHaveLength(1);
//             expect(result[0].id).toBe(mockHostId);
//             expect(result[0].name).toBe(mockCompleteParticipant.name);
//             expect(result[0].avatar).toBe(mockCompleteParticipant.avatar);
//             expect(result[0].attributeModifier).toBe(mockCompleteParticipant.attributeModifier);
//             expect(result[0].attributes).toEqual(mockCompleteParticipant.attributes);
//         });

//         it('should map mixed participants correctly', () => {
//             const result = service.mapPlayersToDto([mockCompleteParticipant, mockBasicParticipant]);

//             expect(result).toHaveLength(2);
//             // Complete participant
//             expect(result[0].id).toBe(mockHostId);
//             expect(result[0].name).toBe(mockCompleteParticipant.name);
//             // Basic participant
//             expect(result[1].id).toBe(mockPlayerId);
//             expect(result[1].name).toBeUndefined();
//         });
//     });

//     describe('mapPlayerDtosToParticipants', () => {
//         it('should filter out incomplete participants', () => {
//             const playerDtos: WaitingRoomPlayerDto[] = [
//                 {
//                     id: mockHostId,
//                     name: 'Test Player',
//                     avatar: Avatar.BlueWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {
//                         [Attribute.Attack]: 10,
//                         [Attribute.Defense]: 10,
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 5,
//                     },
//                 },
//                 {
//                     id: mockPlayerId,
//                     // No name or other properties
//                 },
//             ];

//             const result = service.mapPlayerDtosToParticipants(playerDtos);

//             expect(result).toHaveLength(1);
//             expect(result[0].playerId).toBe(mockHostId);
//             expect(result[0].name).toBe('Test Player');
//         });

//         it('should map complete player DTOs to participant DTOs', () => {
//             const playerDtos: WaitingRoomPlayerDto[] = [
//                 {
//                     id: mockHostId,
//                     name: 'Test Player',
//                     avatar: Avatar.BlueWarrior,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {
//                         [Attribute.Attack]: 10,
//                         [Attribute.Defense]: 10,
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 5,
//                     },
//                 },
//             ];

//             const result = service.mapPlayerDtosToParticipants(playerDtos);

//             expect(result).toHaveLength(1);
//             expect(result[0].playerId).toBe(mockHostId);
//             expect(result[0].name).toBe('Test Player');
//             expect(result[0].avatar).toBe(Avatar.BlueWarrior);
//             expect(result[0].attributeModifier).toBe(Attribute.Attack);
//             expect(result[0].attributes).toEqual(playerDtos[0].attributes);
//         });

//         it('should handle missing attributes by providing an empty object', () => {
//             const playerDtos: WaitingRoomPlayerDto[] = [
//                 {
//                     id: mockHostId,
//                     name: 'Test Player',
//                     avatar: Avatar.BlueWarrior,
//                     attributeModifier: Attribute.Attack,
//                     // No attributes
//                 },
//             ];

//             const result = service.mapPlayerDtosToParticipants(playerDtos);

//             expect(result).toHaveLength(1);
//             expect(result[0].attributes).toEqual({});
//         });
//     });

//     describe('broadcastLobbyUpdate', () => {
//         it('should not broadcast if the lobby is not found', () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

//             service.broadcastLobbyUpdate(mockServer, mockChannelId);

//             expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(mockServer.to).not.toHaveBeenCalled();
//             expect(mockServer.emit).not.toHaveBeenCalled();
//         });

//         it('should broadcast players changed event to the room', () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);

//             // Spy on methods
//             const mapPlayersSpy = jest.spyOn(service, 'mapPlayersToDto');
//             const mapDtosSpy = jest.spyOn(service, 'mapPlayerDtosToParticipants');

//             service.broadcastLobbyUpdate(mockServer, mockChannelId);

//             expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(mapPlayersSpy).toHaveBeenCalledWith(mockLobby.players);
//             expect(mapDtosSpy).toHaveBeenCalled();
//             expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
//             expect(mockServer.emit).toHaveBeenCalledWith(
//                 WaitingRoomEvent.PlayersChanged,
//                 expect.objectContaining({
//                     roomId: mockChannelId,
//                     participants: expect.any(Array),
//                 }),
//             );
//         });
//     });

//     describe('broadcastAvailableCharacters', () => {
//         it('should not broadcast if the lobby is not found', () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

//             service.broadcastAvailableCharacters(mockServer, mockChannelId);

//             expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(mockServer.to).not.toHaveBeenCalled();
//             expect(mockServer.emit).not.toHaveBeenCalled();
//         });

//         it('should broadcast available characters event to the room', () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);

//             const availableAvatars = [Avatar.BlueWarrior, Avatar.RedWarrior];
//             jest.spyOn(avatarManager, 'getAvailableAvatars').mockReturnValue(availableAvatars);

//             service.broadcastAvailableCharacters(mockServer, mockChannelId);

//             expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith(mockChannelId);
//             expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
//             expect(mockServer.emit).toHaveBeenCalledWith(
//                 WaitingRoomEvent.AvailableCharactersChanged,
//                 expect.objectContaining({
//                     roomId: mockChannelId,
//                     avatars: availableAvatars,
//                 }),
//             );
//         });
//     });

//     describe('cleanupGhostPlayers', () => {
//         it('should not modify lobby if all players are active', () => {
//             // Set up mock server with all players connected
//             mockServer = createServerWithSockets([mockHostId, mockPlayerId]);

//             const result = service.cleanupGhostPlayers(mockLobby, mockServer, 'Test');

//             expect(result).toBe(false);
//             expect(mockLobby.players).toHaveLength(2);
//         });

//         it('should remove ghost players and return true', () => {
//             // Only host is connected
//             mockServer = createServerWithSockets([mockHostId]);

//             const result = service.cleanupGhostPlayers(mockLobby, mockServer, 'Test');

//             expect(result).toBe(true);
//             expect(mockLobby.players).toHaveLength(1);
//             expect(mockLobby.players[0].id).toBe(mockHostId);
//         });

//         it('should always keep the host even if disconnected', () => {
//             // No players connected (including host)
//             mockServer = createServerWithSockets([]);

//             // Make sure we have both players in the lobby
//             expect(mockLobby.players).toHaveLength(2);

//             const result = service.cleanupGhostPlayers(mockLobby, mockServer, 'Test');

//             // Since we're removing the non-host player, this should return true
//             expect(result).toBe(true);
//             expect(mockLobby.players).toHaveLength(1);
//             expect(mockLobby.players[0].id).toBe(mockHostId); // Host should remain
//         });
//     });
// });
