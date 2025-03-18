// import { GameStateEventType } from '@app/modules/live-session/events/types/game-state.event-type';
// import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Subject } from 'rxjs';
// import { EventBusService } from './event-bus.service';
// import { GameStateManager } from './game-state-manager.service';
// import { LiveSessionOrchestrator } from './live-session-orchestrator.service';

// describe('GameStateManager', () => {
//     let service: GameStateManager;
//     let orchestrator: LiveSessionOrchestrator;
//     let eventBus: EventBusService;
//     let logger: Logger;
//     let loggerMock: Record<string, jest.Mock>;

//     // Constants from the service
//     const MAX_TURN_TIME_SECONDS = 60;
//     const MAX_PLAYERS = 4;
//     const DEFAULT_TURN_TIME = MAX_TURN_TIME_SECONDS;
//     const HALF_TURN_TIME = MAX_TURN_TIME_SECONDS / 2;
//     const VALID_PLAYER_COUNT = 3;
//     const PARTICIPANT_HEALTH = 100;
//     const PARTICIPANT_ATTACK = 10;
//     const PARTICIPANT_DEFENSE = 5;
//     const PARTICIPANT_SPEED = 3;
//     const ACTIVE_PARTICIPANTS = 2;
//     const DEFAULT_GRID_POSITION = { row: 0, col: 0 };

//     const createMockSession = (overrides = {}): LiveSession => ({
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
//             turnTimeRemaining: MAX_TURN_TIME_SECONDS,
//             activeParticipantCount: ACTIVE_PARTICIPANTS,
//             debugModeEnabled: false,
//         },
//         participants: [
//             {
//                 id: 'player1',
//                 name: 'Player 1',
//                 avatar: Avatar.BlueArcher,
//                 hasAbandoned: false,
//                 spawnPoint: DEFAULT_GRID_POSITION,
//                 position: DEFAULT_GRID_POSITION,
//                 attributes: {
//                     [Attribute.Health]: PARTICIPANT_HEALTH,
//                     [Attribute.Attack]: PARTICIPANT_ATTACK,
//                     [Attribute.Defense]: PARTICIPANT_DEFENSE,
//                     [Attribute.Speed]: PARTICIPANT_SPEED,
//                 },
//                 maxAttributes: {
//                     [Attribute.Health]: PARTICIPANT_HEALTH,
//                     [Attribute.Attack]: PARTICIPANT_ATTACK,
//                     [Attribute.Defense]: PARTICIPANT_DEFENSE,
//                     [Attribute.Speed]: PARTICIPANT_SPEED,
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
//                 spawnPoint: DEFAULT_GRID_POSITION,
//                 position: DEFAULT_GRID_POSITION,
//                 attributes: {
//                     [Attribute.Health]: PARTICIPANT_HEALTH,
//                     [Attribute.Attack]: PARTICIPANT_ATTACK,
//                     [Attribute.Defense]: PARTICIPANT_DEFENSE,
//                     [Attribute.Speed]: PARTICIPANT_SPEED,
//                 },
//                 maxAttributes: {
//                     [Attribute.Health]: PARTICIPANT_HEALTH,
//                     [Attribute.Attack]: PARTICIPANT_ATTACK,
//                     [Attribute.Defense]: PARTICIPANT_DEFENSE,
//                     [Attribute.Speed]: PARTICIPANT_SPEED,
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
//         ...overrides,
//     });

//     beforeEach(async () => {
//         loggerMock = {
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
//         eventBus = module.get<EventBusService>(EventBusService);
//         logger = module.get<Logger>(Logger);

//         jest.spyOn(orchestrator, 'getSession').mockReturnValue(createMockSession());
//         jest.spyOn(orchestrator, 'updateSession').mockReturnValue(true);
//     });

//     afterEach(() => {
//         jest.clearAllMocks();
//     });

//     describe('Game State Management', () => {
//         it('should initialize game state', () => {
//             service.initializeGameState('test-channel');
//             expect(logger.debug).toHaveBeenCalledWith('Initialized game state for channel: test-channel');
//             expect(service.getGameState('test-channel')).toEqual({});
//         });

