// import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
// import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
// import { TerrainTile, WorldMap, WorldObject } from '@app/modules/live-session/models/world-map.model';
// import { LiveSessionFactory } from '@app/modules/live-session/services/live-session-factory.service';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { ItemType } from '@common/enums/item.enum';
// import { TileType } from '@common/enums/tile.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Subject } from 'rxjs';
// import { Server } from 'socket.io';
// import { AccessCodeService } from './access-code.service';
// import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
// import { SessionRegistryService } from './session-registry.service';
// import { SessionTransitionService } from './session-transition.service';
// import { TimerService } from './timer.service';

// describe('SessionTransitionService', () => {
//     let service: SessionTransitionService;
//     let sessionRegistry: SessionRegistryService;
//     let accessCodeService: AccessCodeService;
//     let liveSessionFactory: LiveSessionFactory;
//     let liveSessionOrchestrator: LiveSessionOrchestrator;
//     let timerService: TimerService;
//     let mockServer: Server;

//     const mockChannelId = 'test-channel-id';
//     const mockGameId = 'test-game-id';
//     const mockHostId = 'host-id';

//     // Define a type for the mock lobby to avoid GameLobby import
//     interface MockLobby {
//         channelId: string;
//         gameTemplateId: string;
//         hostId: string;
//         maxPlayers: number;
//         players: {
//             id: string;
//             name: string;
//             avatar: Avatar;
//             attributeModifier: Attribute;
//             attributes: Record<Attribute, number>;
//         }[];
//     }

//     const mockLobby: MockLobby = {
//         channelId: mockChannelId,
//         gameTemplateId: mockGameId,
//         hostId: mockHostId,
//         maxPlayers: 4,
//         players: [
//             {
//                 id: 'player1',
//                 name: 'Player 1',
//                 avatar: Avatar.BlueArcher,
//                 attributeModifier: Attribute.Attack,
//                 attributes: {
//                     [Attribute.Attack]: 10,
//                     [Attribute.Defense]: 5,
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 7,
//                 },
//             },
//             {
//                 id: 'player2',
//                 name: 'Player 2',
//                 avatar: Avatar.RedWarrior,
//                 attributeModifier: Attribute.Attack,
//                 attributes: {
//                     [Attribute.Attack]: 8,
//                     [Attribute.Defense]: 7,
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 5,
//                 },
//             },
//         ],
//     };

//     // Create SessionParticipant objects with required properties
//     const mockParticipants: SessionParticipant[] = mockLobby.players.map((player) => ({
//         id: player.id,
//         name: player.name,
//         avatar: player.avatar,
//         attributeModifier: player.attributeModifier,
//         attributes: player.attributes,
//         maxAttributes: player.attributes,
//         spawnPoint: { row: 0, col: 0 } as GridCoordinate,
//         position: { row: 0, col: 0 } as GridCoordinate,
//         combatsWon: 0,
//         hasAbandoned: false,
//     }));

//     // Create a mock WorldMap with required properties
//     const mockWorldMap: WorldMap = {
//         size: GameSize.Small,
//         terrain: [[{ position: { row: 0, col: 0 } as GridCoordinate, type: TileType.Grass } as TerrainTile]],
//         objects: [{ position: { row: 1, col: 1 } as GridCoordinate, type: ItemType.Potion } as WorldObject],
//     };

//     const mockLiveSession = {
//         channelId: mockChannelId,
//         roomId: mockChannelId,
//         hostId: mockHostId,
//         config: {
//             size: GameSize.Small,
//             numberOfPlayers: 2,
//         },
//         state: {
//             currentTurnPlayerId: 'player1',
//             nextPlayerId: 'player2',
//             turnTimeRemaining: 30,
//             activeParticipantCount: 2,
//         },
//         participants: mockParticipants,
//         worldMap: mockWorldMap,
//         onGameEnd: new Subject<void>(),
//         endGame: jest.fn(),
//     };

//     beforeEach(async () => {
//         mockServer = {
//             in: jest.fn().mockReturnThis(),
//             fetchSockets: jest.fn().mockResolvedValue([{ id: 'player1' }, { id: 'player2' }]),
//         } as unknown as Server;

//         // Mock Logger to avoid console output during tests
//         jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
//         jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
//         jest.spyOn(Logger.prototype, 'warn').mockImplementation(jest.fn());

