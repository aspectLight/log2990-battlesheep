// import { GameTurnEventType } from '@app/modules/live-session/events/types/game-turn.event-type';
// import { PlayerAbandonmentType, PlayerEventType } from '@app/modules/live-session/events/types/player.event-type';
// import { TimerEventType } from '@app/modules/live-session/events/types/timer.event-type';
// import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
// import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Subject } from 'rxjs';
// import { EventBusService } from './event-bus.service';
// import { GameStateManager } from './game-state-manager.service';
// import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
// import { PlayerManager } from './player-manager.service';
// import { TurnHandlerService } from './turn-handler.service';

// // Constants to avoid magic numbers
// const NEARBY_POSITION = 6;
// const FAR_POSITION = 20;
// const DEFAULT_POSITION = 5;
// const ACTIVE_PLAYER_COUNT = 3;
// const EVENT_SUBSCRIPTION_COUNT = 4;
// const ALTERNATE_POSITION = 8;
// const ABANDONED_POSITION = 7;

// describe('TurnHandlerService', () => {
//     let service: TurnHandlerService;
//     let sessionOrchestratorMock: { getSession: jest.Mock };
//     let gameStateManagerMock: { updateSessionState: jest.Mock; updateTurnState: jest.Mock };
//     let eventBusMock: { emit: jest.Mock; on: jest.Mock };
//     let playerManagerMock: { getPlayer: jest.Mock };
//     let loggerWarnMock: jest.SpyInstance;
//     let loggerLogMock: jest.SpyInstance;

//     // Mock data
//     const mockChannelId = 'test-channel-id';
//     const mockCurrentPlayerId = 'player-1';
//     const mockNextPlayerId = 'player-2';
//     const mockOtherPlayerId = 'player-3';
//     const mockAbandonedPlayerId = 'player-4';
//     const mockHostId = 'host-id';

//     // Create a mock participant
//     const createParticipant = (id: string, position: GridCoordinate, hasAbandoned = false): SessionParticipant => ({
//         id,
//         name: `Player ${id}`,
//         avatar: Avatar.BlueWarrior,
//         spawnPoint: position,
//         position,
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
//         hasAbandoned,
//         combatsWon: 0,
//     });

//     // Create a mock session
//     const createMockSession = (
//         options: {
//             hasClose?: boolean;
//             includeAbandonedPlayer?: boolean;
//             abandonedIsNext?: boolean;
//             nextPlayerId?: string | null;
//             numberOfActivePlayers?: number;
//         } = {},
//     ) => {
//         const {
//             hasClose = true,
//             includeAbandonedPlayer = false,
//             abandonedIsNext = false,
//             nextPlayerId = mockNextPlayerId,
//             numberOfActivePlayers = ACTIVE_PLAYER_COUNT,
//         } = options;

//         const position1 = { row: DEFAULT_POSITION, col: DEFAULT_POSITION };
//         const position2 = { row: ALTERNATE_POSITION, col: ALTERNATE_POSITION };
//         // If hasClose is true, place a player close to player1, otherwise far away
//         const position3 = hasClose ? { row: NEARBY_POSITION, col: NEARBY_POSITION } : { row: FAR_POSITION, col: FAR_POSITION };
//         const position4 = { row: ABANDONED_POSITION, col: ABANDONED_POSITION };

//         const participants = [
//             createParticipant(mockCurrentPlayerId, position1),
//             createParticipant(mockNextPlayerId, position2),
//             createParticipant(mockOtherPlayerId, position3),
//         ];

//         // Add an abandoned player if requested
//         if (includeAbandonedPlayer) {
//             participants.push(createParticipant(mockAbandonedPlayerId, position4, true));
//         }

//         return {
//             roomId: mockChannelId,
//             channelId: mockChannelId,
//             hostId: mockHostId,
//             participants,
//             state: {
//                 currentTurnPlayerId: mockCurrentPlayerId,
//                 nextPlayerId: abandonedIsNext ? mockAbandonedPlayerId : nextPlayerId,
//                 turnTimeRemaining: 30,
//                 activeParticipantCount: numberOfActivePlayers,
//             },
//             config: { size: GameSize.Medium, numberOfPlayers: participants.length },
//             worldMap: { size: GameSize.Medium, terrain: [], objects: [] },
//             onGameEnd: new Subject(),
//             endGame: jest.fn(),
//         };
//     };

//     beforeEach(async () => {
//         // Create mocks with pre-configured behaviors
//         sessionOrchestratorMock = {
//             getSession: jest.fn(),
//         };

//         gameStateManagerMock = {
//             updateSessionState: jest.fn().mockImplementation(() => true),
//             updateTurnState: jest.fn().mockImplementation(() => true),
//         };

