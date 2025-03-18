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

// // Define constants for testing
// const MAX_TURN_TIME = 60;

// describe('GameStateManager - Turn Management', () => {
//     let service: GameStateManager;
//     let orchestrator: LiveSessionOrchestrator;
//     let logger: Logger;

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

//     describe('Turn Player Management', () => {
//         beforeEach(() => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
//         });

//         it('should update current turn player successfully', () => {
//             const result = service.updateCurrentTurnPlayer('test-channel', 'player2');

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//             expect(logger.debug).toHaveBeenCalledWith('Updated current turn player to player2 for channel test-channel');
//         });

//         it('should fail to update turn player for invalid session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

//             const result = service.updateCurrentTurnPlayer('test-channel', 'player2');

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot update state: Session test-channel not found');
//         });

//         it('should fail to update turn player for invalid player ID', () => {
//             const result = service.updateCurrentTurnPlayer('test-channel', 'invalid-player');

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Invalid player ID: invalid-player');
//         });

//         it('should fail to update turn player for abandoned player', () => {
//             const sessionWithAbandonedPlayer = {
//                 ...mockSession,
//                 participants: [...mockSession.participants.slice(0, 1), { ...mockSession.participants[1], hasAbandoned: true }],
//             };
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithAbandonedPlayer);

//             const result = service.updateCurrentTurnPlayer('test-channel', 'player2');

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot set turn to abandoned player: player2');
//         });
//     });

//     describe('Turn Time Management', () => {
//         beforeEach(() => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
//         });

//         it('should update turn state successfully', () => {
//             const turnTime = 30;
//             const result = service.updateTurnState('test-channel', 'player2', turnTime);

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//             expect(logger.debug).toHaveBeenCalledWith(`Updated turn state for channel test-channel: player2, ${turnTime}s`);
//         });

//         it('should fail to update turn state with negative time', () => {
//             const result = service.updateTurnState('test-channel', 'player2', -1);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Turn time cannot be negative');
//         });

//         it('should fail to update turn state with excessive time', () => {
//             const excessiveTime = MAX_TURN_TIME + 1;
//             const result = service.updateTurnState('test-channel', 'player2', excessiveTime);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith(`Turn time exceeds maximum allowed: ${excessiveTime}`);
//         });

//         it('should update turn time remaining successfully', () => {
//             const turnTime = 30;
//             const result = service.updateTurnTimeRemaining('test-channel', turnTime);

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//             expect(logger.debug).toHaveBeenCalledWith(`Updated turn time remaining for channel test-channel: ${turnTime}s`);
//         });

//         it('should fail to update turn time with negative value', () => {
//             const result = service.updateTurnTimeRemaining('test-channel', -1);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Turn time cannot be negative');
//         });

//         it('should fail to update turn time with excessive value', () => {
//             const excessiveTime = MAX_TURN_TIME + 1;
//             const result = service.updateTurnTimeRemaining('test-channel', excessiveTime);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith(`Invalid turn time: ${excessiveTime}`);
//         });
//     });

//     describe('Turn Advancement', () => {
//         beforeEach(() => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(mockSession);
//             jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
//         });

//         it('should advance to next turn successfully', () => {
//             // Create a session where player1 is the current player, so player2 should be next
//             const sessionWithPlayer1Current = {
//                 ...mockSession,
//                 state: {
//                     ...mockSession.state,
//                     currentTurnPlayerId: 'player1',
//                 },
//             };
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithPlayer1Current);

//             const turnTime = 60;
//             const result = service.advanceToNextTurn('test-channel', turnTime);

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//             expect(logger.debug).toHaveBeenCalledWith(`Advanced turn for channel test-channel: player2, ${turnTime}s`);
//         });

//         it('should fail to advance turn for invalid session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

//             const result = service.advanceToNextTurn('test-channel', 60);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot advance turn: Session test-channel not found');
//         });

//         it('should fail to advance turn with no active players', () => {
//             const sessionWithNoActivePlayers = {
//                 ...mockSession,
//                 state: { ...mockSession.state, activeParticipantCount: 0 },
//             };
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithNoActivePlayers);

//             const result = service.advanceToNextTurn('test-channel', 60);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot advance turn: No active players in session test-channel');
//         });

//         it('should fail to advance turn with only one active player', () => {
//             const sessionWithOneActivePlayer = {
//                 ...mockSession,
//                 state: { ...mockSession.state, activeParticipantCount: 1 },
//             };
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithOneActivePlayer);

//             const result = service.advanceToNextTurn('test-channel', 60);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot advance turn: Only one active player remaining');
//         });

//         it('should fail to advance turn when all players have abandoned', () => {
//             const sessionWithAllAbandoned = {
//                 ...mockSession,
//                 participants: mockSession.participants.map((p) => ({ ...p, hasAbandoned: true })),
//             };
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithAllAbandoned);

//             const result = service.advanceToNextTurn('test-channel', 60);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot advance turn: Game has ended');
//         });
//     });
// });
