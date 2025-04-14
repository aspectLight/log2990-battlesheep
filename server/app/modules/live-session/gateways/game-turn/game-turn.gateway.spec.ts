import { GameSocketEvent } from '@common/dtos/game-event.dto';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';

import { CurrentPlayerChangedEvent, NextPlayerChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { GameTurnEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { GameTurnGateway } from './game-turn.gateway';

describe('GameTurnGateway', () => {
    let gateway: GameTurnGateway;
    let eventBus: EventBusService;
    let server: Server;

    const mockChannelId = 'test-channel-id';
    const mockPlayerId = 'test-player-id';
    const mockSubscription = { unsubscribe: jest.fn() };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameTurnGateway,
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        unsubscribeAll: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<GameTurnGateway>(GameTurnGateway);
        eventBus = module.get<EventBusService>(EventBusService);

        // Mock server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Set the private server property using reflection
        Object.defineProperty(gateway, 'server', { value: server });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('initialization and cleanup', () => {
        it('should subscribe to turn events on init', () => {
            gateway.onModuleInit();

            expect(eventBus.on).toHaveBeenCalledWith(GameTurnEventType.CurrentPlayerChanged, expect.any(Function), 'game-turn-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(GameTurnEventType.NextPlayerChanged, expect.any(Function), 'game-turn-gateway');
        });

        it('should unsubscribe from events on destroy', () => {
            // Set up mock subscriptions
            const mockEventSub1 = { unsubscribe: jest.fn() };
            const mockEventSub2 = { unsubscribe: jest.fn() };

            jest.spyOn(eventBus, 'on').mockReturnValueOnce(mockEventSub1).mockReturnValueOnce(mockEventSub2);

            // Subscribe to events
            gateway.onModuleInit();

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventSub1.unsubscribe).toHaveBeenCalled();
            expect(mockEventSub2.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('game-turn-gateway');
        });
    });

    describe('event handlers', () => {
        it('should handle current player changed events', () => {
            // Setup
            const mockEvent: CurrentPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.CurrentPlayerChanged,
            };

            // Get the current player changed handler
            const onSpy = jest.spyOn(eventBus, 'on');
            gateway.onModuleInit(); // Register handlers
            const currentPlayerChangedHandler = onSpy.mock.calls[0][1]; // First event subscription

            // Act
            currentPlayerChangedHandler(mockEvent);

            // Assert the server emits to the channel
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(GameSocketEvent.CurrentPlayerChanged, {
                channelId: mockChannelId,
                playerId: mockPlayerId,
            });
        });

        it('should handle next player changed events', () => {
            // Setup
            const mockEvent: NextPlayerChangedEvent = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                type: GameTurnEventType.NextPlayerChanged,
            };

            // Get the next player changed handler
            const onSpy = jest.spyOn(eventBus, 'on');
            gateway.onModuleInit(); // Register handlers
            const nextPlayerChangedHandler = onSpy.mock.calls[1][1]; // Second event subscription

            // Act
            nextPlayerChangedHandler(mockEvent);

            // Assert the server emits to the channel
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(GameSocketEvent.NextPlayerChanged, {
                channelId: mockChannelId,
                playerId: mockPlayerId,
            });
        });
    });
});
