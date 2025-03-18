// import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/types/player.event-type';
// import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
// import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
// import { LiveSession } from '@app/modules/live-session/models/session.model';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Subject } from 'rxjs';
// import { EventBusService } from './event-bus.service';
// import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
// import { MovementCalculationService } from './movement-calculation.service';
// import { PlayerManager } from './player-manager.service';
// import { PlayerMovementService } from './player-movement.service';

// describe('PlayerMovementService', () => {
//     let service: PlayerMovementService;
//     let sessionOrchestrator: LiveSessionOrchestrator;
//     let playerManager: PlayerManager;
//     let eventBus: EventBusService;
//     let movementCalculator: MovementCalculationService;
//     let loggerSpy: jest.SpyInstance;

//     // Constants
//     const MOVEMENT_DELAY_MS = 150; // Same as in the service

//     // Mock channel and player IDs
//     const mockChannelId = 'channel-123';
//     const mockPlayerId = 'player-123';

//     // Mock positions
//     const mockCurrentPosition: GridCoordinate = { row: 5, col: 5 };
//     const mockDestination: GridCoordinate = { row: 6, col: 6 };
//     const mockPath: GridCoordinate[] = [mockCurrentPosition, { row: 5, col: 6 }, mockDestination];

//     // Mock session participant
//     const mockPlayer: SessionParticipant = {
//         id: mockPlayerId,
//         name: 'Test Player',
//         avatar: Avatar.BlueWarrior,
//         spawnPoint: { row: 0, col: 0 },
//         position: mockCurrentPosition,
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
//             [Attribute.Health]: 200,
//             [Attribute.Speed]: 10,
//         },
//         combatsWon: 0,
//         hasAbandoned: false,
//     };

//     // Mock session
//     const mockSession: LiveSession = {
//         roomId: mockChannelId,
//         channelId: mockChannelId,
//         hostId: 'host-123',
//         config: {
//             size: GameSize.Medium,
//             numberOfPlayers: 4,
//         },
//         participants: [mockPlayer],
//         state: {
//             turnTimeRemaining: 30,
//             currentTurnPlayerId: mockPlayerId,
//             nextPlayerId: null,
//             activeParticipantCount: 1,
//         },
//         worldMap: {
//             size: GameSize.Medium,
//             terrain: [],
//             objects: [],
//         },
//         onGameEnd: new Subject<void>(),
//         endGame: jest.fn(),
//     };

//     beforeEach(async () => {
//         // Create the test module with mocked dependencies
//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 PlayerMovementService,
//                 {
//                     provide: LiveSessionOrchestrator,
//                     useValue: {
//                         getSession: jest.fn(),
//                         updateSession: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: PlayerManager,
//                     useValue: {
//                         updatePosition: jest.fn(),
//                         getPlayer: jest.fn(),
//                         updateMovementPoints: jest.fn(() => true),
//                     },
//                 },
//                 {
//                     provide: EventBusService,
//                     useValue: {
//                         emit: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: MovementCalculationService,
//                     useValue: {
//                         calculatePossibleMoves: jest.fn(() => []),
//                         findShortestPath: jest.fn(),
//                         findValidRespawnPosition: jest.fn(),
//                         calculateMovementCost: jest.fn(() => 1),
//                     },
//                 },
//             ],
//         }).compile();

//         // Get services from the test module
//         service = module.get<PlayerMovementService>(PlayerMovementService);
//         sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
//         playerManager = module.get<PlayerManager>(PlayerManager);
//         eventBus = module.get<EventBusService>(EventBusService);
//         movementCalculator = module.get<MovementCalculationService>(MovementCalculationService);

//         // Spy on logger
//         loggerSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
//         jest.spyOn(Logger.prototype, 'log').mockImplementation();
//         jest.spyOn(Logger.prototype, 'error').mockImplementation();

//         // Clear all timeouts after each test
//         jest.useFakeTimers();
//         jest.spyOn(global, 'setTimeout');
//     });

//     afterEach(() => {
//         jest.clearAllMocks();
//         jest.clearAllTimers();
//         jest.useRealTimers();
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('calculatePossibleMovesForPlayer', () => {
//         it('should return empty array if session does not exist', () => {
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);

//             const result = service.calculatePossibleMovesForPlayer(mockChannelId, mockPlayerId);

//             expect(result).toEqual([]);
//             expect(loggerSpy).toHaveBeenCalledWith(`Cannot calculate possible moves: Session ${mockChannelId} not found`);
//         });

//         it('should calculate and return possible moves for player', () => {
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession);

//             const expectedMoves: GridCoordinate[] = [
//                 { row: 4, col: 5 },
//                 { row: 5, col: 6 },
//             ];

//             // Mock the calculation service
//             jest.spyOn(movementCalculator, 'calculatePossibleMoves').mockReturnValue(expectedMoves);

//             const result = service.calculatePossibleMovesForPlayer(mockChannelId, mockPlayerId);

