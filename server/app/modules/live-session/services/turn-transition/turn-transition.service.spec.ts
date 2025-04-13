/* eslint-disable @typescript-eslint/no-explicit-any */
import { GAME_SESSION_CONSTANTS } from '@app/modules/live-session/constants/game-session.constants';
import { GameTurnEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession, SessionConfig, SessionState } from '@app/modules/live-session/models/session.model';
import { WorldMap } from '@app/modules/live-session/models/world-map.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { TurnTransitionService } from './turn-transition.service';

describe('TurnTransitionService', () => {
    let service: TurnTransitionService;
    let sessionOrchestrator: LiveSessionOrchestrator;
    let eventBus: EventBusService;
    let playerManager: PlayerManager;

    // Mock data
    const mockChannelId = 'test-channel-id';
    const mockCurrentPlayerId = 'player1';
    const mockNextPlayerId = 'player2';
    const mockThirdPlayerId = 'player3';

    // Create mock player with required SessionParticipant properties
    const createMockPlayer = (id: string, hasAbandoned = false): SessionParticipant => {
        const position: GridCoordinate = { row: 0, col: 0 };
        return {
            id,
            name: `Player ${id}`,
            avatar: Avatar.BluePawn,
            attributeModifier: Attribute.Health,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
            maxAttributes: {
                [Attribute.Health]: 20,
                [Attribute.Speed]: 20,
                [Attribute.Attack]: 20,
                [Attribute.Defense]: 20,
            },
            spawnPoint: position,
            position,
            hasAbandoned,
            actionsPerRound: 1,
            combatsWon: 0,
            inventory: [],
        };
    };

    // Create mock world map
    const createMockWorldMap = (): WorldMap => ({
        size: GameSize.Medium,
        terrain: [],
        objects: [],
    });

    // Create mock session with multiple participants
    const createMockSession = (): LiveSession => {
        const config: SessionConfig = {
            size: GameSize.Medium,
            numberOfPlayers: 4,
        };

        const state: SessionState = {
            currentTurnPlayerId: mockCurrentPlayerId,
            nextPlayerId: mockNextPlayerId,
            turnTimeRemaining: 30,
            activeParticipantCount: 3,
            debugModeEnabled: false,
        };

        return {
            channelId: mockChannelId,
            roomId: 'test-room-id',
            hostId: mockCurrentPlayerId,
            config,
            state,
            participants: [createMockPlayer(mockCurrentPlayerId), createMockPlayer(mockNextPlayerId), createMockPlayer(mockThirdPlayerId)],
            worldMap: createMockWorldMap(),
        };
    };

    beforeEach(async () => {
        // Create mock session for testing
        const mockSession = createMockSession();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TurnTransitionService,
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn().mockImplementation(() => mockSession),
                        updateSession: jest.fn().mockImplementation((channelId, updateFn) => {
                            updateFn(mockSession);
                            return true;
                        }),
                    },
                },
                {
                    provide: EventBusService,
                    useValue: {
                        emit: jest.fn(),
                    },
                },
                {
                    provide: PlayerManager,
                    useValue: {
                        getPlayer: jest.fn().mockImplementation((channelId, playerId) => {
                            return mockSession.participants.find((p) => p.id === playerId);
                        }),
                        updateActionsPerRound: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<TurnTransitionService>(TurnTransitionService);
        sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
        eventBus = module.get<EventBusService>(EventBusService);
        playerManager = module.get<PlayerManager>(PlayerManager);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('updateNextPlayer', () => {
        it('should update the next player and emit event', () => {
            const result = service.updateNextPlayer(mockChannelId);

            expect(result).toBe(true);
            expect(sessionOrchestrator.updateSession).toHaveBeenCalled();

            // Verify event was emitted for next player change
            expect(eventBus.emit).toHaveBeenCalledWith(
                GameTurnEventType.NextPlayerChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: expect.any(String),
                }),
            );
        });

        it('should return false if session does not exist', () => {
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            const result = service.updateNextPlayer(mockChannelId);

            expect(result).toBe(false);
            expect(sessionOrchestrator.updateSession).not.toHaveBeenCalled();
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should return false if no next player can be determined', () => {
            // Mock a session with only one active player
            const singlePlayerSession: LiveSession = {
                ...createMockSession(),
                participants: [
                    createMockPlayer(mockCurrentPlayerId),
                    createMockPlayer(mockNextPlayerId, true), // Abandoned
                    createMockPlayer(mockThirdPlayerId, true), // Abandoned
                ],
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(singlePlayerSession);
            jest.spyOn(service as any, 'determineNextPlayerId').mockReturnValueOnce(null);

            const result = service.updateNextPlayer(mockChannelId);

            expect(result).toBe(false);
            expect(sessionOrchestrator.updateSession).not.toHaveBeenCalled();
        });
    });

    describe('advanceToNextPlayer', () => {
        it('should advance to the next player and reset timer', () => {
            const result = service.advanceToNextPlayer(mockChannelId);

            expect(result).toBe(true);

            // Verify session was updated with new current player
            expect(sessionOrchestrator.updateSession).toHaveBeenCalled();

            // Verify timer was reset
            expect(eventBus.emit).toHaveBeenCalledWith(
                TimerEventType.InternalTimerReset,
                expect.objectContaining({
                    channelId: mockChannelId,
                    newTime: GAME_SESSION_CONSTANTS.defaultTurnTimeSeconds,
                }),
            );

            // Verify events for player changes were emitted
            expect(eventBus.emit).toHaveBeenCalledWith(
                GameTurnEventType.CurrentPlayerChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockNextPlayerId,
                }),
            );
        });

        it('should not emit next player event if there is no next player', () => {
            // Create session with no next player ID in state
            const sessionWithNoNextPlayer: LiveSession = {
                ...createMockSession(),
                state: {
                    ...createMockSession().state,
                    nextPlayerId: null,
                },
            };

            jest.spyOn(sessionOrchestrator, 'getSession')
                .mockReturnValueOnce(sessionWithNoNextPlayer)  // First call in advanceToNextPlayer
                .mockReturnValueOnce(sessionWithNoNextPlayer); // Second call in executePlayerTurnChange
            
            // Modify updateSession to ensure nextPlayerId stays null
            jest.spyOn(sessionOrchestrator, 'updateSession').mockImplementationOnce((channelId, updateFn) => {
                updateFn(sessionWithNoNextPlayer);
                return true;
            });

            // Mock updateNextPlayer to avoid setting nextPlayerId
            jest.spyOn(service, 'updateNextPlayer').mockReturnValueOnce(false);

            // Call private method through the public method
            const result = (service as any).executePlayerTurnChange(mockChannelId, mockCurrentPlayerId);

            expect(result).toBe(true);

            // Verify NextPlayerChanged event was NOT emitted since nextPlayerId is null
            const nextPlayerChangedCalls = jest.mocked(eventBus.emit).mock.calls.filter(
                call => call[0] === GameTurnEventType.NextPlayerChanged
            );
            expect(nextPlayerChangedCalls.length).toBe(0);
        });

        it('should not emit next player event if nextPlayerId is undefined', () => {
            // Create session with undefined nextPlayerId in state
            const sessionWithUndefinedNextPlayer: LiveSession = {
                ...createMockSession(),
                state: {
                    ...createMockSession().state,
                    nextPlayerId: undefined as unknown as string, // Force it to be undefined
                },
            };

            jest.spyOn(sessionOrchestrator, 'getSession')
                .mockReturnValueOnce(sessionWithUndefinedNextPlayer)
                .mockReturnValueOnce(sessionWithUndefinedNextPlayer);
            
            // Modify updateSession to ensure nextPlayerId stays undefined
            jest.spyOn(sessionOrchestrator, 'updateSession').mockImplementationOnce((channelId, updateFn) => {
                updateFn(sessionWithUndefinedNextPlayer);
                return true;
            });

            // Mock updateNextPlayer to avoid setting nextPlayerId
            jest.spyOn(service, 'updateNextPlayer').mockReturnValueOnce(false);

            // Call private method directly
            const result = (service as any).executePlayerTurnChange(mockChannelId, mockCurrentPlayerId);

            expect(result).toBe(true);

            // Verify NextPlayerChanged event was NOT emitted since nextPlayerId is undefined
            const nextPlayerChangedCalls = jest.mocked(eventBus.emit).mock.calls.filter(
                call => call[0] === GameTurnEventType.NextPlayerChanged
            );
            expect(nextPlayerChangedCalls.length).toBe(0);
        });

        it('should return false if session does not exist', () => {
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            const result = service.advanceToNextPlayer(mockChannelId);

            expect(result).toBe(false);
            expect(sessionOrchestrator.updateSession).not.toHaveBeenCalled();
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should return false if next player ID is not set', () => {
            // Create session with no next player ID
            const sessionWithNoNextPlayer: LiveSession = {
                ...createMockSession(),
                state: {
                    ...createMockSession().state,
                    nextPlayerId: null,
                },
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(sessionWithNoNextPlayer);

            const result = service.advanceToNextPlayer(mockChannelId);

            expect(result).toBe(false);
            expect(sessionOrchestrator.updateSession).not.toHaveBeenCalled();
        });
    });

    describe('determineNextPlayerId', () => {
        it('should return the next active player ID', () => {
            // Call private method through type casting
            const nextPlayerId = (service as any).determineNextPlayerId(mockChannelId, mockCurrentPlayerId);

            expect(nextPlayerId).toBe(mockNextPlayerId);
        });

        it('should return null if there are no other active players', () => {
            // Mock session with only one active player
            const singlePlayerSession: LiveSession = {
                ...createMockSession(),
                participants: [createMockPlayer(mockCurrentPlayerId)],
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(singlePlayerSession);

            // Call private method through type casting
            const nextPlayerId = (service as any).determineNextPlayerId(mockChannelId, mockCurrentPlayerId);

            expect(nextPlayerId).toBeNull();
        });

        it('should return null if session does not exist', () => {
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            // Call private method through type casting
            const nextPlayerId = (service as any).determineNextPlayerId(mockChannelId, mockCurrentPlayerId);

            expect(nextPlayerId).toBeNull();
        });
    });

    describe('findNextActivePlayer', () => {
        it('should find the next active player in sequence', () => {
            // Call private method through type casting
            const nextPlayerId = (service as any).findNextActivePlayer(mockChannelId, mockCurrentPlayerId);

            expect(nextPlayerId).toBe(mockNextPlayerId);
        });

        it('should wrap around to the first player when at the end', () => {
            // Call private method to find player after the last one
            const nextPlayerId = (service as any).findNextActivePlayer(mockChannelId, mockThirdPlayerId);

            expect(nextPlayerId).toBe(mockCurrentPlayerId);
        });

        it('should return first player if current player not found', () => {
            // Call private method with non-existent player ID
            const nextPlayerId = (service as any).findNextActivePlayer(mockChannelId, 'non-existent-player');

            expect(nextPlayerId).toBe(mockCurrentPlayerId);
        });

        it('should skip abandoned players', () => {
            // Create session with abandoned player
            const sessionWithAbandonedPlayer: LiveSession = {
                ...createMockSession(),
                participants: [
                    createMockPlayer(mockCurrentPlayerId),
                    createMockPlayer(mockNextPlayerId, true), // Abandoned
                    createMockPlayer(mockThirdPlayerId),
                ],
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(sessionWithAbandonedPlayer);

            // Call private method
            const nextPlayerId = (service as any).findNextActivePlayer(mockChannelId, mockCurrentPlayerId);

            // Should skip player2 and return player3
            expect(nextPlayerId).toBe(mockThirdPlayerId);
        });

        it('should return the first player if all other players are abandoned', () => {
            // Create session where all players except the current one are abandoned
            const sessionWithAllOthersAbandoned: LiveSession = {
                ...createMockSession(),
                participants: [
                    createMockPlayer(mockCurrentPlayerId),
                    createMockPlayer(mockNextPlayerId, true), // Abandoned
                    createMockPlayer(mockThirdPlayerId, true), // Abandoned
                ],
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(sessionWithAllOthersAbandoned);

            // Call private method
            const nextPlayerId = (service as any).findNextActivePlayer(mockChannelId, mockCurrentPlayerId);

            // Should return first player as fallback since all others are abandoned
            expect(nextPlayerId).toBe(mockCurrentPlayerId);
        });

        it('should return first player if all players including current player are abandoned', () => {
            // Create session where all players are abandoned
            const sessionWithAllAbandoned: LiveSession = {
                ...createMockSession(),
                participants: [
                    createMockPlayer(mockCurrentPlayerId, true), // Abandoned
                    createMockPlayer(mockNextPlayerId, true),    // Abandoned
                    createMockPlayer(mockThirdPlayerId, true),   // Abandoned
                ],
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(sessionWithAllAbandoned);

            // Call private method
            const nextPlayerId = (service as any).findNextActivePlayer(mockChannelId, mockCurrentPlayerId);

            // Should return the first player (even though abandoned) as a last resort
            expect(nextPlayerId).toBe(mockCurrentPlayerId);
        });

        it('should return null if there is only one player', () => {
            // Create session with only one player
            const singlePlayerSession: LiveSession = {
                ...createMockSession(),
                participants: [createMockPlayer(mockCurrentPlayerId)],
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(singlePlayerSession);

            // Call private method
            const nextPlayerId = (service as any).findNextActivePlayer(mockChannelId, mockCurrentPlayerId);

            expect(nextPlayerId).toBeNull();
        });

        it('should return null if session does not exist', () => {
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            // Call private method
            const nextPlayerId = (service as any).findNextActivePlayer(mockChannelId, mockCurrentPlayerId);

            expect(nextPlayerId).toBeNull();
        });
    });

    describe('updateSessionNextPlayer', () => {
        it('should update the session state with the new next player', () => {
            // Call private method
            (service as any).updateSessionNextPlayer(mockChannelId, mockThirdPlayerId);

            // Verify session was updated
            expect(sessionOrchestrator.updateSession).toHaveBeenCalled();

            // Verify next player changed event was emitted
            expect(eventBus.emit).toHaveBeenCalledWith(
                GameTurnEventType.NextPlayerChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockThirdPlayerId,
                }),
            );
        });

        it('should do nothing if player is not found', () => {
            jest.spyOn(playerManager, 'getPlayer').mockReturnValueOnce(undefined);

            // Call private method
            (service as any).updateSessionNextPlayer(mockChannelId, 'non-existent-player');

            // Verify session was not updated
            expect(sessionOrchestrator.updateSession).not.toHaveBeenCalled();
            expect(eventBus.emit).not.toHaveBeenCalled();
        });

        it('should do nothing if session does not exist', () => {
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            // Call private method
            (service as any).updateSessionNextPlayer(mockChannelId, mockThirdPlayerId);

            // Verify session was not updated
            expect(sessionOrchestrator.updateSession).not.toHaveBeenCalled();
            expect(eventBus.emit).not.toHaveBeenCalled();
        });
    });

    describe('emitCurrentPlayerChanged', () => {
        it('should emit event for current player change', () => {
            // Call private method
            (service as any).emitCurrentPlayerChanged(mockChannelId, mockNextPlayerId);

            // Verify event was emitted
            expect(eventBus.emit).toHaveBeenCalledWith(
                GameTurnEventType.CurrentPlayerChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockNextPlayerId,
                }),
            );
        });
    });

    describe('emitNextPlayerChanged', () => {
        it('should emit event for next player change', () => {
            // Call private method
            (service as any).emitNextPlayerChanged(mockChannelId, mockThirdPlayerId);

            // Verify event was emitted
            expect(eventBus.emit).toHaveBeenCalledWith(
                GameTurnEventType.NextPlayerChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockThirdPlayerId,
                }),
            );
        });
    });

    describe('resetAllPlayersActions', () => {
        it('should reset actions for all active players', () => {
            // Call private method
            (service as any).resetAllPlayersActions(mockChannelId);

            // Verify player actions were reset for all three players
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(playerManager.updateActionsPerRound).toHaveBeenCalledTimes(3);
            expect(playerManager.updateActionsPerRound).toHaveBeenCalledWith(
                mockChannelId,
                expect.any(String),
                1, // default actions per round
            );
        });

        it('should skip abandoned players', () => {
            // Create session with abandoned player
            const sessionWithAbandonedPlayer: LiveSession = {
                ...createMockSession(),
                participants: [
                    createMockPlayer(mockCurrentPlayerId),
                    createMockPlayer(mockNextPlayerId, true), // Abandoned
                    createMockPlayer(mockThirdPlayerId),
                ],
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(sessionWithAbandonedPlayer);

            // Call private method
            (service as any).resetAllPlayersActions(mockChannelId);

            // Verify player actions were reset for only the two active players
            expect(playerManager.updateActionsPerRound).toHaveBeenCalledTimes(2);
            expect(playerManager.updateActionsPerRound).toHaveBeenCalledWith(mockChannelId, mockCurrentPlayerId, 1);
            expect(playerManager.updateActionsPerRound).toHaveBeenCalledWith(mockChannelId, mockThirdPlayerId, 1);
            expect(playerManager.updateActionsPerRound).not.toHaveBeenCalledWith(mockChannelId, mockNextPlayerId, expect.any(Number));
        });

        it('should do nothing if session does not exist', () => {
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            // Call private method
            (service as any).resetAllPlayersActions(mockChannelId);

            // Verify no actions were reset
            expect(playerManager.updateActionsPerRound).not.toHaveBeenCalled();
        });
    });

    describe('executePlayerTurnChange', () => {
        it('should update session and emit events', () => {
            // Call private method
            const result = (service as any).executePlayerTurnChange(mockChannelId, mockNextPlayerId);

            expect(result).toBe(true);

            // Verify session was updated
            expect(sessionOrchestrator.updateSession).toHaveBeenCalled();

            // Verify events were emitted
            expect(eventBus.emit).toHaveBeenCalledWith(
                TimerEventType.InternalTimerReset,
                expect.objectContaining({
                    channelId: mockChannelId,
                    newTime: GAME_SESSION_CONSTANTS.defaultTurnTimeSeconds,
                }),
            );

            expect(eventBus.emit).toHaveBeenCalledWith(
                GameTurnEventType.CurrentPlayerChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockNextPlayerId,
                }),
            );
        });

        it('should emit events when nextPlayerId exists', () => {
            // Create a mock session with a nextPlayerId
            const sessionWithNextPlayer = createMockSession();
            sessionWithNextPlayer.state.nextPlayerId = mockThirdPlayerId;

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithNextPlayer);

            // Call private method
            const result = (service as any).executePlayerTurnChange(mockChannelId, mockNextPlayerId);

            expect(result).toBe(true);

            // Verify events were emitted for both current and next player changes
            expect(eventBus.emit).toHaveBeenCalledWith(
                GameTurnEventType.CurrentPlayerChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockNextPlayerId,
                }),
            );

            expect(eventBus.emit).toHaveBeenCalledWith(
                GameTurnEventType.NextPlayerChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockThirdPlayerId,
                }),
            );
        });

        it('should not emit next player event when nextPlayerId is falsy', () => {
            // Create a session with no next player ID
            const sessionWithNoNextPlayer = {
                ...createMockSession(),
                state: {
                    ...createMockSession().state,
                    nextPlayerId: '',  // Empty string should be treated as falsy
                },
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithNoNextPlayer);
            
            // Need to mock updateNextPlayer to avoid it emitting a next player event
            jest.spyOn(service, 'updateNextPlayer').mockImplementation(() => false);
            
            // Clear mocks before the test to avoid counting previous calls
            jest.clearAllMocks();
            
            // Call private method
            (service as any).executePlayerTurnChange(mockChannelId, mockNextPlayerId);

            // Get all emitted events for NextPlayerChanged type only
            const nextPlayerChangedEvents = jest.mocked(eventBus.emit).mock.calls
                .filter(call => call[0] === GameTurnEventType.NextPlayerChanged);
            
            // Should not have any NextPlayerChanged events since we mocked updateNextPlayer to return false,
            // and the nextPlayerId in the session is an empty string (falsy)
            expect(nextPlayerChangedEvents.length).toBe(0);
        });

        it('should return false if session does not exist', () => {
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValueOnce(undefined);

            // Call private method
            const result = (service as any).executePlayerTurnChange(mockChannelId, mockNextPlayerId);

            expect(result).toBe(false);
            expect(sessionOrchestrator.updateSession).not.toHaveBeenCalled();
        });
    });
});
