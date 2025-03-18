import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { SessionTransitionService } from '@app/modules/live-session/services/session-transition.service';
import { GameEndReason } from '@common/dto/game-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { GameEndGateway } from './game-end.gateway';

describe('GameEndGateway', () => {
    let gateway: GameEndGateway;
    let eventBusMock: Partial<EventBusService>;
    let liveSessionOrchestratorMock: Partial<LiveSessionOrchestrator>;
    let sessionTransitionServiceMock: Partial<SessionTransitionService>;
    let serverMock: Partial<Server>;
    let loggerMock: Partial<Logger>;

    const mockChannelId = 'mock-channel-id';
    const mockWinnerId = 'mock-winner-id';
    const mockLoserId = 'mock-loser-id';

    beforeEach(async () => {
        eventBusMock = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            emit: jest.fn(),
        };

        liveSessionOrchestratorMock = {
            getSession: jest.fn(),
        };

        sessionTransitionServiceMock = {
            cleanupAfterGameEnd: jest.fn(),
        };

        serverMock = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
            in: jest.fn().mockReturnThis(),
        };

        loggerMock = {
            log: jest.fn(),
            debug: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameEndGateway,
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: liveSessionOrchestratorMock,
                },
                {
                    provide: SessionTransitionService,
                    useValue: sessionTransitionServiceMock,
                },
            ],
        }).compile();

        gateway = module.get<GameEndGateway>(GameEndGateway);
        (gateway as any).server = serverMock;
        (gateway as any).logger = loggerMock;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('afterInit', () => {
        it('should log initialization message', () => {
            gateway.afterInit();
            expect(loggerMock.log).toHaveBeenCalledWith('Game End Gateway initialized');
        });
    });

    describe('onModuleInit', () => {
        it('should set up event listeners', () => {
            (gateway as any).setupEventListeners = jest.fn();

            gateway.onModuleInit();

            expect(gateway['setupEventListeners']).toHaveBeenCalled();
            expect(loggerMock.log).toHaveBeenCalledWith('Game end event listeners set up successfully');
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up event listeners and rooms', () => {
            (gateway as any).cleanupEventListeners = jest.fn();
            (gateway as any).cleanupAllRooms = jest.fn();

            gateway.onModuleDestroy();

            expect(gateway['cleanupEventListeners']).toHaveBeenCalled();
            expect(gateway['cleanupAllRooms']).toHaveBeenCalled();
            expect(loggerMock.log).toHaveBeenCalledWith('Game end gateway cleaned up successfully');
        });
    });

    describe('handleGameEndByCombat', () => {
        it('should emit game ended event for combat domination', () => {
            const gameEndContext = {
                channelId: mockChannelId,
                winnerId: mockWinnerId,
                reason: GameEndReason.CombatDomination,
            };

            jest.spyOn(gateway as any, 'emitGameEnded').mockImplementation();
            jest.spyOn(gateway as any, 'notifyGameEnded').mockImplementation();

            gateway.handleGameEndByCombat(gameEndContext);

            expect(loggerMock.log).toHaveBeenCalledWith(expect.stringContaining('combat domination'));
            expect(gateway['emitGameEnded']).toHaveBeenCalledWith({
                channelId: mockChannelId,
                winnerId: mockWinnerId,
                reason: GameEndReason.CombatDomination,
            });
            expect(gateway['notifyGameEnded']).toHaveBeenCalledWith(mockChannelId);
        });

        it('should handle errors during game end by combat', () => {
            const gameEndContext = {
                channelId: mockChannelId,
                winnerId: mockWinnerId,
                reason: GameEndReason.CombatDomination,
            };

            jest.spyOn(gateway as any, 'emitGameEnded').mockImplementation(() => {
                throw new Error('Test error');
            });

            gateway.handleGameEndByCombat(gameEndContext);

            expect(loggerMock.error).toHaveBeenCalled();
        });
    });

    describe('handlePlayerAbandonedEvent', () => {
        it('should check for last player remaining', () => {
            const event = {
                channelId: mockChannelId,
                playerId: mockLoserId,
            };

            jest.spyOn(gateway as any, 'checkLastPlayerRemaining').mockImplementation();

            (gateway as any).handlePlayerAbandonedEvent(event);

            expect(gateway['checkLastPlayerRemaining']).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('checkLastPlayerRemaining', () => {
        it('should handle single player victory when only one player remains', () => {
            const mockSession = {
                participants: [
                    { id: mockWinnerId, hasAbandoned: false },
                    { id: mockLoserId, hasAbandoned: true },
                ],
            };

            liveSessionOrchestratorMock.getSession = jest.fn().mockReturnValue(mockSession);
            jest.spyOn(gateway as any, 'handleSinglePlayerVictory').mockImplementation();

            (gateway as any).checkLastPlayerRemaining(mockChannelId);

            expect(gateway['handleSinglePlayerVictory']).toHaveBeenCalledWith(mockChannelId, expect.objectContaining({ id: mockWinnerId }));
        });

        it('should not declare victory when multiple active players remain', () => {
            const mockSession = {
                participants: [
                    { id: mockWinnerId, hasAbandoned: false },
                    { id: mockLoserId, hasAbandoned: false },
                    { id: 'another-player', hasAbandoned: true },
                ],
            };

            liveSessionOrchestratorMock.getSession = jest.fn().mockReturnValue(mockSession);
            jest.spyOn(gateway as any, 'handleSinglePlayerVictory').mockImplementation();

            (gateway as any).checkLastPlayerRemaining(mockChannelId);

            expect(gateway['handleSinglePlayerVictory']).not.toHaveBeenCalled();
        });
    });

    describe('performGameEndCleanup', () => {
        it('should stop timers and clean up session', () => {
            jest.spyOn(gateway as any, 'stopGameTimers').mockImplementation();
            jest.spyOn(gateway as any, 'cleanupRoomSockets').mockResolvedValue({ success: true });

            (gateway as any).performGameEndCleanup(mockChannelId);

            expect(gateway['stopGameTimers']).toHaveBeenCalledWith(mockChannelId);
            expect(gateway['cleanupRoomSockets']).toHaveBeenCalledWith(mockChannelId);
            // Cannot directly test the promise chaining, but this is a good start
        });
    });
});