//             expect(result).toEqual(expectedMoves);
//             expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(movementCalculator.calculatePossibleMoves).toHaveBeenCalled();
//         });
//     });

//     describe('handleCombatRespawn', () => {
//         it('should return { success: false } if session does not exist', () => {
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);

//             const result = service.handleCombatRespawn(mockChannelId, mockPlayerId, []);

//             expect(result).toEqual({ success: false });
//             expect(loggerSpy).toHaveBeenCalledWith(`Player ${mockPlayerId} not found for combat respawn`);
//         });

//         it('should return { success: false } if player does not exist in session', () => {
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(playerManager, 'getPlayer').mockReturnValue(null);

//             const result = service.handleCombatRespawn(mockChannelId, 'non-existent-player', []);

//             expect(result).toEqual({ success: false });
//             expect(loggerSpy).toHaveBeenCalledWith('Player non-existent-player not found for combat respawn');
//         });

//         it('should find valid respawn position and update player position', () => {
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(playerManager, 'getPlayer').mockReturnValue(mockPlayer);

//             const newPosition: GridCoordinate = { row: 0, col: 0 };
//             jest.spyOn(movementCalculator, 'findValidRespawnPosition').mockReturnValue(newPosition);
//             jest.spyOn(playerManager, 'updatePosition').mockReturnValue(true);

//             const allPlayers: SessionParticipant[] = [mockPlayer];
//             const result = service.handleCombatRespawn(mockChannelId, mockPlayerId, allPlayers);

//             expect(result).toEqual({ success: true, newPosition });
//             expect(movementCalculator.findValidRespawnPosition).toHaveBeenCalledWith(mockPlayer.spawnPoint, allPlayers);
//             expect(playerManager.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, newPosition);

//             // Test that emit was called with correct event type
//             expect(eventBus.emit).toHaveBeenCalledWith(
//                 PlayerEventType.PositionUpdated,
//                 expect.objectContaining({
//                     type: PlayerEventType.PositionUpdated,
//                     channelId: mockChannelId,
//                     playerId: mockPlayerId,
//                     positionUpdate: newPosition,
//                     updateType: PositionUpdateType.CombatRespawn,
//                 }),
//             );
//         });
//     });

//     describe('movePlayer', () => {
//         it('should return false if session does not exist', () => {
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);

//             const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

//             expect(result).toBe(false);
//             expect(loggerSpy).toHaveBeenCalledWith(`Session ${mockChannelId} not found`);
//         });

//         it('should return false if player does not exist in session', () => {
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(playerManager, 'getPlayer').mockReturnValue(null);

//             const result = service.movePlayer(mockChannelId, 'non-existent-player', mockDestination);

//             expect(result).toBe(false);
//             expect(loggerSpy).toHaveBeenCalledWith(`Player non-existent-player not found in session ${mockChannelId}`);
//         });

//         it('should return false if no path found to destination', () => {
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(playerManager, 'getPlayer').mockReturnValue(mockPlayer);
//             // Mock that we have valid destinations including the target
//             jest.spyOn(movementCalculator, 'calculatePossibleMoves').mockReturnValue([mockDestination]);
//             // But no path can be found
//             jest.spyOn(movementCalculator, 'findShortestPath').mockReturnValue([]);

//             const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

//             expect(result).toBe(false);
//             expect(loggerSpy).toHaveBeenCalledWith(`No path found for player ${mockPlayerId} to ${JSON.stringify(mockDestination)}`);
//         });

//         it('should process the movement and return true when path exists', () => {
//             jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(playerManager, 'getPlayer').mockReturnValue(mockPlayer);
//             // Mock valid destinations including target
//             jest.spyOn(movementCalculator, 'calculatePossibleMoves').mockReturnValue([mockDestination]);
//             jest.spyOn(movementCalculator, 'findShortestPath').mockReturnValue(mockPath);
//             jest.spyOn(playerManager, 'updatePosition').mockReturnValue(true);

//             const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

//             expect(result).toBe(true);
//             expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
//             expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
//             expect(movementCalculator.findShortestPath).toHaveBeenCalled();
//             expect(playerManager.updateMovementPoints).toHaveBeenCalled();

//             // First position update - service starts at index 1 in the path
//             expect(playerManager.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPath[1]);

//             // We can test the timer functionality
//             expect(global.setTimeout).toHaveBeenCalledTimes(1);

//             // Advance time to trigger the final position update
//             jest.advanceTimersByTime(MOVEMENT_DELAY_MS);

//             // Final position should be updated
//             expect(playerManager.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPath[2]);

//             // Should emit movement completed event
//             expect(eventBus.emit).toHaveBeenCalledWith(
//                 PlayerEventType.MovementCompleted,
//                 expect.objectContaining({
//                     type: PlayerEventType.MovementCompleted,
//                     channelId: mockChannelId,
//                     playerId: mockPlayerId,
//                     finalPosition: mockPath[2],
//                 }),
//             );
//         });
//     });
// });
