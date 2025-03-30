// import { WorldGridEventType } from '@app/modules/live-session/events/types/board.event-type';
// import { PlayerAbandonmentType } from '@app/modules/live-session/events/types/player.event-type';
// import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
// import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
// import { LiveSession } from '@app/modules/live-session/models/session.model';
// import { BoardChangeOperation } from '@common/dto/live-session/events/world-grid.event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { ItemType } from '@common/enums/item.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Subject } from 'rxjs';
// import { EventBusService } from './event-bus.service';
// import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
// import { PlayerAbandonmentService } from './player-abandonment.service';
// import { PlayerManager } from './player-manager.service';

// // Mock logger for cleaner testing
// const createLoggerMock = () => ({
//     debug: jest.fn(),
//     log: jest.fn(),
//     warn: jest.fn(),
//     error: jest.fn(),
//     verbose: jest.fn(),
// });

// describe('PlayerAbandonmentService', () => {
//     let service: PlayerAbandonmentService;
//     let loggerMock: ReturnType<typeof createLoggerMock>;
//     let playerManagerMock: jest.Mocked<PlayerManager>;
//     let sessionOrchestratorMock: jest.Mocked<LiveSessionOrchestrator>;
//     let eventBusMock: jest.Mocked<EventBusService>;

//     // Mock session and player data
//     const mockChannelId = 'test-channel-id';
//     const mockPlayerId = 'test-player-id';
//     const mockHostId = 'test-host-id';
//     const mockPosition: GridCoordinate = { row: 5, col: 5 };

//     // Create a mock player
//     const createMockPlayer = (id: string, hasAbandoned = false): SessionParticipant => ({
//         id,
//         name: `Player ${id}`,
//         avatar: Avatar.BlueWarrior,
//         spawnPoint: { ...mockPosition },
//         position: { ...mockPosition },
//         attributeModifier: Attribute.Attack,
//         attributes: {
//             [Attribute.Attack]: 10,
//             [Attribute.Defense]: 10,
//             [Attribute.Health]: 100,
//             [Attribute.Speed]: 5,
//         },
//         maxAttributes: {
//             [Attribute.Attack]: 20,
//             [Attribute.Defense]: 20,
//             [Attribute.Health]: 150,
//             [Attribute.Speed]: 10,
//         },
//         combatsWon: 0,
//         hasAbandoned,
//     });

//     // Create a mock session
//     const createMockSession = (): LiveSession => ({
//         channelId: mockChannelId,
//         roomId: mockChannelId,
//         hostId: mockHostId,
//         config: {
//             size: GameSize.Medium,
//             numberOfPlayers: 2,
//         },
//         state: {
//             currentTurnPlayerId: mockPlayerId,
//             nextPlayerId: null,
//             turnTimeRemaining: 30,
//             activeParticipantCount: 2,
//         },
//         participants: [createMockPlayer(mockPlayerId), createMockPlayer(mockHostId)],
//         worldMap: {
//             size: GameSize.Medium,
//             terrain: [],
//             objects: [],
//         },
//         onGameEnd: new Subject<void>(),
//         endGame: jest.fn(),
//     });

//     beforeEach(async () => {
//         loggerMock = createLoggerMock();

//         // Create mocks for dependencies
//         playerManagerMock = {
//             getPlayer: jest.fn(),
//             markPlayerAbandoned: jest.fn(),
//         } as unknown as jest.Mocked<PlayerManager>;

//         sessionOrchestratorMock = {
//             getSession: jest.fn(),
//         } as unknown as jest.Mocked<LiveSessionOrchestrator>;

//         eventBusMock = {
//             emit: jest.fn(),
//         } as unknown as jest.Mocked<EventBusService>;

//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 PlayerAbandonmentService,
//                 {
//                     provide: PlayerManager,
//                     useValue: playerManagerMock,
//                 },
//                 {
//                     provide: LiveSessionOrchestrator,
//                     useValue: sessionOrchestratorMock,
//                 },
//                 {
//                     provide: EventBusService,
//                     useValue: eventBusMock,
//                 },
//             ],
//         }).compile();

//         service = module.get<PlayerAbandonmentService>(PlayerAbandonmentService);

//         // Mock the logger
//         jest.spyOn(Logger.prototype, 'log').mockImplementation(loggerMock.log);
//         jest.spyOn(Logger.prototype, 'error').mockImplementation(loggerMock.error);
//         jest.spyOn(Logger.prototype, 'warn').mockImplementation(loggerMock.warn);
//         jest.spyOn(Logger.prototype, 'debug').mockImplementation(loggerMock.debug);
//     });

