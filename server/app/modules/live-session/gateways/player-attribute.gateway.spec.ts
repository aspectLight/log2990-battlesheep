import { PlayerAttributesUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerAttributeUpdatedEventDto, PlayerSocketEvent } from '@common/dto/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { PlayerAttributeGateway } from './player-attribute.gateway';

describe('PlayerAttributeGateway', () => {
    let gateway: PlayerAttributeGateway;
    let eventBus: jest.Mocked<EventBusService>;
    let server: jest.Mocked<Server>;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock; debug: jest.Mock };

    // Mock data
    const mockChannelId = 'test-channel';
    const mockPlayerId = 'test-player';

    const mockAttributeUpdate: PlayerAttributesUpdatedEvent = {
        type: PlayerEventType.AttributeUpdated,
        channelId: mockChannelId,
        playerId: mockPlayerId,
        attributeType: Attribute.Attack,
        newValue: 15,
    };

    beforeEach(async () => {
        logger = {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            debug: jest.fn(),
        };

        jest.spyOn(Logger.prototype, 'log').mockImplementation(logger.log);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(logger.warn);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(logger.error);
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(logger.debug);

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        eventBus = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerAttributeGateway,
                {
                    provide: EventBusService,
                    useValue: eventBus,
                },
            ],
        }).compile();

        gateway = module.get<PlayerAttributeGateway>(PlayerAttributeGateway);
        // Inject the server
        (gateway as any).server = server;

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('should initialize correctly', () => {
        gateway.afterInit();
        expect(logger.log).toHaveBeenCalledWith('Player Attribute Gateway initialized');
    });

    it('should set up event listeners on module init', () => {
        gateway.onModuleInit();

        expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.AttributeUpdated, expect.any(Function), 'player-attribute-gateway');

        expect(logger.log).toHaveBeenCalledWith('Player attribute event listeners set up successfully');
    });

    it('should clean up event listeners on module destroy', () => {
        gateway.onModuleDestroy();

        expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-attribute-gateway');
        expect(logger.log).toHaveBeenCalledWith('Player attribute gateway cleaned up successfully');
    });

    describe('attribute update event handling', () => {
        it('should broadcast attribute update when event is received', () => {
            // Set up the event handling first
            gateway.onModuleInit();

            // Get the event handler function
            const eventHandler = eventBus.on.mock.calls[0][1];

            // Call the handler with mock data
            eventHandler(mockAttributeUpdate);

            // Check that the server broadcast was called correctly
            expect(server.to).toHaveBeenCalledWith(mockChannelId);

            expect(server.emit).toHaveBeenCalledWith(
                PlayerSocketEvent.AttributeUpdated,
                expect.objectContaining<PlayerAttributeUpdatedEventDto>({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    attributeType: Attribute.Attack,
                    newValue: 15,
                }),
            );

            expect(logger.debug).toHaveBeenCalledWith(expect.stringContaining('Broadcasted attribute update'));
        });

        it('should handle errors during attribute update', () => {
            // Force an error during event broadcast
            server.to.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            // Set up the event handling
            gateway.onModuleInit();

            // Get the event handler function
            const eventHandler = eventBus.on.mock.calls[0][1];

            // Call the handler with mock data
            eventHandler(mockAttributeUpdate);

            // Should log error
            expect(logger.error).toHaveBeenNthCalledWith(
                1,
                expect.stringContaining(`Error broadcasting attribute update for player ${mockPlayerId}: Test error`),
            );
        });

        it('should handle error during event setup', () => {
            // Force an error during event subscription
            eventBus.on.mockImplementationOnce(() => {
                throw new Error('Subscription error');
            });

            gateway.onModuleInit();

            expect(logger.error).toHaveBeenNthCalledWith(1, expect.stringContaining('Error setting up event listeners: Subscription error'));
        });

        it('should handle error during event cleanup', () => {
            // Force an error during cleanup
            eventBus.unsubscribeAll.mockImplementationOnce(() => {
                throw new Error('Cleanup error');
            });

            gateway.onModuleDestroy();

            expect(logger.error).toHaveBeenNthCalledWith(1, expect.stringContaining('Error cleaning up event listeners: Cleanup error'));
        });
    });
});
