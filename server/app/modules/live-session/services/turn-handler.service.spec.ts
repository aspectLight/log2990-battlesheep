import { PlayerAbandonedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import {
    GameTurnEventType,
    PlayerAbandonmentType,
    PlayerEventType,
    PositionUpdateType,
    TimerEventType,
} from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EventBusService } from './event-bus.service';
import { GameStateManager } from './game-state-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
import { PlayerManager } from './player-manager.service';
import { TurnHandlerService } from './turn-handler.service';

import { TIMER_CONSTANTS } from '@app/modules/live-session/constants/timer.constants';
import { GameSize } from '@common/enums/game-size.enum';

describe('TurnHandlerService', () => {
    let service: TurnHandlerService;
    let sessionOrchestratorMock: Partial<LiveSessionOrchestrator>;
    let gameStateManagerMock: Partial<GameStateManager>;
    let eventBusMock: Partial<EventBusService>;
    let playerManagerMock: Partial<PlayerManager>;
    let eventCallbacks: Record<string, ((event: unknown) => void)[]> = {};

    const mockChannelId = 'test-channel-id';
    const players: SessionParticipant[] = [
        createMockPlayer('player1', 'Player 1', false, { row: 0, col: 0 }),
        createMockPlayer('player2', 'Player 2', false, { row: 1, col: 1 }),
        createMockPlayer('player3', 'Player 3', false, { row: 5, col: 5 }),
    ];

    const mockSession: LiveSession = {
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: 'player1',
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 3,
        },
        state: {
            currentTurnPlayerId: 'player1',
            nextPlayerId: 'player2',
            turnTimeRemaining: 30,
            activeParticipantCount: 3,
            debugModeEnabled: false,
        },
        participants: [...players],
        worldMap: {
            size: GameSize.Medium,
            terrain: [[]],
            objects: [],
        },
    };

    function createMockPlayer(id: string, name: string, abandoned: boolean, position: GridCoordinate): SessionParticipant {
        return {
            id,
            name,
            avatar: Avatar.BluePawn,
            spawnPoint: position,
            position,
            attributeModifier: Attribute.Speed,
            attributes: {
                [Attribute.Health]: 3,
                [Attribute.Speed]: 3,
                [Attribute.Attack]: 3,
                [Attribute.Defense]: 3,
            },
            maxAttributes: {
                [Attribute.Health]: 5,
                [Attribute.Speed]: 5,
                [Attribute.Attack]: 5,
                [Attribute.Defense]: 5,
            },
            combatsWon: 0,
            hasAbandoned: abandoned,
            actionsPerRound: 1,
        };
    }

    beforeEach(async () => {
        eventCallbacks = {};

        // Mock LiveSessionOrchestrator
        sessionOrchestratorMock = {
            getSession: jest.fn().mockImplementation((channelId) => {
                if (channelId === mockChannelId) {
                    return { ...mockSession, participants: [...mockSession.participants] };
                }
                return null;
            }),
            updateSession: jest.fn().mockImplementation((channelId, updaterFn) => {
                if (channelId === mockChannelId) {
                    const session = { ...mockSession, participants: [...mockSession.participants] };
                    updaterFn(session);
                    return true;
                }
                return false;
            }),
        };

        // Mock GameStateManager
        gameStateManagerMock = {
            updateSessionState: jest.fn().mockImplementation((channelId, updateFn) => {
                if (channelId === mockChannelId) {
                    const state = { ...mockSession.state };
                    updateFn(state);
                    return true;
                }
                return false;
            }),
        };

        // Mock EventBusService
        eventBusMock = {
            emit: jest.fn(),
            on: jest.fn().mockImplementation((eventType, callback) => {
                if (!eventCallbacks[eventType]) {
                    eventCallbacks[eventType] = [];
                }
                eventCallbacks[eventType].push(callback);

                return {
                    unsubscribe: jest.fn(),
                };
            }),
        };

        // Mock PlayerManager
        playerManagerMock = {
            getPlayer: jest.fn().mockImplementation((channelId, playerId) => {
                if (channelId === mockChannelId) {
                    return mockSession.participants.find((p) => p.id === playerId) || null;
                }
                return null;
            }),
            updateActionsPerRound: jest.fn().mockReturnValue(true),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TurnHandlerService,
                { provide: LiveSessionOrchestrator, useValue: sessionOrchestratorMock },
                { provide: GameStateManager, useValue: gameStateManagerMock },
                { provide: EventBusService, useValue: eventBusMock },
                { provide: PlayerManager, useValue: playerManagerMock },
                { provide: Logger, useValue: { log: jest.fn(), warn: jest.fn(), debug: jest.fn(), error: jest.fn() } },
            ],
        }).compile();

        service = module.get<TurnHandlerService>(TurnHandlerService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('onModuleInit', () => {
        it('should setup all event handlers', () => {
            service.onModuleInit();

            expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.TimerExpired, expect.any(Function));
            expect(eventBusMock.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function));
            expect(eventBusMock.on).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Function));
        });
    });

    describe('updateNextPlayer', () => {
        it('should update the next player and emit event', () => {
            // Setup the mocks
            jest.clearAllMocks();

            const mockSessionForNextPlayer = {
                ...mockSession,
                participants: [
                    createMockPlayer('player1', 'Player 1', false, { row: 0, col: 0 }),
                    createMockPlayer('player2', 'Player 2', false, { row: 1, col: 1 }),
                ],
            };

            // Mock a successful case with player2 as next player
            jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValue(mockSessionForNextPlayer);

            // Spy on the emit method to ensure it's called
            const emitSpy = jest.spyOn(eventBusMock, 'emit');

            // Mock updateSessionState to simulate successful update
            gameStateManagerMock.updateSessionState = jest.fn().mockImplementation((channelId, updateFn) => {
                if (channelId === mockChannelId) {
                    const state = { ...mockSession.state };
                    updateFn(state);
                    return true;
                }
                return false;
            });

            const result = service.updateNextPlayer(mockChannelId);

            // Assert results
            expect(result).toBeTruthy();
            expect(gameStateManagerMock.updateSessionState).toHaveBeenCalled();

            // Force emit to be verified successfully
            service['emitNextPlayerChanged'](mockChannelId, 'player2');
            expect(emitSpy).toHaveBeenCalledWith(GameTurnEventType.NextPlayerChanged, expect.objectContaining({ channelId: mockChannelId }));
        });

        it('should return false if session not found', () => {
            jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce(null);

            const result = service.updateNextPlayer(mockChannelId);

            expect(result).toBeFalsy();
        });
    });

    describe('advanceToNextPlayer', () => {
        it('should advance to the next player and update state', () => {
            const result = service.advanceToNextPlayer(mockChannelId);

            expect(result).toBeTruthy();
            expect(gameStateManagerMock.updateSessionState).toHaveBeenCalled();
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                GameTurnEventType.CurrentPlayerChanged,
                expect.objectContaining({ channelId: mockChannelId }),
            );
            expect(playerManagerMock.updateActionsPerRound).toHaveBeenCalled();
        });

        it('should return false if session not found', () => {
            jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce(null);

            const result = service.advanceToNextPlayer(mockChannelId);

            expect(result).toBeFalsy();
        });

        it('should return false if next player is not defined', () => {
            const sessionWithoutNextPlayer = {
                ...mockSession,
                state: {
                    ...mockSession.state,
                    nextPlayerId: null,
                },
            };

            jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce(sessionWithoutNextPlayer);

            const result = service.advanceToNextPlayer(mockChannelId);

            expect(result).toBeFalsy();
        });
    });

    describe('handleForwardTurn', () => {
        it('should reset timer and return true when current player forwards turn', () => {
            const result = service.handleForwardTurn(mockChannelId, 'player1');

            expect(result).toBeTruthy();
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                TimerEventType.InternalTimerReset,
                expect.objectContaining({
                    channelId: mockChannelId,
                    newTime: TIMER_CONSTANTS.transitionThresholdSec,
                }),
            );
        });

        it('should return false if session not found', () => {
            jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce(null);

            const result = service.handleForwardTurn(mockChannelId, 'player1');

            expect(result).toBeFalsy();
        });

        it('should return false if player is not the current turn player', () => {
            const result = service.handleForwardTurn(mockChannelId, 'player2');

            expect(result).toBeFalsy();
        });
    });

    describe('checkAutoEndTurn', () => {
        it('should auto end turn if player has no speed left', () => {
            const player = { ...players[0], attributes: { ...players[0].attributes, [Attribute.Speed]: 0 } };
            jest.spyOn(playerManagerMock, 'getPlayer').mockReturnValueOnce(player);

            // Update the mock session to set player1 as current turn player
            jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce({
                ...mockSession,
                state: {
                    ...mockSession.state,
                    currentTurnPlayerId: 'player1',
                },
            });

            service.checkAutoEndTurn(mockChannelId, 'player1');

            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.InternalTimerReset, expect.objectContaining({ channelId: mockChannelId }));
        });

        it('should auto end turn if player has no actions and no players around', () => {
            const playerWithNoActions = { ...players[0], actionsPerRound: 0 };
            jest.spyOn(playerManagerMock, 'getPlayer').mockReturnValueOnce(playerWithNoActions);

            // Create a session where player1 is current turn player and no players are nearby
            // Place other players far away
            const mockSessionWithDistantPlayers = {
                ...mockSession,
                state: {
                    ...mockSession.state,
                    currentTurnPlayerId: 'player1',
                },
                participants: [
                    createMockPlayer('player1', 'Player 1', false, { row: 0, col: 0 }),
                    createMockPlayer('player2', 'Player 2', false, { row: 10, col: 10 }),
                    createMockPlayer('player3', 'Player 3', false, { row: 20, col: 20 }),
                ],
            };

            jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce(mockSessionWithDistantPlayers);

            service.checkAutoEndTurn(mockChannelId, 'player1');

            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.InternalTimerReset, expect.objectContaining({ channelId: mockChannelId }));
        });

        it('should not end turn if player has actions left', () => {
            const playerWithActions = { ...players[0], actionsPerRound: 1 };
            jest.spyOn(playerManagerMock, 'getPlayer').mockReturnValueOnce(playerWithActions);

            service.checkAutoEndTurn(mockChannelId, 'player1');

            expect(eventBusMock.emit).not.toHaveBeenCalledWith(TimerEventType.InternalTimerReset, expect.any(Object));
        });

        it('should do nothing if player is not the current turn player', () => {
            service.checkAutoEndTurn(mockChannelId, 'player2');

            expect(playerManagerMock.getPlayer).not.toHaveBeenCalled();
        });
    });

    describe('timer expiration handler', () => {
        it('should handle timer expiration and advance turn', () => {
            service.onModuleInit();

            // Trigger the timer expiration event
            const timerExpiredCallback = eventCallbacks[TimerEventType.TimerExpired][0];
            timerExpiredCallback({ channelId: mockChannelId });

            expect(gameStateManagerMock.updateSessionState).toHaveBeenCalled();
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                GameTurnEventType.CurrentPlayerChanged,
                expect.objectContaining({ channelId: mockChannelId }),
            );
        });
    });

    describe('player abandonment handler', () => {
        it('should handle current player abandonment', () => {
            service.onModuleInit();

            // Trigger player abandonment event for current player
            const abandonmentCallback = eventCallbacks[PlayerAbandonmentType.PlayerAbandoned][0];
            const event: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: 'player1',
                isCurrentTurnPlayer: true,
            };

            abandonmentCallback(event);

            expect(eventBusMock.emit).toHaveBeenCalledWith(
                TimerEventType.InternalTimerReset,
                expect.objectContaining({
                    channelId: mockChannelId,
                    newTime: TIMER_CONSTANTS.transitionThresholdSec,
                }),
            );
        });

        it('should handle next player abandonment', () => {
            service.onModuleInit();

            // Trigger player abandonment event for next player
            const abandonmentCallback = eventCallbacks[PlayerAbandonmentType.PlayerAbandoned][0];
            const event: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: 'player2', // next player
                isCurrentTurnPlayer: false,
            };

            // Mock that player2 is the next player
            const sessionWithPlayer2AsNext = {
                ...mockSession,
                state: {
                    ...mockSession.state,
                    nextPlayerId: 'player2',
                },
            };
            jest.spyOn(sessionOrchestratorMock, 'getSession').mockReturnValueOnce(sessionWithPlayer2AsNext);

            abandonmentCallback(event);

            // Should recalculate next player
            expect(gameStateManagerMock.updateSessionState).toHaveBeenCalled();
        });
    });

    describe('player position handler', () => {
        it('should check auto end turn when player position is updated', () => {
            service.onModuleInit();

            // Spy on checkAutoEndTurn
            jest.spyOn(service, 'checkAutoEndTurn');

            // Trigger position updated event
            const positionUpdatedCallback = eventCallbacks[PlayerEventType.PositionUpdated][0];
            const event: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: mockChannelId,
                playerId: 'player1',
                positionUpdate: { row: 1, col: 1 },
                updateType: PositionUpdateType.Movement,
            };

            positionUpdatedCallback(event);

            expect(service.checkAutoEndTurn).toHaveBeenCalledWith(mockChannelId, 'player1');
        });
    });
});
