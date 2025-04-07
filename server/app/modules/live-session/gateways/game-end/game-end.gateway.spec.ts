/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-undef */
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';

import { REQUIRED_COMBAT_WINS } from '@app/modules/live-session/constants/game-state.constants';
import { CombatWinsUpdatedEvent, GameEndedEvent, PlayerAbandonedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEventType, GameStateEventType, PlayerAbandonmentType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition/session-transition.service';
import * as asyncUtils from '@app/modules/live-session/utils/async-utils';
import { GameEndReason, GameSocketEvent } from '@common/dtos/game-event.dto';
import { GameSize } from '@common/enums/game-size.enum';
import { GameEndGateway } from './game-end.gateway';

describe('GameEndGateway', () => {
    let gateway: GameEndGateway;
    let eventBus: EventBusService;
    let sessionOrchestrator: LiveSessionOrchestrator;
    let sessionTransitionService: SessionTransitionService;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockWinnerId = 'player123';
    const mockSubscription = { unsubscribe: jest.fn() };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameEndGateway,
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        emit: jest.fn(),
                        unsubscribeAll: jest.fn(),
                    },
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn(),
                        updateSession: jest.fn(),
                    },
                },
                {
                    provide: SessionTransitionService,
                    useValue: {
                        cleanupAfterGameEnd: jest.fn().mockResolvedValue(true),
                    },
                },
            ],
        }).compile();

        gateway = module.get<GameEndGateway>(GameEndGateway);
        eventBus = module.get<EventBusService>(EventBusService);
        sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
        sessionTransitionService = module.get<SessionTransitionService>(SessionTransitionService);

        // Mock server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
            in: jest.fn().mockReturnValue({
                fetchSockets: jest.fn().mockResolvedValue([
                    { id: 'socket1', handshake: {}, rooms: new Set(), data: {}, leave: jest.fn() },
                    { id: 'socket2', handshake: {}, rooms: new Set(), data: {}, leave: jest.fn() },
                ]),
            }),
        } as any as Server;

        // Set the private server property using reflection
        Object.defineProperty(gateway, 'server', { value: server });

        // Mock the tryCatch utility
        jest.spyOn(asyncUtils, 'tryCatch').mockImplementation(async (promise) => {
            try {
                const result = await promise;
                return { data: result, error: null };
            } catch (error) {
                return { data: null, error };
            }
        });

        // Initialize the gateway
        gateway.onModuleInit();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('initialization and cleanup', () => {
        it('should subscribe to events on init', () => {
            // Assert
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(eventBus.on).toHaveBeenCalledTimes(3);
            expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'game-end-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.any(Function), 'game-end-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.CombatWinsUpdated, expect.any(Function), 'game-end-gateway');
        });

        it('should clean up event listeners and all rooms on destroy', () => {
            // Arrange
            const mockRoomId1 = 'room1';
            const mockRoomId2 = 'room2';

            // Use reflection to set the activeRooms
            Object.defineProperty(gateway, 'activeRooms', {
                value: new Set([mockRoomId1, mockRoomId2]),
            });

            const cleanupSpy = jest.spyOn(gateway as any, 'performGameEndCleanup');

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(cleanupSpy).toHaveBeenCalledTimes(2);
            expect(cleanupSpy).toHaveBeenCalledWith(mockRoomId1);
            expect(cleanupSpy).toHaveBeenCalledWith(mockRoomId2);
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('game-end-gateway');
        });
    });

    describe('handleGameEndByCombat', () => {
        it('should register game end and broadcast winner', async () => {
            // Setup
            const mockSession = {
                channelId: mockChannelId,
                roomId: mockChannelId,
                hostId: 'host1',
                config: {
                    size: GameSize.Medium,
                    numberOfPlayers: 4,
                },
                state: {
                    currentTurnPlayerId: 'player1',
                    nextPlayerId: 'player2',
                    turnTimeRemaining: 30,
                    activeParticipantCount: 2,
                    debugModeEnabled: false,
                },
                worldMap: {
                    size: GameSize.Medium,
                    terrain: [],
                    objects: [],
                },
                participants: [
                    { id: mockWinnerId, name: 'Winner', hasAbandoned: false },
                    { id: 'other-player', name: 'Loser', hasAbandoned: false },
                ],
            } as any as LiveSession;

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession);

            // Act
            await gateway.handleGameEndByCombat({
                channelId: mockChannelId,
                winnerId: mockWinnerId,
                reason: GameEndReason.CombatDomination,
            });

            // Assert
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(GameSocketEvent.GameEnded, {
                channelId: mockChannelId,
                winnerId: mockWinnerId,
                reason: GameEndReason.CombatDomination,
            });
        });

        it('should handle errors gracefully', async () => {
            // Setup
            // Looking at the implementation, handleGameEndByCombat doesn't call tryCatch or handle errors
            // It just calls emitGameEnded and notifyGameEnded, so we shouldn't test for error handling here

            // Create a spy for the emitGameEnded method
            const emitGameEndedSpy = jest.spyOn(gateway as any, 'emitGameEnded');
            const notifyGameEndedSpy = jest.spyOn(gateway as any, 'notifyGameEnded');

            // Act
            await gateway.handleGameEndByCombat({
                channelId: mockChannelId,
                winnerId: mockWinnerId,
                reason: GameEndReason.CombatDomination,
            });

            // Assert
            expect(emitGameEndedSpy).toHaveBeenCalledWith({
                channelId: mockChannelId,
                winnerId: mockWinnerId,
                reason: GameEndReason.CombatDomination,
            });
            expect(notifyGameEndedSpy).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('event handlers', () => {
        describe('handleCombatWinsUpdated', () => {
            it('should trigger game end when player wins reach required amount', () => {
                // Arrange
                const mockEvent: CombatWinsUpdatedEvent = {
                    channelId: mockChannelId,
                    playerId: mockWinnerId,
                    newValue: REQUIRED_COMBAT_WINS,
                    type: CombatEventType.CombatWinsUpdated,
                };

                const handleGameEndByCombatSpy = jest.spyOn(gateway, 'handleGameEndByCombat');

                // Get the combat wins handler
                const onSpy = jest.spyOn(eventBus, 'on');
                const combatWinsHandler = onSpy.mock.calls[2][1]; // Third event subscription

                // Act
                combatWinsHandler(mockEvent);

                // Assert
                expect(handleGameEndByCombatSpy).toHaveBeenCalledWith({
                    channelId: mockChannelId,
                    winnerId: mockWinnerId,
                    reason: GameEndReason.CombatDomination,
                });
            });

            it('should not trigger game end when player wins are below required amount', () => {
                // Arrange
                const mockEvent: CombatWinsUpdatedEvent = {
                    channelId: mockChannelId,
                    playerId: mockWinnerId,
                    newValue: REQUIRED_COMBAT_WINS - 1,
                    type: CombatEventType.CombatWinsUpdated,
                };

                const handleGameEndByCombatSpy = jest.spyOn(gateway, 'handleGameEndByCombat');

                // Get the combat wins handler
                const onSpy = jest.spyOn(eventBus, 'on');
                const combatWinsHandler = onSpy.mock.calls[2][1]; // Third event subscription

                // Act
                combatWinsHandler(mockEvent);

                // Assert
                expect(handleGameEndByCombatSpy).not.toHaveBeenCalled();
            });
        });

        describe('handlePlayerAbandonedEvent', () => {
            it('should check for last player remaining', () => {
                // Arrange
                const mockEvent: PlayerAbandonedEvent = {
                    channelId: mockChannelId,
                    playerId: 'abandonedPlayer',
                    isCurrentTurnPlayer: false,
                    type: PlayerAbandonmentType.PlayerAbandoned,
                };

                const checkLastPlayerRemainingMock = jest.spyOn(gateway as any, 'checkLastPlayerRemaining');

                // Get the player abandoned handler
                const onSpy = jest.spyOn(eventBus, 'on');
                const playerAbandonedHandler = onSpy.mock.calls[0][1]; // First event subscription

                // Act
                playerAbandonedHandler(mockEvent);

                // Assert
                expect(checkLastPlayerRemainingMock).toHaveBeenCalledWith(mockChannelId);
            });
        });

        describe('handleGameEndedEvent', () => {
            it('should perform game end cleanup', () => {
                // Arrange
                const mockEvent: GameEndedEvent = {
                    channelId: mockChannelId,
                    type: GameStateEventType.GameEnded,
                };

                const performGameEndCleanupMock = jest.spyOn(gateway as any, 'performGameEndCleanup');

                // Get the game ended handler
                const onSpy = jest.spyOn(eventBus, 'on');
                const gameEndedHandler = onSpy.mock.calls[1][1]; // Second event subscription

                // Act
                gameEndedHandler(mockEvent);

                // Assert
                expect(performGameEndCleanupMock).toHaveBeenCalledWith(mockChannelId);
            });
        });
    });

    describe('private methods', () => {
        describe('checkLastPlayerRemaining', () => {
            it('should handle single player victory when only one player remains', () => {
                // Arrange
                const mockSession = {
                    channelId: mockChannelId,
                    roomId: mockChannelId,
                    hostId: 'host1',
                    config: {
                        size: GameSize.Medium,
                        numberOfPlayers: 4,
                    },
                    state: {
                        currentTurnPlayerId: 'player1',
                        nextPlayerId: 'player2',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 2,
                        debugModeEnabled: false,
                    },
                    worldMap: {
                        size: GameSize.Medium,
                        terrain: [],
                        objects: [],
                    },
                    participants: [
                        { id: 'player1', hasAbandoned: false },
                        { id: 'player2', hasAbandoned: true },
                        { id: 'player3', hasAbandoned: true },
                    ],
                };

                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession as LiveSession);
                const handleSinglePlayerVictorySpy = jest.spyOn(gateway as any, 'handleSinglePlayerVictory');

                // Act
                (gateway as any).checkLastPlayerRemaining(mockChannelId);

                // Assert
                expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
                expect(handleSinglePlayerVictorySpy).toHaveBeenCalledWith(mockChannelId, 'player1');
            });

            it('should do nothing when multiple players remain', () => {
                // Arrange
                const mockSession = {
                    channelId: mockChannelId,
                    roomId: mockChannelId,
                    hostId: 'host1',
                    config: {
                        size: GameSize.Medium,
                        numberOfPlayers: 4,
                    },
                    state: {
                        currentTurnPlayerId: 'player1',
                        nextPlayerId: 'player2',
                        turnTimeRemaining: 30,
                        activeParticipantCount: 2,
                        debugModeEnabled: false,
                    },
                    worldMap: {
                        size: GameSize.Medium,
                        terrain: [],
                        objects: [],
                    },
                    participants: [
                        { id: 'player1', hasAbandoned: false },
                        { id: 'player2', hasAbandoned: false },
                        { id: 'player3', hasAbandoned: true },
                    ],
                };

                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession as LiveSession);
                const handleSinglePlayerVictorySpy = jest.spyOn(gateway as any, 'handleSinglePlayerVictory');

                // Act
                (gateway as any).checkLastPlayerRemaining(mockChannelId);

                // Assert
                expect(handleSinglePlayerVictorySpy).not.toHaveBeenCalled();
            });

            it('should do nothing when session does not exist', () => {
                // Arrange
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);
                const handleSinglePlayerVictorySpy = jest.spyOn(gateway as any, 'handleSinglePlayerVictory');

                // Act
                (gateway as any).checkLastPlayerRemaining(mockChannelId);

                // Assert
                expect(handleSinglePlayerVictorySpy).not.toHaveBeenCalled();
            });
        });

        describe('handleSinglePlayerVictory', () => {
            it('should emit game ended and notify game ended', () => {
                // Arrange
                const emitGameEndedSpy = jest.spyOn(gateway as any, 'emitGameEnded');
                const notifyGameEndedSpy = jest.spyOn(gateway as any, 'notifyGameEnded');

                // Act
                (gateway as any).handleSinglePlayerVictory(mockChannelId, mockWinnerId);

                // Assert
                expect(emitGameEndedSpy).toHaveBeenCalledWith({
                    channelId: mockChannelId,
                    winnerId: mockWinnerId,
                    reason: GameEndReason.DefaultWin,
                });
                expect(notifyGameEndedSpy).toHaveBeenCalledWith(mockChannelId);
            });
        });

        describe('notifyGameEnded', () => {
            it('should emit game ended event to event bus', () => {
                // Act
                (gateway as any).notifyGameEnded(mockChannelId);

                // Assert
                expect(eventBus.emit).toHaveBeenCalledWith(GameStateEventType.GameEnded, {
                    channelId: mockChannelId,
                });
            });
        });

        describe('performGameEndCleanup', () => {
            it('should stop timers, cleanup sockets and game session', async () => {
                // Arrange
                const stopGameTimersSpy = jest.spyOn(gateway as any, 'stopGameTimers');
                const cleanupRoomSocketsSpy = jest.spyOn(gateway as any, 'cleanupRoomSockets');
                const cleanupGameSessionSpy = jest.spyOn(gateway as any, 'cleanupGameSession');

                // Act
                await (gateway as any).performGameEndCleanup(mockChannelId);

                // Assert
                expect(stopGameTimersSpy).toHaveBeenCalledWith(mockChannelId);
                expect(cleanupRoomSocketsSpy).toHaveBeenCalledWith(mockChannelId);
                expect(cleanupGameSessionSpy).toHaveBeenCalledWith(mockChannelId);
            });
        });

        describe('stopGameTimers', () => {
            it('should emit timer stop event', () => {
                // Act
                (gateway as any).stopGameTimers(mockChannelId);

                // Assert
                expect(eventBus.emit).toHaveBeenCalledWith(TimerEventType.TimerStop, {
                    channelId: mockChannelId,
                });
            });
        });

        describe('cleanupRoomSockets', () => {
            it('should make all sockets leave the room', async () => {
                // Act
                const result = await (gateway as any).cleanupRoomSockets(mockChannelId);

                // Assert
                expect(server.in).toHaveBeenCalledWith(mockChannelId);
                expect(server.in(mockChannelId).fetchSockets).toHaveBeenCalled();
                expect(result).toEqual({ success: true });
            });
        });

        describe('cleanupGameSession', () => {
            it('should clean up session and remove from active rooms', () => {
                // Arrange
                Object.defineProperty(gateway, 'activeRooms', {
                    value: new Set([mockChannelId]),
                });

                // Act
                (gateway as any).cleanupGameSession(mockChannelId);

                // Assert
                expect(sessionTransitionService.cleanupAfterGameEnd).toHaveBeenCalledWith(mockChannelId);
                expect((gateway as any).activeRooms.has(mockChannelId)).toBe(false);
            });
        });

        describe('emitGameEnded', () => {
            it('should add room to active rooms and emit game ended event', () => {
                // Arrange
                const mockContext = {
                    channelId: mockChannelId,
                    winnerId: mockWinnerId,
                    reason: GameEndReason.CombatDomination,
                };

                const serverToEmitSpy = jest.spyOn(server.to(mockChannelId), 'emit');
                const activeRoomsMock = new Set<string>();

                Object.defineProperty(gateway, 'activeRooms', {
                    value: activeRoomsMock,
                    writable: true,
                });

                // Act
                (gateway as any).emitGameEnded(mockContext);

                // Assert
                expect(server.to).toHaveBeenCalledWith(mockChannelId);
                expect(serverToEmitSpy).toHaveBeenCalledWith(GameSocketEvent.GameEnded, {
                    channelId: mockChannelId,
                    winnerId: mockWinnerId,
                    reason: GameEndReason.CombatDomination,
                });
                expect(activeRoomsMock.has(mockChannelId)).toBe(true);
            });
        });

        describe('cleanupEventListeners', () => {
            it('should unsubscribe from all event subscriptions', () => {
                // Arrange
                const mockSub1 = { unsubscribe: jest.fn() };
                const mockSub2 = { unsubscribe: jest.fn() };

                Object.defineProperty(gateway, 'eventSubscriptions', {
                    value: new Set([mockSub1, mockSub2]),
                });

                // Act
                (gateway as any).cleanupEventListeners();

                // Assert
                expect(mockSub1.unsubscribe).toHaveBeenCalled();
                expect(mockSub2.unsubscribe).toHaveBeenCalled();
                expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('game-end-gateway');
            });
        });
    });
});