//         it('should update game state and emit event', () => {
//             service.updateGameState('test-channel');
//             expect(logger.debug).toHaveBeenCalledWith('Updated game state for channel: test-channel');
//             expect(eventBus.emit).toHaveBeenCalledWith(GameStateEventType.GameEnded, { channelId: 'test-channel' });
//         });

//         it('should get game state', () => {
//             service.initializeGameState('test-channel');
//             const state = service.getGameState('test-channel');
//             expect(state).toEqual({});
//             expect(logger.debug).toHaveBeenCalledWith('Retrieved game state for channel: test-channel');
//         });

//         it('should return undefined for non-existent game state', () => {
//             const state = service.getGameState('non-existent');
//             expect(state).toBeUndefined();
//             expect(logger.debug).toHaveBeenCalledWith('Retrieved game state for channel: non-existent');
//         });
//     });

//     describe('Session State Management', () => {
//         it('should update session state successfully', () => {
//             const result = service.updateSessionState('test-channel', (state) => {
//                 state.turnTimeRemaining = HALF_TURN_TIME;
//                 return state;
//             });

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should fail to update session state for invalid session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);

//             const result = service.updateSessionState('invalid-channel', (state) => state);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot update state: Session invalid-channel not found');
//         });

//         it('should fail to update session state with invalid state', () => {
//             const updateFn = () => null as unknown as SessionState;
//             const result = service.updateSessionState('test-channel', updateFn);

//             expect(result).toBe(false);
//             expect(logger.error).toHaveBeenCalledWith('Invalid state update: State cannot be null');
//         });

//         it('should fail to update session state when validation fails', () => {
//             const result = service.updateSessionState('test-channel', (state) => {
//                 const { ...validProps } = state;
//                 return { ...validProps, currentTurnPlayerId: undefined };
//             });

//             expect(result).toBe(false);
//             expect(loggerMock.error).toHaveBeenCalled();
//         });

//         it('should handle errors during state update', () => {
//             const result = service.updateSessionState('test-channel', () => {
//                 throw new Error('Test error');
//             });

//             expect(result).toBe(false);
//             expect(logger.error).toHaveBeenCalledWith('Error updating session state: Test error');
//         });
//     });

//     describe('Turn Management', () => {
//         it('should update current turn player successfully', () => {
//             const result = service.updateCurrentTurnPlayer('test-channel', 'player2');

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should fail to update turn player for non-existent session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);
//             const result = service.updateCurrentTurnPlayer('invalid-channel', 'player1');

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot update state: Session invalid-channel not found');
//         });

//         it('should fail to update turn player for non-existent player', () => {
//             const result = service.updateCurrentTurnPlayer('test-channel', 'non-existent');

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Invalid player ID: non-existent');
//         });

//         it('should fail to update turn player for abandoned player', () => {
//             const sessionWithAbandonedPlayer = createMockSession();
//             sessionWithAbandonedPlayer.participants[1].hasAbandoned = true;
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithAbandonedPlayer);

//             const result = service.updateCurrentTurnPlayer('test-channel', 'player2');

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot set turn to abandoned player: player2');
//         });

//         it('should update turn state with valid parameters', () => {
//             const result = service.updateTurnState('test-channel', 'player2', HALF_TURN_TIME);

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should fail to update turn state with negative time', () => {
//             const result = service.updateTurnState('test-channel', 'player2', -1);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Turn time cannot be negative');
//         });

//         it('should fail to update turn state with excessive time', () => {
//             const result = service.updateTurnState('test-channel', 'player2', MAX_TURN_TIME_SECONDS + 1);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith(`Turn time exceeds maximum allowed: ${MAX_TURN_TIME_SECONDS + 1}`);
//         });

//         it('should update turn time remaining with valid time', () => {
//             const result = service.updateTurnTimeRemaining('test-channel', HALF_TURN_TIME);

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should fail to update turn time with negative value', () => {
//             const result = service.updateTurnTimeRemaining('test-channel', -1);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Turn time cannot be negative');
//         });