//     afterEach(() => {
//         jest.clearAllMocks();
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('handlePlayerAbandonment', () => {
//         it('should return false if session does not exist', () => {
//             // Setup
//             sessionOrchestratorMock.getSession.mockReturnValue(null);

//             // Execute
//             const result = service.handlePlayerAbandonment(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(false);
//             expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(loggerMock.warn).toHaveBeenCalled();
//         });

//         it('should return false if player does not exist in session', () => {
//             // Setup
//             const mockSession = createMockSession();
//             mockSession.participants = [createMockPlayer(mockHostId)]; // Only host in session
//             sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

//             // Execute
//             const result = service.handlePlayerAbandonment(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(false);
//             expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(loggerMock.warn).toHaveBeenCalled();
//         });

//         it('should return true if player is already abandoned', () => {
//             // Setup
//             const mockSession = createMockSession();
//             mockSession.participants = [
//                 createMockPlayer(mockPlayerId, true), // Player already abandoned
//                 createMockPlayer(mockHostId),
//             ];
//             sessionOrchestratorMock.getSession.mockReturnValue(mockSession);
//             playerManagerMock.getPlayer.mockReturnValue(createMockPlayer(mockPlayerId, true));

//             // Execute
//             const result = service.handlePlayerAbandonment(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(true);
//             expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
//         });

//         it('should process abandonment successfully', () => {
//             // Setup
//             const mockSession = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(mockSession);
//             playerManagerMock.markPlayerAbandoned.mockReturnValue(true);

//             const mockAbandonedPlayer = createMockPlayer(mockPlayerId);
//             playerManagerMock.getPlayer.mockReturnValue(mockAbandonedPlayer);

//             // Execute
//             const result = service.handlePlayerAbandonment(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(true);
//             expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(playerManagerMock.markPlayerAbandoned).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
//             expect(eventBusMock.emit).toHaveBeenCalledWith(
//                 PlayerAbandonmentType.PlayerAbandoned,
//                 expect.objectContaining({
//                     channelId: mockChannelId,
//                     playerId: mockPlayerId,
//                     isCurrentTurnPlayer: true,
//                 }),
//             );
//             expect(eventBusMock.emit).toHaveBeenCalledWith(
//                 WorldGridEventType.BoardChanged,
//                 expect.objectContaining({
//                     channelId: mockChannelId,
//                     operationType: BoardChangeOperation.Removed,
//                     targetElement: {
//                         position: mockPosition,
//                         itemType: ItemType.SpawnPoint,
//                     },
//                 }),
//             );
//         });

//         it('should return false if marking player as abandoned fails', () => {
//             // Setup
//             const mockSession = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(mockSession);
//             playerManagerMock.markPlayerAbandoned.mockReturnValue(false);

//             // Execute
//             const result = service.handlePlayerAbandonment(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(false);
//             expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(playerManagerMock.markPlayerAbandoned).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
//             expect(eventBusMock.emit).not.toHaveBeenCalled();
//             expect(loggerMock.error).toHaveBeenCalled();
//         });

//         it('should handle errors gracefully', () => {
//             // Setup
//             sessionOrchestratorMock.getSession.mockImplementation(() => {
//                 throw new Error('Test error');
//             });

//             // Execute
//             const result = service.handlePlayerAbandonment(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(false);
//             expect(loggerMock.error).toHaveBeenCalled();
//         });
//     });

//     describe('isPlayerAbandoned', () => {
//         it('should return false if session does not exist', () => {
//             // Setup
//             sessionOrchestratorMock.getSession.mockReturnValue(null);

//             // Execute
//             const result = service.isPlayerAbandoned(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(false);
//             expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
//         });

//         it('should return false if player does not exist in session', () => {
//             // Setup
//             const mockSession = createMockSession();
//             mockSession.participants = [createMockPlayer(mockHostId)]; // Only host in session
//             sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

//             // Execute
//             const result = service.isPlayerAbandoned(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(false);
//             expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
//         });

//         it('should return true if player is abandoned', () => {
//             // Setup
//             const mockSession = createMockSession();
//             mockSession.participants = [
//                 createMockPlayer(mockPlayerId, true), // Player is abandoned
//                 createMockPlayer(mockHostId),
//             ];
//             sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

//             // Execute
//             const result = service.isPlayerAbandoned(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(true);
//             expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
//         });

//         it('should return false if player is not abandoned', () => {
//             // Setup
//             const mockSession = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(mockSession);

//             // Execute
//             const result = service.isPlayerAbandoned(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(false);
//             expect(sessionOrchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
//         });
//     });

//     describe('getAbandonedPlayer', () => {
//         it('should return null if player is not abandoned', () => {
//             // Setup
//             const mockPlayer = createMockPlayer(mockPlayerId);
//             playerManagerMock.getPlayer.mockReturnValue(mockPlayer);

//             // Execute
//             const result = service.getAbandonedPlayer(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBeNull();
//             expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
//         });

//         it('should return player if player is abandoned', () => {
//             // Setup
//             const mockPlayer = createMockPlayer(mockPlayerId, true); // Player is abandoned
//             playerManagerMock.getPlayer.mockReturnValue(mockPlayer);

//             // Execute
//             const result = service.getAbandonedPlayer(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBe(mockPlayer);
//             expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
//         });

//         it('should return null if player does not exist', () => {
//             // Setup
//             playerManagerMock.getPlayer.mockReturnValue(null);

//             // Execute
//             const result = service.getAbandonedPlayer(mockChannelId, mockPlayerId);

//             // Verify
//             expect(result).toBeNull();
//             expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
//         });
//     });
// });
