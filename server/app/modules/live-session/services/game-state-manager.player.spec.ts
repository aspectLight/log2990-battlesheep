// import { LiveSession } from '@app/modules/live-session/models/session.model';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Subject } from 'rxjs';
// import { EventBusService } from './event-bus.service';
// import { GameStateManager } from './game-state-manager.service';
// import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

// describe('GameStateManager - Player Management', () => {
//     let service: GameStateManager;
//     let orchestrator: LiveSessionOrchestrator;
//     let logger: Logger;

//     // Constants for testing
//     const MAX_PLAYERS = 4;

//     const mockSession: LiveSession = {
//         channelId: 'test-channel',
//         roomId: 'test-channel',
//         hostId: 'player1',
//         config: {
//             numberOfPlayers: 2,
//             size: GameSize.Medium,
//         },
//         state: {
//             currentTurnPlayerId: 'player1',
//             nextPlayerId: 'player2',
//             turnTimeRemaining: 60,
//             activeParticipantCount: 2,
//         },
//         participants: [
//             {
//                 id: 'player1',
//                 name: 'Player 1',
//                 avatar: Avatar.BlueArcher,
//                 hasAbandoned: false,
//                 spawnPoint: { row: 0, col: 0 },
//                 position: { row: 0, col: 0 },
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Attack]: 10,
//                     [Attribute.Defense]: 5,
//                     [Attribute.Speed]: 3,
//                 },
//                 maxAttributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Attack]: 10,
//                     [Attribute.Defense]: 5,
//                     [Attribute.Speed]: 3,
//                 },
//                 attributeModifier: Attribute.Attack,
//                 combatsWon: 0,
//                 actionsPerRound: 1,
//             },
//             {
//                 id: 'player2',
//                 name: 'Player 2',
//                 avatar: Avatar.RedPawn,
//                 hasAbandoned: false,
//                 spawnPoint: { row: 0, col: 0 },
//                 position: { row: 0, col: 0 },
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Attack]: 10,
//                     [Attribute.Defense]: 5,
//                     [Attribute.Speed]: 3,
//                 },
//                 maxAttributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Attack]: 10,
//                     [Attribute.Defense]: 5,
//                     [Attribute.Speed]: 3,
//                 },
//                 attributeModifier: Attribute.Attack,
//                 combatsWon: 0,
//                 actionsPerRound: 1,
//             },
//         ],
//         worldMap: {
//             size: GameSize.Medium,
//             terrain: [],
//             objects: [],
//         },
//         onGameEnd: new Subject<void>(),
//         endGame: jest.fn(),
//     };

//     beforeEach(async () => {
//         const loggerMock = {
//             debug: jest.fn(),
//             warn: jest.fn(),
//             error: jest.fn(),
//             log: jest.fn(),
//             verbose: jest.fn(),
//         };

//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 GameStateManager,
//                 {
//                     provide: LiveSessionOrchestrator,
//                     useValue: {
//                         getSession: jest.fn(),
//                         updateSession: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: EventBusService,
//                     useValue: {
//                         emit: jest.fn(),
//                     },
//                 },
//                 {
//                     provide: Logger,
//                     useValue: loggerMock,
//                 },
//             ],
//         }).compile();

//         service = module.get<GameStateManager>(GameStateManager);
//         orchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
//         logger = module.get<Logger>(Logger);
//     });

//     describe('Active Participant Management', () => {
//         beforeEach(() => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
//         });

//         it('should update active participant count successfully', () => {
//             const result = service.updateActiveParticipantCount('test-channel');

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//             expect(logger.debug).toHaveBeenCalledWith('Updated active participant count for channel test-channel: 2');
//         });

//         it('should fail to update active participant count for invalid session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

//             const result = service.updateActiveParticipantCount('test-channel');

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot update state: Session test-channel not found');
//         });

//         it('should warn when no active participants remain', () => {
//             const sessionWithNoActivePlayers = {
//                 ...mockSession,
//                 participants: mockSession.participants.map((p) => ({ ...p, hasAbandoned: true })),
//             };
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithNoActivePlayers);

//             const result = service.updateActiveParticipantCount('test-channel');

//             expect(result).toBe(true);
//             expect(logger.warn).toHaveBeenCalledWith('No active participants remaining');
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should update active participant count correctly when some players abandon', () => {
//             const sessionWithOneAbandonedPlayer = {
//                 ...mockSession,
//                 participants: [mockSession.participants[0], { ...mockSession.participants[1], hasAbandoned: true }],
//             };
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithOneAbandonedPlayer);

//             const result = service.updateActiveParticipantCount('test-channel');

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//             expect(logger.debug).toHaveBeenCalledWith('Updated active participant count for channel test-channel: 1');
//         });
//     });

//     describe('Player Count Management', () => {
//         beforeEach(() => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
//         });

//         it('should update player count successfully', () => {
//             const newCount = 3;
//             const result = service.updatePlayerCount('test-channel', newCount);

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//             expect(logger.debug).toHaveBeenCalledWith(`Updated player count for channel test-channel: ${newCount}`);
//         });

//         it('should fail to update player count for invalid session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

//             const result = service.updatePlayerCount('test-channel', 3);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot update state: Session test-channel not found');
//         });

//         it('should fail to update player count with negative value', () => {
//             const invalidCount = -1;
//             const result = service.updatePlayerCount('test-channel', invalidCount);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith(`Invalid player count: ${invalidCount}`);
//         });

//         it('should fail to update player count exceeding maximum', () => {
//             const excessiveCount = MAX_PLAYERS + 1;
//             const result = service.updatePlayerCount('test-channel', excessiveCount);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith(`Player count exceeds maximum allowed: ${excessiveCount}`);
//         });
//     });

//     describe('Game End Conditions', () => {
//         beforeEach(() => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
//         });

//         it('should detect game end when all players abandon', () => {
//             const sessionWithAllAbandoned = {
//                 ...mockSession,
//                 participants: mockSession.participants.map((p) => ({ ...p, hasAbandoned: true })),
//             };
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithAllAbandoned);

//             const result = service.updateActiveParticipantCount('test-channel');

//             expect(result).toBe(true);
//             expect(logger.warn).toHaveBeenCalledWith('No active participants remaining');
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should detect game end when only one player remains', () => {
//             const sessionWithOneActivePlayer = {
//                 ...mockSession,
//                 participants: [mockSession.participants[0], { ...mockSession.participants[1], hasAbandoned: true }],
//             };
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithOneActivePlayer);

//             const result = service.updateActiveParticipantCount('test-channel');

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//             expect(logger.debug).toHaveBeenCalledWith('Updated active participant count for channel test-channel: 1');
//         });
//     });
// });
