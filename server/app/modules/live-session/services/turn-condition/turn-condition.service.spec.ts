/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
import { CombatEndedEvent, MovementCompletedEvent, PlayerAbandonedEvent } from '@app/modules/live-session/events/event-payloads';
import {
    CombatEndReasonType,
    CombatEventType,
    PlayerAbandonmentType,
    PlayerEventType,
    TimerEventType,
} from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { GameplayActionTrackerService } from '@app/modules/live-session/services/gameplay-action-tracker/gameplay-action-tracker.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { TurnTransitionService } from '@app/modules/live-session/services/turn-transition/turn-transition.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { TurnConditionService } from './turn-condition.service';

describe('TurnConditionService', () => {
    let service: TurnConditionService;
    let sessionOrchestrator: LiveSessionOrchestrator;
    let eventBus: EventBusService;
    let playerManager: PlayerManager;
    let turnTransition: TurnTransitionService;
    let gameplayActionTracker: GameplayActionTrackerService;

    // Mock data
    const mockChannelId = 'test-channel-id';
    const mockPlayerId = 'player1';
    const mockNextPlayerId = 'player2';
    const mockFinalPosition: GridCoordinate = { row: 5, col: 5 };

    // Mock session and player
    const mockSession: Partial<LiveSession> = {
        channelId: mockChannelId,
        state: {
            currentTurnPlayerId: mockPlayerId,
            nextPlayerId: mockNextPlayerId,
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
    };

    const mockPlayer: SessionParticipant = {
        id: mockPlayerId,
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 0, col: 0 },
        position: { row: 0, col: 0 },
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Speed]: 5,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 8,
            [Attribute.Health]: 100,
        },
        maxAttributes: {
            [Attribute.Speed]: 10,
            [Attribute.Attack]: 15,
            [Attribute.Defense]: 12,
            [Attribute.Health]: 120,
        },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 1,
        inventory: [],
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TurnConditionService,
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn().mockImplementation((channelId) => {
                            return channelId === mockChannelId ? mockSession : undefined;
                        }),
                    },
                },
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn(),
                        emit: jest.fn(),
                    },
                },
                {
                    provide: PlayerManager,
                    useValue: {
                        getPlayer: jest.fn().mockImplementation((channelId, playerId) => {
                            return playerId === mockPlayerId ? mockPlayer : undefined;
                        }),
                    },
                },
                {
                    provide: TurnTransitionService,
                    useValue: {
                        advanceToNextPlayer: jest.fn(),
                        updateNextPlayer: jest.fn(),
                    },
                },
                {
                    provide: GameplayActionTrackerService,
                    useValue: {
                        playerHasAvailableActions: jest.fn().mockReturnValue(true),
                    },
                },
            ],
        }).compile();

        service = module.get<TurnConditionService>(TurnConditionService);
        sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
        eventBus = module.get<EventBusService>(EventBusService);
        playerManager = module.get<PlayerManager>(PlayerManager);
        turnTransition = module.get<TurnTransitionService>(TurnTransitionService);
        gameplayActionTracker = module.get<GameplayActionTrackerService>(GameplayActionTrackerService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('onModuleInit', () => {
        it('should set up event handlers', () => {
            service.onModuleInit();

            expect(eventBus.on).toHaveBeenCalledWith(TimerEventType.TimerExpired, expect.any(Function));
            expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function));
            expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.MovementCompleted, expect.any(Function));
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.CombatEnded, expect.any(Function));
        });
    });

    describe('handleForwardTurn', () => {
        it('should emit timer reset event for the current player', () => {
            const result = service.handleForwardTurn(mockChannelId, mockPlayerId);

            expect(result).toBe(true);
            expect(eventBus.emit).toHaveBeenCalledWith(
                TimerEventType.InternalTimerReset,
                expect.objectContaining({
                    channelId: mockChannelId,
                    newTime: TIMER_CONSTANTS.transitionThresholdSec,
                }),
            );
        });

        it('should return false if session does not exist', () => {
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            const result = service.handleForwardTurn(mockChannelId, mockPlayerId);

            expect(result).toBe(false);
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should return false if player is not the current turn player', () => {
            const result = service.handleForwardTurn(mockChannelId, 'different-player');

            expect(result).toBe(false);
            expect(eventBus.emit).not.toHaveBeenCalled();
        });
    });

    describe('setupCombatCompletionHandler', () => {
        it('should handle combat completion when loser is current turn player', () => {
            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the combat completion callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === CombatEventType.CombatEnded);
            const combatCompletionCallback = onCall[1];

            // Prepare combat ended event where current player is the loser
            const combatEndedEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                attackerId: mockNextPlayerId,
                defenderId: mockPlayerId, // Current player is defender
                endReason: CombatEndReasonType.PlayerVictory,
                winnerId: mockNextPlayerId,
                loserId: mockPlayerId, // Current player lost
            };

            // Call the callback
            combatCompletionCallback(combatEndedEvent);

            // Verify turn was advanced
            expect(turnTransition.advanceToNextPlayer).toHaveBeenCalledWith(mockChannelId);
        });

        it('should not advance turn if loser is not current turn player', () => {
            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the combat completion callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === CombatEventType.CombatEnded);
            const combatCompletionCallback = onCall[1];

            // Prepare combat ended event where another player is the loser
            const combatEndedEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                attackerId: mockPlayerId, // Current player is attacker
                defenderId: mockNextPlayerId,
                endReason: CombatEndReasonType.PlayerVictory,
                winnerId: mockPlayerId,
                loserId: mockNextPlayerId, // Next player lost
            };

            // Reset previous mock calls
            jest.clearAllMocks();

            // Call the callback
            combatCompletionCallback(combatEndedEvent);

            // Verify turn was not advanced
            expect(turnTransition.advanceToNextPlayer).not.toHaveBeenCalled();
        });

        it('should not advance turn if loserId is not provided', () => {
            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the combat completion callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === CombatEventType.CombatEnded);
            const combatCompletionCallback = onCall[1];

            // Prepare combat ended event with no loserId
            const combatEndedEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                attackerId: mockPlayerId,
                defenderId: mockNextPlayerId,
                endReason: CombatEndReasonType.PlayerEvasion,
                // No loserId provided
            };

            // Reset previous mock calls
            jest.clearAllMocks();

            // Call the callback
            combatCompletionCallback(combatEndedEvent);

            // Verify turn was not advanced
            expect(turnTransition.advanceToNextPlayer).not.toHaveBeenCalled();
        });

        it('should not advance turn if session does not exist', () => {
            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Mock session not found
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            // Find the combat completion callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === CombatEventType.CombatEnded);
            const combatCompletionCallback = onCall[1];

            // Prepare combat ended event
            const combatEndedEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                attackerId: mockNextPlayerId,
                defenderId: mockPlayerId,
                endReason: CombatEndReasonType.PlayerVictory,
                winnerId: mockNextPlayerId,
                loserId: mockPlayerId,
            };

            // Reset previous mock calls
            jest.clearAllMocks();

            // Call the callback
            combatCompletionCallback(combatEndedEvent);

            // Verify turn was not advanced
            expect(turnTransition.advanceToNextPlayer).not.toHaveBeenCalled();
        });

        it('should directly test handleCombatCompletion when loser is current player', () => {
            // Create combat event where current player is the loser
            const combatEndedEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                attackerId: mockNextPlayerId,
                defenderId: mockPlayerId,
                endReason: CombatEndReasonType.PlayerVictory,
                winnerId: mockNextPlayerId,
                loserId: mockPlayerId,
            };

            // Call private method directly
            (service as any).handleCombatCompletion(combatEndedEvent);

            // Verify turn was advanced
            expect(turnTransition.advanceToNextPlayer).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('setupTimerExpirationHandler', () => {
        it('should handle timer expiration by advancing to next player', () => {
            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the timer expiration callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === TimerEventType.TimerExpired);
            const timerExpiredCallback = onCall[1];

            // Call the callback
            timerExpiredCallback({ channelId: mockChannelId, type: TimerEventType.TimerExpired });

            // Verify turn transition was called
            expect(turnTransition.advanceToNextPlayer).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('setupPlayerAbandonmentHandler', () => {
        it('should handle current player abandonment by adjusting timer', () => {
            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the player abandonment callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === PlayerAbandonmentType.PlayerAbandoned);
            const abandonmentCallback = onCall[1];

            // Prepare abandonment event for current player
            const abandonmentEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: true,
            };

            // Call the callback
            abandonmentCallback(abandonmentEvent);

            // Verify timer was adjusted
            expect(eventBus.emit).toHaveBeenCalledWith(
                TimerEventType.InternalTimerReset,
                expect.objectContaining({
                    channelId: mockChannelId,
                    newTime: TIMER_CONSTANTS.transitionThresholdSec,
                }),
            );
        });

        it('should handle current player abandonment when session does not exist', () => {
            // Mock session not found for this specific test
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            // Prepare abandonment event for current player
            const abandonmentEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: true,
            };

            // Call private method directly
            (service as any).handleCurrentPlayerAbandonment(abandonmentEvent);

            // Verify no timer adjustments were made
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should not adjust timer if current time is already below threshold', () => {
            // Set current time to below threshold
            (mockSession.state as any).turnTimeRemaining = TIMER_CONSTANTS.transitionThresholdSec - 1;

            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the player abandonment callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === PlayerAbandonmentType.PlayerAbandoned);
            const abandonmentCallback = onCall[1];

            // Prepare abandonment event for current player
            const abandonmentEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: true,
            };

            // Reset mock to track new calls
            jest.clearAllMocks();

            // Call the callback
            abandonmentCallback(abandonmentEvent);

            // Verify timer was not adjusted
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should update next player if abandoned player is the next player', () => {
            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the player abandonment callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === PlayerAbandonmentType.PlayerAbandoned);
            const abandonmentCallback = onCall[1];

            // Prepare abandonment event for next player
            const abandonmentEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockNextPlayerId,
                isCurrentTurnPlayer: false,
            };

            // Call the callback
            abandonmentCallback(abandonmentEvent);

            // Verify next player was updated
            expect(turnTransition.updateNextPlayer).toHaveBeenCalledWith(mockChannelId);
        });

        it('should do nothing if session does not exist', () => {
            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the player abandonment callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === PlayerAbandonmentType.PlayerAbandoned);
            const abandonmentCallback = onCall[1];

            // Mock session not found
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(undefined);

            // Prepare abandonment event
            const abandonmentEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockNextPlayerId,
                isCurrentTurnPlayer: false,
            };

            // Call the callback
            abandonmentCallback(abandonmentEvent);

            // Verify no further actions were taken
            expect(turnTransition.updateNextPlayer).not.toHaveBeenCalled();
        });

        it('should directly test adjustTimerForAbandonedPlayer when time is below threshold', () => {
            // Call private method directly with a time below threshold
            const belowThreshold = TIMER_CONSTANTS.transitionThresholdSec - 1;
            (service as any).adjustTimerForAbandonedPlayer(mockChannelId, belowThreshold);

            // Verify timer was not adjusted
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should directly test adjustTimerForAbandonedPlayer when time is above threshold', () => {
            // Call private method directly with a time above threshold
            const aboveThreshold = TIMER_CONSTANTS.transitionThresholdSec + 1;
            (service as any).adjustTimerForAbandonedPlayer(mockChannelId, aboveThreshold);

            // Verify timer was adjusted
            expect(eventBus.emit).toHaveBeenCalledWith(
                TimerEventType.InternalTimerReset,
                expect.objectContaining({
                    channelId: mockChannelId,
                    newTime: TIMER_CONSTANTS.transitionThresholdSec,
                }),
            );
        });

        it('should directly test adjustTimerForAbandonedPlayer when time equals threshold', () => {
            // Call private method directly with a time exactly at threshold
            const exactThreshold = TIMER_CONSTANTS.transitionThresholdSec;

            // Reset previous calls to ensure clean test
            jest.clearAllMocks();

            // Call the method with the exact threshold value
            (service as any).adjustTimerForAbandonedPlayer(mockChannelId, exactThreshold);

            // Verify timer was not adjusted (condition is strictly greater than)
            expect(eventBus.emit).not.toHaveBeenCalled();
        });
    });

    describe('setupPlayerPositionHandler', () => {
        it('should check auto end turn when movement is completed', () => {
            // Create an exhausted player with no speed and no actions
            const exhaustedPlayer: SessionParticipant = {
                ...mockPlayer,
                attributes: {
                    ...mockPlayer.attributes,
                    [Attribute.Speed]: 0,
                },
                actionsPerRound: 0,
            };

            // Mock necessary methods to ensure validateTurnState and checkPlayerResourcesExhausted return true
            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(exhaustedPlayer);
            jest.spyOn(gameplayActionTracker, 'playerHasAvailableActions').mockReturnValue(false);
            jest.spyOn(service as any, 'validateTurnState').mockReturnValue(true);
            jest.spyOn(service as any, 'checkPlayerResourcesExhausted').mockReturnValue(true);

            // Spy on handleForwardTurn to verify it's called
            const handleForwardTurnSpy = jest.spyOn(service, 'handleForwardTurn').mockReturnValue(true);

            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Directly call the private checkAutoEndTurn method
            (service as any).checkAutoEndTurn(mockChannelId, mockPlayerId);

            // Verify handleForwardTurn was called
            expect(handleForwardTurnSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
        });

        it('should auto end turn when movement is completed', () => {
            // Create an exhausted player with no speed and no actions
            const exhaustedPlayer: SessionParticipant = {
                ...mockPlayer,
                attributes: {
                    ...mockPlayer.attributes,
                    [Attribute.Speed]: 0,
                },
                actionsPerRound: 0,
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(exhaustedPlayer);
            jest.spyOn(gameplayActionTracker, 'playerHasAvailableActions').mockReturnValue(false);
            jest.spyOn(service as any, 'validateTurnState').mockReturnValue(true);
            jest.spyOn(service as any, 'checkPlayerResourcesExhausted').mockReturnValue(true);

            // Mock handleForwardTurn to prevent issues with other mocks
            jest.spyOn(service, 'handleForwardTurn').mockReturnValue(true);

            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the movement completed callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === PlayerEventType.MovementCompleted);
            const movementCallback = onCall[1];

            // Prepare movement event
            const movementEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: mockFinalPosition,
            };

            // Reset spies before calling the callback
            jest.clearAllMocks();
            const checkAutoEndTurnSpy = jest.spyOn(service as any, 'checkAutoEndTurn');

            // Call the callback
            movementCallback(movementEvent);

            // Verify checkAutoEndTurn was called with correct params
            expect(checkAutoEndTurnSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
        });

        it('should not auto end turn if player has speed remaining', () => {
            // Make a player with remaining speed
            const playerWithSpeed: SessionParticipant = {
                ...mockPlayer,
                attributes: {
                    ...mockPlayer.attributes,
                    [Attribute.Speed]: 1,
                },
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValueOnce(playerWithSpeed);

            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the movement completed callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === PlayerEventType.MovementCompleted);
            const movementCallback = onCall[1];

            // Prepare movement event
            const movementEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: mockFinalPosition,
            };

            // Clear previous calls
            jest.clearAllMocks();

            // Call the callback
            movementCallback(movementEvent);

            // Verify forward turn was not called
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should not auto end turn if player has available actions', () => {
            // Make a player with no speed but available actions
            const playerWithNoSpeed: SessionParticipant = {
                ...mockPlayer,
                attributes: {
                    ...mockPlayer.attributes,
                    [Attribute.Speed]: 0,
                },
                actionsPerRound: 1,
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValueOnce(playerWithNoSpeed);
            jest.spyOn(gameplayActionTracker, 'playerHasAvailableActions').mockReturnValueOnce(true);

            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the movement completed callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === PlayerEventType.MovementCompleted);
            const movementCallback = onCall[1];

            // Prepare movement event
            const movementEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: mockFinalPosition,
            };

            // Clear previous calls
            jest.clearAllMocks();

            // Call the callback
            movementCallback(movementEvent);

            // Verify forward turn was not called
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should not auto end turn if player is not current turn player', () => {
            // Manually call onModuleInit to set up handlers
            service.onModuleInit();

            // Find the movement completed callback
            const onCall = (eventBus.on as jest.Mock).mock.calls.find((call) => call[0] === PlayerEventType.MovementCompleted);
            const movementCallback = onCall[1];

            // Prepare movement event for different player
            const movementEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId: mockChannelId,
                playerId: 'different-player',
                finalPosition: mockFinalPosition,
            };

            // Call the callback
            movementCallback(movementEvent);

            // Verify no action was taken
            expect(eventBus.emit).not.toHaveBeenCalled();
        });
    });

    describe('validateTurnState', () => {
        it('should return false if session does not exist', () => {
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            // Call private method through type casting
            const result = (service as any).validateTurnState(mockChannelId, mockPlayerId);

            expect(result).toBe(false);
        });

        it('should return false if player is not current turn player', () => {
            // Call private method through type casting
            const result = (service as any).validateTurnState(mockChannelId, 'different-player');

            expect(result).toBe(false);
        });

        it('should return false if player does not exist', () => {
            jest.spyOn(playerManager, 'getPlayer').mockReturnValueOnce(undefined);

            // Call private method through type casting
            const result = (service as any).validateTurnState(mockChannelId, mockPlayerId);

            expect(result).toBe(false);
        });

        it('should return true for valid state', () => {
            // Call private method through type casting
            const result = (service as any).validateTurnState(mockChannelId, mockPlayerId);

            expect(result).toBe(true);
        });
    });

    describe('checkPlayerResourcesExhausted', () => {
        it('should return true when player has no speed and no actions', () => {
            // Create an exhausted player with no speed and no actions
            const exhaustedPlayer: SessionParticipant = {
                ...mockPlayer,
                attributes: {
                    ...mockPlayer.attributes,
                    [Attribute.Speed]: 0,
                },
                actionsPerRound: 0,
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValueOnce(exhaustedPlayer);
            jest.spyOn(gameplayActionTracker, 'playerHasAvailableActions').mockReturnValueOnce(false);

            // Call private method through type casting
            const result = (service as any).checkPlayerResourcesExhausted(mockChannelId, mockPlayerId);

            expect(result).toBe(true);
        });

        it('should return true when player has no speed and no available actions', () => {
            // Create a player with no speed but with actions
            const exhaustedPlayer: SessionParticipant = {
                ...mockPlayer,
                attributes: {
                    ...mockPlayer.attributes,
                    [Attribute.Speed]: 0,
                },
                actionsPerRound: 1,
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValueOnce(exhaustedPlayer);
            jest.spyOn(gameplayActionTracker, 'playerHasAvailableActions').mockReturnValueOnce(false);

            // Call private method through type casting
            const result = (service as any).checkPlayerResourcesExhausted(mockChannelId, mockPlayerId);

            expect(result).toBe(true);
        });

        it('should return false when player has speed', () => {
            // Create a player with speed
            const playerWithSpeed: SessionParticipant = {
                ...mockPlayer,
                attributes: {
                    ...mockPlayer.attributes,
                    [Attribute.Speed]: 1,
                },
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValueOnce(playerWithSpeed);

            // Call private method through type casting
            const result = (service as any).checkPlayerResourcesExhausted(mockChannelId, mockPlayerId);

            expect(result).toBe(false);
        });

        it('should return false when player has no speed but has actions and available actions', () => {
            // Create a player with no speed but with actions
            const playerWithActions: SessionParticipant = {
                ...mockPlayer,
                attributes: {
                    ...mockPlayer.attributes,
                    [Attribute.Speed]: 0,
                },
                actionsPerRound: 1,
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValueOnce(playerWithActions);
            jest.spyOn(gameplayActionTracker, 'playerHasAvailableActions').mockReturnValueOnce(true);

            // Call private method through type casting
            const result = (service as any).checkPlayerResourcesExhausted(mockChannelId, mockPlayerId);

            expect(result).toBe(false);
        });
    });

    describe('checkAutoEndTurn', () => {
        it('should call handleForwardTurn when resources are exhausted', () => {
            // Create an exhausted player
            const exhaustedPlayer: SessionParticipant = {
                ...mockPlayer,
                attributes: {
                    ...mockPlayer.attributes,
                    [Attribute.Speed]: 0,
                },
                actionsPerRound: 0,
            };

            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(exhaustedPlayer);
            jest.spyOn(gameplayActionTracker, 'playerHasAvailableActions').mockReturnValue(false);

            // Spy on handleForwardTurn
            const handleForwardTurnSpy = jest.spyOn(service, 'handleForwardTurn');

            // Call private method through type casting
            (service as any).checkAutoEndTurn(mockChannelId, mockPlayerId);

            // Verify handleForwardTurn was called
            expect(handleForwardTurnSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
        });

        it('should not call handleForwardTurn when validateTurnState returns false', () => {
            // Mock validateTurnState to return false
            jest.spyOn(service as any, 'validateTurnState').mockReturnValue(false);

            // Spy on handleForwardTurn
            const handleForwardTurnSpy = jest.spyOn(service, 'handleForwardTurn');

            // Call private method through type casting
            (service as any).checkAutoEndTurn(mockChannelId, mockPlayerId);

            // Verify handleForwardTurn was not called
            expect(handleForwardTurnSpy).not.toHaveBeenCalled();
        });

        it('should not call handleForwardTurn when resources are not exhausted', () => {
            // Mock checkPlayerResourcesExhausted to return false
            jest.spyOn(service as any, 'checkPlayerResourcesExhausted').mockReturnValue(false);

            // Spy on handleForwardTurn
            const handleForwardTurnSpy = jest.spyOn(service, 'handleForwardTurn');

            // Call private method through type casting
            (service as any).checkAutoEndTurn(mockChannelId, mockPlayerId);

            // Verify handleForwardTurn was not called
            expect(handleForwardTurnSpy).not.toHaveBeenCalled();
        });
    });
});