//         eventBusMock = {
//             emit: jest.fn(),
//             on: jest.fn(),
//         };

//         playerManagerMock = {
//             getPlayer: jest.fn().mockImplementation(() => createParticipant(mockCurrentPlayerId, { row: DEFAULT_POSITION, col: DEFAULT_POSITION })),
//         };

//         loggerWarnMock = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
//         loggerLogMock = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 TurnHandlerService,
//                 { provide: LiveSessionOrchestrator, useValue: sessionOrchestratorMock },
//                 { provide: GameStateManager, useValue: gameStateManagerMock },
//                 { provide: EventBusService, useValue: eventBusMock },
//                 { provide: PlayerManager, useValue: playerManagerMock },
//             ],
//         }).compile();

//         service = module.get<TurnHandlerService>(TurnHandlerService);

//         // Reset our mocks before each test
//         jest.clearAllMocks();
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('updateNextPlayer', () => {
//         it('should return false if session does not exist', () => {
//             sessionOrchestratorMock.getSession.mockReturnValue(null);
//             const result = service.updateNextPlayer(mockChannelId);
//             expect(result).toBe(false);
//             expect(loggerWarnMock).toHaveBeenCalled();
//         });

//         it('should return true when session exists', () => {
//             const session = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(session);
//             const result = service.updateNextPlayer(mockChannelId);
//             expect(result).toBe(true);
//             expect(gameStateManagerMock.updateSessionState).toHaveBeenCalled();
//         });

//         it('should skip abandoned players when finding next player', () => {
//             const session = createMockSession({
//                 includeAbandonedPlayer: true,
//                 nextPlayerId: mockAbandonedPlayerId,
//             });
//             sessionOrchestratorMock.getSession.mockReturnValue(session);
//             const result = service.updateNextPlayer(mockChannelId);
//             expect(result).toBe(true);
//             expect(gameStateManagerMock.updateSessionState).toHaveBeenCalled();
//         });

//         it('should handle case where all players have abandoned', () => {
//             // Create a session where all but current player have abandoned
//             const session = createMockSession({ numberOfActivePlayers: 1 });
//             session.state.nextPlayerId = null;
//             session.participants.forEach((p) => {
//                 if (p.id !== mockCurrentPlayerId) {
//                     p.hasAbandoned = true;
//                 }
//             });
//             sessionOrchestratorMock.getSession.mockReturnValue(session);
//             const result = service.updateNextPlayer(mockChannelId);
//             expect(result).toBe(true);
//         });
//     });

//     describe('advanceToNextPlayer', () => {
//         it('should return false if session does not exist', () => {
//             sessionOrchestratorMock.getSession.mockReturnValue(null);
//             const result = service.advanceToNextPlayer(mockChannelId);
//             expect(result).toBe(false);
//             expect(loggerWarnMock).toHaveBeenCalled();
//         });

//         it('should return false if next player is not set', () => {
//             const session = createMockSession({ nextPlayerId: null });
//             sessionOrchestratorMock.getSession.mockReturnValue(session);
//             const result = service.advanceToNextPlayer(mockChannelId);
//             expect(result).toBe(false);
//             expect(loggerWarnMock).toHaveBeenCalled();
//         });

//         it('should return true when next player is set', () => {
//             // Setup
//             const session = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(session);
//             // Need to return the session again for the executePlayerTurnChange method
//             sessionOrchestratorMock.getSession.mockReturnValueOnce(session);

//             // Execute
//             const result = service.advanceToNextPlayer(mockChannelId);

//             // Verify
//             expect(result).toBe(true);
//             expect(gameStateManagerMock.updateSessionState).toHaveBeenCalled();
//             expect(eventBusMock.emit).toHaveBeenCalledWith(
//                 GameTurnEventType.CurrentPlayerChanged,
//                 expect.objectContaining({ channelId: mockChannelId }),
//             );
//         });
//     });

//     describe('handleForwardTurn', () => {
//         it('should return false if session does not exist', () => {
//             sessionOrchestratorMock.getSession.mockReturnValue(null);
//             const result = service.handleForwardTurn(mockChannelId, mockCurrentPlayerId);
//             expect(result).toBe(false);
//             expect(loggerWarnMock).toHaveBeenCalled();
//         });

//         it('should return false if player is not the current turn player', () => {
//             const session = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(session);
//             const result = service.handleForwardTurn(mockChannelId, mockNextPlayerId);
//             expect(result).toBe(false);
//             expect(loggerWarnMock).toHaveBeenCalled();
//         });

//         it('should return true for the current player', () => {
//             // Setup
//             const session = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(session);

//             // Execute
//             const result = service.handleForwardTurn(mockChannelId, mockCurrentPlayerId);

//             // Verify
//             expect(result).toBe(true);
//             expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.InternalTimerReset, expect.any(Object));
//             expect(loggerLogMock).toHaveBeenCalled();
//         });
//     });

//     describe('checkAutoEndTurn', () => {
//         it('should do nothing if session does not exist', () => {
//             sessionOrchestratorMock.getSession.mockReturnValue(null);
//             service.checkAutoEndTurn(mockChannelId, mockCurrentPlayerId);
//             expect(loggerWarnMock).toHaveBeenCalled();
//         });

//         it('should do nothing if player is not the current turn player', () => {
//             const session = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(session);
//             service.checkAutoEndTurn(mockChannelId, mockNextPlayerId);
//             // Early return, no logs expected
//             expect(eventBusMock.emit).not.toHaveBeenCalled();
//         });

//         it('should auto-end turn if no players are around the current player', () => {
//             // Setup - create a session with players far away
//             const session = createMockSession({ hasClose: false });
//             sessionOrchestratorMock.getSession.mockReturnValue(session);

//             // Need to return the session again for the handleForwardTurn method
//             sessionOrchestratorMock.getSession.mockReturnValueOnce(session);

//             // Execute
//             service.checkAutoEndTurn(mockChannelId, mockCurrentPlayerId);

//             // Verify - should call handleForwardTurn internally
//             expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.InternalTimerReset, expect.any(Object));
//             expect(loggerLogMock).toHaveBeenCalled();
//         });

//         it('should not auto-end turn if players are nearby', () => {
//             // Setup - create a session with players close by
//             const session = createMockSession({ hasClose: true });
//             sessionOrchestratorMock.getSession.mockReturnValue(session);

//             // Execute
//             service.checkAutoEndTurn(mockChannelId, mockCurrentPlayerId);

//             // Verify - should not call handleForwardTurn
//             expect(eventBusMock.emit).not.toHaveBeenCalled();
//         });

//         it('should auto-end turn if player has no speed', () => {
//             // Setup
//             const session = createMockSession({ hasClose: true });
//             sessionOrchestratorMock.getSession.mockReturnValue(session);
//             sessionOrchestratorMock.getSession.mockReturnValueOnce(session);

//             // Player with zero speed
//             playerManagerMock.getPlayer.mockReturnValueOnce({
//                 ...createParticipant(mockCurrentPlayerId, { row: DEFAULT_POSITION, col: DEFAULT_POSITION }),
//                 attributes: {
//                     [Attribute.Attack]: 10,
//                     [Attribute.Defense]: 10,
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 0, // No speed left
//                 },
//             });

//             // Execute
//             service.checkAutoEndTurn(mockChannelId, mockCurrentPlayerId);

//             // Verify
//             expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.InternalTimerReset, expect.any(Object));
//         });
//     });

//     describe('onModuleInit', () => {
//         it('should subscribe to events', () => {
//             service.onModuleInit();

//             // Verify event subscriptions
//             expect(eventBusMock.on).toHaveBeenCalledTimes(EVENT_SUBSCRIPTION_COUNT);
//             expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.TimerExpired, expect.any(Function));
//             expect(eventBusMock.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function));
//             expect(eventBusMock.on).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Function));
//         });

//         it('should handle timer expiration events', () => {
//             const eventCallback = jest.fn();
//             eventBusMock.on.mockImplementation((eventType, callback) => {
//                 if (eventType === TimerEventType.TimerExpired) {
//                     eventCallback.mockImplementation(callback);
//                 }
//             });

//             service.onModuleInit();

//             // Setup for advanceToNextPlayer to work
//             const session = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(session);
//             sessionOrchestratorMock.getSession.mockReturnValueOnce(session);

//             // Trigger the timer expiration event
//             eventCallback({ channelId: mockChannelId });

//             // Should call advanceToNextPlayer
//             expect(gameStateManagerMock.updateSessionState).toHaveBeenCalled();
//         });

//         it('should handle player abandonment events for current player', () => {
//             const eventCallback = jest.fn();
//             eventBusMock.on.mockImplementation((eventType, callback) => {
//                 if (eventType === PlayerAbandonmentType.PlayerAbandoned) {
//                     eventCallback.mockImplementation(callback);
//                 }
//             });

//             service.onModuleInit();

//             const session = createMockSession();
//             sessionOrchestratorMock.getSession.mockReturnValue(session);

//             // Trigger a player abandonment event for current player
//             eventCallback({
//                 channelId: mockChannelId,
//                 playerId: mockCurrentPlayerId,
//                 isCurrentTurnPlayer: true,
//             });

//             // Should emit timer reset
//             expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.InternalTimerReset, expect.any(Object));
//         });
//     });
// });
