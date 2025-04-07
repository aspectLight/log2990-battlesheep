/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment/player-abandonment.service';

import { DebugModeEventType } from '@common/dtos/debug-event.dto';
import { PlayerAbandonmentRequestDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { PlayerAbandonmentGateway } from './player-abandonment.gateway';

describe('PlayerAbandonmentGateway', () => {
    let gateway: PlayerAbandonmentGateway;
    let playerAbandonmentService: PlayerAbandonmentService;
    let eventBus: EventBusService;
    let sessionOrchestrator: LiveSessionOrchestrator;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockSubscription = { unsubscribe: jest.fn() };
    const mockSocket = {
        id: 'socket123',
        leave: jest.fn(),
    } as unknown as Socket;

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerAbandonmentGateway,
                {
                    provide: PlayerAbandonmentService,
                    useValue: {
                        handlePlayerAbandonment: jest.fn(),
                        getAbandonedPlayer: jest.fn(),
                    },
                },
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
                    },
                },
            ],
        }).compile();

        gateway = module.get<PlayerAbandonmentGateway>(PlayerAbandonmentGateway);
        playerAbandonmentService = module.get<PlayerAbandonmentService>(PlayerAbandonmentService);
        eventBus = module.get<EventBusService>(EventBusService);
        sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);

        // Mock socket.io server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Set the private server property
        Object.defineProperty(gateway, 'server', { value: server });
    });

    describe('initialization and cleanup', () => {
        it('should subscribe to events on init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'player-abandonment-gateway');
        });

        it('should clean up event listeners on destroy', () => {
            // Arrange
            const mockEventSub = { unsubscribe: jest.fn() };

            // Set the private eventSubscriptions property
            Object.defineProperty(gateway, 'eventSubscriptions', { value: new Set([mockEventSub]) });

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventSub.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-abandonment-gateway');
        });
    });

    describe('handlePlayerAbandon', () => {
        it('should process voluntary abandonment successfully', () => {
            // Arrange
            const abandonmentRequest: PlayerAbandonmentRequestDto = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
            };

            jest.spyOn(playerAbandonmentService, 'handlePlayerAbandonment').mockReturnValue(true);

            // Act
            const result = gateway.handlePlayerAbandon(mockSocket, abandonmentRequest);

            // Assert
            expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(mockSocket.leave).toHaveBeenCalledWith(mockChannelId);
            expect(result).toBe(true);
        });

        it('should return false if abandonment handling fails', () => {
            // Arrange
            const abandonmentRequest: PlayerAbandonmentRequestDto = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
            };

            jest.spyOn(playerAbandonmentService, 'handlePlayerAbandonment').mockReturnValue(false);

            // Act
            const result = gateway.handlePlayerAbandon(mockSocket, abandonmentRequest);

            // Assert
            expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(mockSocket.leave).not.toHaveBeenCalled();
            expect(result).toBe(false);
        });

        it('should disable debug mode if host abandons', () => {
            // Arrange
            const abandonmentRequest: PlayerAbandonmentRequestDto = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
            };

            const mockSession = {
                hostId: mockPlayerId,
                state: {
                    debugModeEnabled: true,
                },
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession as any);
            jest.spyOn(playerAbandonmentService, 'handlePlayerAbandonment').mockReturnValue(true);

            // Act
            gateway.handlePlayerAbandon(mockSocket, abandonmentRequest);

            // Assert
            expect(mockSession.state.debugModeEnabled).toBe(false);
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(DebugModeEventType.DebugModeChanged, {
                channelId: mockChannelId,
                debugModeEnabled: false,
            });
        });

        it('should not disable debug mode if player is not host', () => {
            // Arrange
            const abandonmentRequest: PlayerAbandonmentRequestDto = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
            };

            const mockSession = {
                hostId: 'other-player',
                state: {
                    debugModeEnabled: true,
                },
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession as any);
            jest.spyOn(playerAbandonmentService, 'handlePlayerAbandonment').mockReturnValue(true);

            // Act
            gateway.handlePlayerAbandon(mockSocket, abandonmentRequest);

            // Assert
            expect(mockSession.state.debugModeEnabled).toBe(true);
            expect(server.to).not.toHaveBeenCalledWith(DebugModeEventType.DebugModeChanged);
        });

        it('should not try to disable debug mode if session not found', () => {
            // Arrange
            const abandonmentRequest: PlayerAbandonmentRequestDto = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
            };

            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);
            jest.spyOn(playerAbandonmentService, 'handlePlayerAbandonment').mockReturnValue(true);

            // Act
            gateway.handlePlayerAbandon(mockSocket, abandonmentRequest);

            // Assert
            expect(server.to).not.toHaveBeenCalledWith(DebugModeEventType.DebugModeChanged);
        });
    });

    describe('event handlers', () => {
        it('should handle PlayerAbandoned events and broadcast abandonment', () => {
            // Arrange
            const mockEvent = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
                type: PlayerAbandonmentType.PlayerAbandoned,
                isCurrentTurnPlayer: false,
            };

            jest.spyOn(playerAbandonmentService, 'getAbandonedPlayer').mockReturnValue({ hasAbandoned: true } as any);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const eventHandler = onSpy.mock.calls[0][1];

            // Act
            eventHandler(mockEvent);

            // Assert
            expect(playerAbandonmentService.getAbandonedPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(PlayerSocketEvent.AbandonmentUpdated, {
                playerId: mockPlayerId,
                channelId: mockChannelId,
                hasAbandoned: true,
            });
        });

        it('should not broadcast if abandoned player not found', () => {
            // Arrange
            const mockEvent = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
                type: PlayerAbandonmentType.PlayerAbandoned,
                isCurrentTurnPlayer: false,
            };

            jest.spyOn(playerAbandonmentService, 'getAbandonedPlayer').mockReturnValue(null);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const eventHandler = onSpy.mock.calls[0][1];

            // Act
            eventHandler(mockEvent);

            // Assert
            expect(playerAbandonmentService.getAbandonedPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(server.to).not.toHaveBeenCalled();
        });

        it('should create and return abandonment DTO with correct properties', () => {
            // Arrange

            // This test accesses the private method through the event handler
            const mockEvent = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
                type: PlayerAbandonmentType.PlayerAbandoned,
                isCurrentTurnPlayer: false,
            };

            jest.spyOn(playerAbandonmentService, 'getAbandonedPlayer').mockReturnValue({ hasAbandoned: true } as any);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const eventHandler = onSpy.mock.calls[0][1];

            // Act
            eventHandler(mockEvent);

            // Assert
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(PlayerSocketEvent.AbandonmentUpdated, {
                playerId: mockPlayerId,
                channelId: mockChannelId,
                hasAbandoned: true,
            });
        });
    });
});