//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 SessionTransitionService,
//                 {
//                     provide: SessionRegistryService,
//                     useValue: {
//                         getSession: jest.fn(),
//                         deleteSession: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: AccessCodeService,
//                     useValue: {
//                         releaseCode: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: LiveSessionFactory,
//                     useValue: {
//                         createLiveSession: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: LiveSessionOrchestrator,
//                     useValue: {
//                         addSession: jest.fn(),
//                         removeSession: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: TimerService,
//                     useValue: {
//                         startTimer: jest.fn(),
//                     },
//                 },
//             ],
//         }).compile();

//         service = module.get<SessionTransitionService>(SessionTransitionService);
//         sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
//         accessCodeService = module.get<AccessCodeService>(AccessCodeService);
//         liveSessionFactory = module.get<LiveSessionFactory>(LiveSessionFactory);
//         liveSessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
//         timerService = module.get<TimerService>(TimerService);
//     });

//     describe('transitionToLiveSession', () => {
//         it('should return false if lobby does not exist', async () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

//             const result = await service.transitionToLiveSession(mockServer, mockChannelId);

//             expect(result.success).toBe(false);
//             expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockChannelId);
//         });

//         it('should return false if not enough complete players', async () => {
//             const incompletePlayersLobby = { ...mockLobby, players: [mockLobby.players[0]] };
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(incompletePlayersLobby);

//             const result = await service.transitionToLiveSession(mockServer, mockChannelId);

//             expect(result.success).toBe(false);
//             expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockChannelId);
//         });

//         it('should return false if live session creation fails', async () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
//             jest.spyOn(liveSessionFactory, 'createLiveSession').mockResolvedValue(null);

//             const result = await service.transitionToLiveSession(mockServer, mockChannelId);

//             expect(result.success).toBe(false);
//             expect(liveSessionFactory.createLiveSession).toHaveBeenCalled();
//         });

//         it('should return false if session registration fails', async () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
//             jest.spyOn(liveSessionFactory, 'createLiveSession').mockResolvedValue(mockLiveSession);
//             jest.spyOn(liveSessionOrchestrator, 'addSession').mockReturnValue(false);

//             const result = await service.transitionToLiveSession(mockServer, mockChannelId);

//             expect(result.success).toBe(false);
//             expect(liveSessionOrchestrator.addSession).toHaveBeenCalledWith(mockLiveSession);
//         });

//         it('should return success when transition completes successfully', async () => {
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
//             jest.spyOn(liveSessionFactory, 'createLiveSession').mockResolvedValue(mockLiveSession);
//             jest.spyOn(liveSessionOrchestrator, 'addSession').mockReturnValue(true);
//             jest.spyOn(timerService, 'startTimer').mockReturnValue(true);

//             const result = await service.transitionToLiveSession(mockServer, mockChannelId);

//             expect(result.success).toBe(true);
//             expect(result.initResponse).toBeDefined();
//             expect(liveSessionFactory.createLiveSession).toHaveBeenCalled();
//             expect(liveSessionOrchestrator.addSession).toHaveBeenCalledWith(mockLiveSession);
//             expect(timerService.startTimer).toHaveBeenCalledWith(mockChannelId);
//         });
//     });

//     describe('cleanupAfterGameEnd', () => {
//         it('should clean up session resources', () => {
//             jest.spyOn(sessionRegistry, 'deleteSession').mockReturnValue(true);
//             jest.spyOn(liveSessionOrchestrator, 'removeSession').mockReturnValue(true);
//             jest.spyOn(accessCodeService, 'releaseCode').mockReturnValue(true);

//             const result = service.cleanupAfterGameEnd(mockChannelId);

//             expect(result).toBe(true);
//             expect(sessionRegistry.deleteSession).toHaveBeenCalledWith(mockChannelId);
//             expect(liveSessionOrchestrator.removeSession).toHaveBeenCalledWith(mockChannelId);
//             expect(accessCodeService.releaseCode).toHaveBeenCalledWith(mockChannelId);
//         });

//         it('should return false if cleanup fails', () => {
//             jest.spyOn(sessionRegistry, 'deleteSession').mockImplementation(() => {
//                 throw new Error('Test error');
//             });

//             const result = service.cleanupAfterGameEnd(mockChannelId);

//             expect(result).toBe(false);
//         });
//     });
// });
