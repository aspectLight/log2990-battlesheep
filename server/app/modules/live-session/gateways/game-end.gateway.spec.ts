import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';

import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition.service';
import { GameEndGateway } from './game-end.gateway';

import { PlayerAbandonedEvent } from '@app/modules/live-session/events/event-payloads';
import { GameStateEventType, PlayerAbandonmentType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { GameEndReason, GameSocketEvent } from '@common/dtos/game-event.dto';

describe('GameEndGateway', () => {
    let gateway: GameEndGateway;
    let eventBusMock: Partial<EventBusService>;
    let sessionOrchestratorMock: Partial<LiveSessionOrchestrator>;
    let sessionTransitionServiceMock: Partial<SessionTransitionService>;
    let serverMock: Partial<Server>;
    let loggerSpy: jest.SpyInstance;
    let loggerErrorSpy: jest.SpyInstance;

    const mockChannelId = 'test-channel-id';
    const mockWinnerId = 'test-winner-id';

    beforeEach(async () => {
        // Mock socket operations
        const mockRoom = {
            fetchSockets: jest.fn().mockResolvedValue([
                { id: 'socket1', leave: jest.fn() },
                { id: 'socket2', leave: jest.fn() },
            ]),
        };

        serverMock = {
            in: jest.fn().mockReturnValue(mockRoom),
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        // Mock event bus
        eventBusMock = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        };

        // Mock session orchestrator
        sessionOrchestratorMock = {
            getSession: jest.fn(),
        };

        // Mock session transition service
        sessionTransitionServiceMock = {
            cleanupAfterGameEnd: jest.fn(),
        };

        // Spy on logger
        loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
        loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
        jest.spyOn(Logger.prototype, 'warn').mockImplementation();
        jest.spyOn(Logger.prototype, 'debug').mockImplementation();

        // Create module
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameEndGateway,
                { provide: EventBusService, useValue: eventBusMock },
                { provide: LiveSessionOrchestrator, useValue: sessionOrchestratorMock },
                { provide: SessionTransitionService, useValue: sessionTransitionServiceMock },
            ],
        }).compile();

        gateway = module.get<GameEndGateway>(GameEndGateway);
        // Manually set the server property
        (gateway as any).server = serverMock;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('onModuleInit', () => {
        it('should set up event listeners', () => {
            gateway.onModuleInit();

            expect(eventBusMock.on).toHaveBeenCalledTimes(2);
            expect(eventBusMock.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'game-end-gateway');
            expect(eventBusMock.on).toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.any(Function), 'game-end-gateway');
            expect(loggerSpy).toHaveBeenCalledWith('Game end event listeners set up successfully');
        });

        it('should handle errors during initialization', () => {
            const error = new Error('Test error');
            (eventBusMock.on as jest.Mock).mockImplementationOnce(() => {
                throw error;
            });

            gateway.onModuleInit();

            expect(loggerErrorSpy).toHaveBeenCalledWith('Failed to initialize game end event listeners: Test error');
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up event listeners and rooms', () => {
            // Setup subscriptions
            gateway.onModuleInit();

            // Cleanup
            gateway.onModuleDestroy();

            expect(loggerSpy).toHaveBeenCalledWith('Game end gateway cleaned up successfully');
        });

        it('should handle errors during cleanup', () => {
            // Setup with a failing cleanup
            const mockSubscription = {
                unsubscribe: jest.fn().mockImplementationOnce(() => {
                    throw new Error('Test error');
                }),
            };

            (eventBusMock.on as jest.Mock).mockReturnValueOnce(mockSubscription);
            gateway.onModuleInit();

            gateway.onModuleDestroy();

            expect(loggerErrorSpy).toHaveBeenCalledWith('Error cleaning up event listeners: Test error');
        });
    });

    describe('afterInit', () => {
        it('should log initialization', () => {
            gateway.afterInit();
            expect(loggerSpy).toHaveBeenCalledWith('Game End Gateway initialized');
        });
    });

    describe('handleGameEndByCombat', () => {
        it('should emit game ended event', () => {
            const context = {
                channelId: mockChannelId,
                winnerId: mockWinnerId,
                reason: GameEndReason.CombatDomination,
            };

            gateway.handleGameEndByCombat(context);

            // Should emit to socket
            expect(serverMock.to).toHaveBeenCalledWith(mockChannelId);
            expect(serverMock.emit).toHaveBeenCalledWith(
                GameSocketEvent.GameEnded,
                expect.objectContaining({
                    winnerId: mockWinnerId,
                    reason: GameEndReason.CombatDomination,
                }),
            );

            // Should notify event bus
            expect(eventBusMock.emit).toHaveBeenCalledWith(GameStateEventType.GameEnded, { channelId: mockChannelId });
        });

        it('should handle errors during combat end processing', () => {
            const context = {
                channelId: mockChannelId,
                winnerId: mockWinnerId,
                reason: GameEndReason.CombatDomination,
            };

            // Setup error
            (serverMock.to as jest.Mock).mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.handleGameEndByCombat(context);

            expect(loggerErrorSpy).toHaveBeenCalledWith('Error emitting game ended event for channel test-channel-id: Test error');
        });
    });

    describe('handlePlayerAbandonedEvent', () => {
        it('should check for last player and declare winner if only one remains', () => {
            const mockEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: 'abandoned-player-id',
                isCurrentTurnPlayer: false,
            };

            const mockSession = {
                participants: [
                    { id: mockWinnerId, hasAbandoned: false },
                    { id: 'abandoned-player-id', hasAbandoned: true },
                ],
            };

            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValueOnce(mockSession);

            // Trigger the private method directly
            (gateway as any).handlePlayerAbandonedEvent(mockEvent);

            // Should emit to socket
            expect(serverMock.to).toHaveBeenCalledWith(mockChannelId);
            expect(serverMock.emit).toHaveBeenCalledWith(
                GameSocketEvent.GameEnded,
                expect.objectContaining({
                    winnerId: mockWinnerId,
                    reason: GameEndReason.DefaultWin,
                }),
            );

            // Should notify event bus of game ended
            expect(eventBusMock.emit).toHaveBeenCalledWith(GameStateEventType.GameEnded, { channelId: mockChannelId });
        });

        it('should do nothing if more than one player is still active', () => {
            const mockEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: 'abandoned-player-id',
                isCurrentTurnPlayer: false,
            };

            const mockSession = {
                participants: [
                    { id: 'player1', hasAbandoned: false },
                    { id: 'player2', hasAbandoned: false },
                    { id: 'abandoned-player-id', hasAbandoned: true },
                ],
            };

            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValueOnce(mockSession);

            // Trigger the private method directly
            (gateway as any).handlePlayerAbandonedEvent(mockEvent);

            // Should not emit any game ended events
            expect(serverMock.to).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalledWith(GameStateEventType.GameEnded, expect.any(Object));
        });

        it('should handle errors when processing player abandonment', () => {
            const mockEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: 'abandoned-player-id',
                isCurrentTurnPlayer: false,
            };

            (sessionOrchestratorMock.getSession as jest.Mock).mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            // Trigger the private method directly
            (gateway as any).handlePlayerAbandonedEvent(mockEvent);

            expect(loggerErrorSpy).toHaveBeenCalledWith('Error checking last player remaining for channel test-channel-id: Test error');
        });
    });

    describe('handleGameEndedEvent', () => {
        it('should clean up session resources', async () => {
            const mockEvent = {
                type: GameStateEventType.GameEnded,
                channelId: mockChannelId,
            };

            // Mock socket room operations
            const mockSocketLeave = jest.fn();
            const mockRoom = {
                fetchSockets: jest.fn().mockResolvedValue([
                    { id: 'socket1', leave: mockSocketLeave },
                    { id: 'socket2', leave: mockSocketLeave },
                ]),
            };
            (serverMock.in as jest.Mock).mockReturnValue(mockRoom);

            // Trigger the private method directly
            await (gateway as any).handleGameEndedEvent(mockEvent);

            // Should stop timers
            expect(eventBusMock.emit).toHaveBeenCalledWith(TimerEventType.TimerStop, { channelId: mockChannelId });

            // Wait for async code to complete
            await new Promise(process.nextTick);

            // Should clean up session
            expect(sessionTransitionServiceMock.cleanupAfterGameEnd).toHaveBeenCalledWith(mockChannelId);
            expect(loggerSpy).toHaveBeenCalledWith(`Game ended in channel ${mockChannelId}, performing comprehensive cleanup`);
        });

        it('should handle errors during game cleanup', async () => {
            const mockEvent = {
                type: GameStateEventType.GameEnded,
                channelId: mockChannelId,
            };

            // Mock performGameEndCleanup to throw an error
            jest.spyOn(gateway as any, 'performGameEndCleanup').mockImplementation(() => {
                throw new Error('Test error');
            });

            // Trigger the private method directly
            await (gateway as any).handleGameEndedEvent(mockEvent);

            expect(loggerErrorSpy).toHaveBeenCalledWith(`Error handling game ended event for channel ${mockChannelId}: Test error`);
        });
    });
});
