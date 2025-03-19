import { PlayerAttributesUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { PlayerAttributeGateway } from './player-attribute.gateway';

describe('PlayerAttributeGateway', () => {
    let gateway: PlayerAttributeGateway;
    let eventBusMock: jest.Mocked<EventBusService>;
    let serverMock: jest.Mocked<Server>;
    let loggerMock: jest.SpyInstance;
    let eventSubscriptionMock: EventSubscription;

    beforeEach(async () => {
        // Create mock for EventSubscription
        eventSubscriptionMock = {
            unsubscribe: jest.fn(),
        };

        // Create mock for EventBusService
        eventBusMock = {
            on: jest.fn().mockReturnValue(eventSubscriptionMock),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        // Create mock for Server
        serverMock = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        // Create mock for Logger
        loggerMock = jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerAttributeGateway,
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
            ],
        }).compile();

        gateway = module.get<PlayerAttributeGateway>(PlayerAttributeGateway);
        // Manually set the server property since it's not injected
        (gateway as any).server = serverMock;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('onModuleInit', () => {
        it('should set up event listeners', () => {
            // Arrange
            const setupSpy = jest.spyOn(gateway as any, 'setupEventListeners');

            // Act
            gateway.onModuleInit();

            // Assert
            expect(setupSpy).toHaveBeenCalled();
            expect(loggerMock).toHaveBeenCalledWith('Player attribute event listeners set up successfully');
        });

        it('should handle errors during initialization', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            const error = new Error('Initialization error');
            jest.spyOn(gateway as any, 'setupEventListeners').mockImplementation(() => {
                throw error;
            });

            // Act
            gateway.onModuleInit();

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Failed to initialize player attribute event listeners: Initialization error');
            expect(errorMock).toHaveBeenCalledWith(error.stack);
        });

        it('should handle errors with no stack trace', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            const error = new Error('No stack error');
            Object.defineProperty(error, 'stack', { value: undefined });
            jest.spyOn(gateway as any, 'setupEventListeners').mockImplementation(() => {
                throw error;
            });

            // Act
            gateway.onModuleInit();

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Failed to initialize player attribute event listeners: No stack error');
            expect(errorMock).toHaveBeenCalledWith('No stack trace available');
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up event listeners', () => {
            // Arrange
            const cleanupSpy = jest.spyOn(gateway as any, 'cleanupEventListeners');

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(cleanupSpy).toHaveBeenCalled();
            expect(loggerMock).toHaveBeenCalledWith('Player attribute gateway cleaned up successfully');
        });

        it('should handle errors during cleanup', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            const error = new Error('Cleanup error');
            jest.spyOn(gateway as any, 'cleanupEventListeners').mockImplementation(() => {
                throw error;
            });

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Error during player attribute gateway cleanup: Cleanup error');
            expect(errorMock).toHaveBeenCalledWith(error.stack);
        });
    });

    describe('afterInit', () => {
        it('should log initialization message', () => {
            // Act
            gateway.afterInit();

            // Assert
            expect(loggerMock).toHaveBeenCalledWith('Player Attribute Gateway initialized');
        });
    });

    describe('setupEventListeners', () => {
        it('should subscribe to attribute updated events', () => {
            // Act
            (gateway as any).setupEventListeners();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledWith(PlayerEventType.AttributeUpdated, expect.any(Function), 'player-attribute-gateway');
            expect((gateway as any).eventSubscriptions.size).toBe(1);
            expect((gateway as any).eventSubscriptions.has(eventSubscriptionMock)).toBe(true);
        });

        it('should handle subscription error', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            eventBusMock.on.mockImplementation(() => {
                throw new Error('Subscription error');
            });

            // Act
            (gateway as any).setupEventListeners();

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Error setting up event listeners: Subscription error');
        });
    });

    describe('handleAttributeUpdateEvent', () => {
        it('should broadcast attribute update to the channel', () => {
            // Arrange
            const broadcastSpy = jest.spyOn(gateway as any, 'broadcastAttributeUpdate');
            const mockEvent: PlayerAttributesUpdatedEvent = {
                type: PlayerEventType.AttributeUpdated,
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Health,
                newValue: 100,
            };

            // Act
            (gateway as any).handleAttributeUpdateEvent(mockEvent);

            // Assert
            expect(broadcastSpy).toHaveBeenCalledWith({
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Health,
                newValue: 100,
            });
        });

        it('should handle errors during event processing', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            const mockEvent: PlayerAttributesUpdatedEvent = {
                type: PlayerEventType.AttributeUpdated,
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Health,
                newValue: 100,
            };
            jest.spyOn(gateway as any, 'broadcastAttributeUpdate').mockImplementation(() => {
                throw new Error('Broadcast error');
            });

            // Act
            (gateway as any).handleAttributeUpdateEvent(mockEvent);

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Error handling attribute update event for player player-1: Broadcast error');
        });
    });

    describe('broadcastAttributeUpdate', () => {
        it('should emit attribute update event to the channel', () => {
            // Arrange
            const debugSpy = jest.spyOn(Logger.prototype, 'debug').mockImplementation(jest.fn());
            const context = {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Speed,
                newValue: 50,
            };

            // Act
            (gateway as any).broadcastAttributeUpdate(context);

            // Assert
            expect(serverMock.to).toHaveBeenCalledWith('channel-1');
            expect(serverMock.emit).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Speed,
                newValue: 50,
            });
            expect(debugSpy).toHaveBeenCalledWith('Broadcasted attribute update: speed=50 for player player-1 in channel channel-1');
        });

        it('should handle errors during broadcast', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            const context = {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Defense,
                newValue: 30,
            };
            serverMock.to.mockImplementation(() => {
                throw new Error('Socket error');
            });

            // Act
            (gateway as any).broadcastAttributeUpdate(context);

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Error broadcasting attribute update for player player-1: Socket error');
        });
    });

    describe('cleanupEventListeners', () => {
        it('should unsubscribe from all events', () => {
            // Arrange
            (gateway as any).eventSubscriptions.add(eventSubscriptionMock);
            const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());

            // Act
            (gateway as any).cleanupEventListeners();

            // Assert
            expect(eventSubscriptionMock.unsubscribe).toHaveBeenCalled();
            expect((gateway as any).eventSubscriptions.size).toBe(0);
            expect(eventBusMock.unsubscribeAll).toHaveBeenCalledWith('player-attribute-gateway');
            expect(logSpy).toHaveBeenCalledWith('Cleaned up all event subscriptions');
        });

        it('should handle errors during cleanup', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            (gateway as any).eventSubscriptions.add(eventSubscriptionMock);
            const unsubscribeFn = eventSubscriptionMock.unsubscribe as jest.Mock;
            unsubscribeFn.mockImplementation(() => {
                throw new Error('Unsubscribe error');
            });

            // Act
            (gateway as any).cleanupEventListeners();

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Error cleaning up event listeners: Unsubscribe error');
        });
    });

    describe('handleError', () => {
        it('should log error message with stack trace', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            const error = new Error('Test error');

            // Act
            (gateway as any).handleError('Error message', error);

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Error message: Test error');
            expect(errorMock).toHaveBeenCalledWith(error.stack);
        });

        it('should log error message without stack trace', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            const error = new Error('Test error without stack');
            Object.defineProperty(error, 'stack', { value: undefined });

            // Act
            (gateway as any).handleError('Error message', error);

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Error message: Test error without stack');
            expect(errorMock).toHaveBeenCalledWith('No stack trace available');
        });

        it('should handle unknown error types', () => {
            // Arrange
            const errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
            const error = 'string error';

            // Act
            (gateway as any).handleError('Error message', error);

            // Assert
            expect(errorMock).toHaveBeenCalledWith('Error message: Unknown error');
            expect(errorMock).toHaveBeenCalledWith('No stack trace available');
        });
    });

    // Test all attribute types are handled correctly
    describe('attribute types handling', () => {
        it('should handle health attribute updates', () => {
            // Arrange
            const context = {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Health,
                newValue: 75,
            };

            // Act
            (gateway as any).broadcastAttributeUpdate(context);

            // Assert
            expect(serverMock.emit).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Health,
                newValue: 75,
            });
        });

        it('should handle attack attribute updates', () => {
            // Arrange
            const context = {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Attack,
                newValue: 25,
            };

            // Act
            (gateway as any).broadcastAttributeUpdate(context);

            // Assert
            expect(serverMock.emit).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Attack,
                newValue: 25,
            });
        });

        it('should handle speed attribute updates', () => {
            // Arrange
            const context = {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Speed,
                newValue: 40,
            };

            // Act
            (gateway as any).broadcastAttributeUpdate(context);

            // Assert
            expect(serverMock.emit).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Speed,
                newValue: 40,
            });
        });

        it('should handle defense attribute updates', () => {
            // Arrange
            const context = {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Defense,
                newValue: 60,
            };

            // Act
            (gateway as any).broadcastAttributeUpdate(context);

            // Assert
            expect(serverMock.emit).toHaveBeenCalledWith(PlayerSocketEvent.AttributeUpdated, {
                channelId: 'channel-1',
                playerId: 'player-1',
                attributeType: Attribute.Defense,
                newValue: 60,
            });
        });
    });
});