//         it('should fail to update turn time with excessive value', () => {
//             const result = service.updateTurnTimeRemaining('test-channel', MAX_TURN_TIME_SECONDS + 1);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith(`Invalid turn time: ${MAX_TURN_TIME_SECONDS + 1}`);
//         });
//     });

//     describe('Participant Management', () => {
//         it('should update active participant count', () => {
//             const result = service.updateActiveParticipantCount('test-channel');

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should log warning for zero active participants', () => {
//             const sessionWithAllAbandoned = createMockSession();
//             sessionWithAllAbandoned.participants.forEach((p) => (p.hasAbandoned = true));
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithAllAbandoned);

//             const result = service.updateActiveParticipantCount('test-channel');

//             expect(result).toBe(true);
//             expect(logger.warn).toHaveBeenCalledWith('No active participants remaining');
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should fail to update active participant count for non-existent session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);
//             const result = service.updateActiveParticipantCount('invalid-channel');

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot update state: Session invalid-channel not found');
//         });

//         it('should update player count with valid count', () => {
//             const result = service.updatePlayerCount('test-channel', VALID_PLAYER_COUNT);

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should fail to update player count with negative value', () => {
//             const result = service.updatePlayerCount('test-channel', -1);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Invalid player count: -1');
//         });

//         it('should fail to update player count with excessive value', () => {
//             const result = service.updatePlayerCount('test-channel', MAX_PLAYERS + 1);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith(`Player count exceeds maximum allowed: ${MAX_PLAYERS + 1}`);
//         });

//         it('should fail to update player count for non-existent session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);
//             const result = service.updatePlayerCount('invalid-channel', VALID_PLAYER_COUNT);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot update state: Session invalid-channel not found');
//         });
//     });

//     describe('Turn Advancement', () => {
//         it('should advance to next turn with valid parameters', () => {
//             const result = service.advanceToNextTurn('test-channel', DEFAULT_TURN_TIME);

//             expect(result).toBe(true);
//             expect(orchestrator.updateSession).toHaveBeenCalled();
//         });

//         it('should fail to advance turn for non-existent session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);
//             const result = service.advanceToNextTurn('invalid-channel', DEFAULT_TURN_TIME);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot advance turn: Session invalid-channel not found');
//         });

//         it('should fail to advance turn with zero active participants', () => {
//             const sessionWithZeroActiveCount = createMockSession();
//             sessionWithZeroActiveCount.state.activeParticipantCount = 0;
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithZeroActiveCount);

//             const result = service.advanceToNextTurn('test-channel', DEFAULT_TURN_TIME);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot advance turn: No active players in session test-channel');
//         });

//         it('should fail to advance turn with one active participant', () => {
//             const sessionWithOneActiveCount = createMockSession();
//             sessionWithOneActiveCount.state.activeParticipantCount = 1;
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithOneActiveCount);

//             const result = service.advanceToNextTurn('test-channel', DEFAULT_TURN_TIME);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot advance turn: Only one active player remaining');
//         });

//         it('should fail to advance turn when all players have abandoned', () => {
//             const sessionWithAllAbandoned = createMockSession();
//             sessionWithAllAbandoned.participants.forEach((p) => (p.hasAbandoned = true));
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(sessionWithAllAbandoned);

//             const result = service.advanceToNextTurn('test-channel', DEFAULT_TURN_TIME);

//             expect(result).toBe(false);
//             expect(logger.warn).toHaveBeenCalledWith('Cannot advance turn: Game has ended');
//         });
//     });

//     describe('Session Access', () => {
//         it('should get session state', () => {
//             const session = service.getSessionState('test-channel');

//             expect(session).not.toBeNull();
//             expect(session).toBe(orchestrator.getSession('test-channel'));
//         });

//         it('should return null for non-existent session', () => {
//             jest.spyOn(orchestrator, 'getSession').mockReturnValue(null);
//             const session = service.getSessionState('non-existent');

//             expect(session).toBeNull();
//         });
//     });
// });
