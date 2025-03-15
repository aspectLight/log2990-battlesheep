import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/types/player.event-type';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EventBusService } from './event-bus.service';

jest.mock('@app/common', () => ({
    Logger: {
        overrideLogger: jest.fn(),
        prototype: {
            debug: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        },
    },
}));

describe('EventBusService', () => {
    let service: EventBusService;
    let logger: jest.Mocked<Logger>;
    const mockChannelId = 'test-channel';
    const mockPosition: GridCoordinate = { row: 0, col: 0 };

    beforeEach(async () => {
        const loggerMock = {
            debug: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                EventBusService,
                {
                    provide: 'logger',
                    useFactory: () => loggerMock,
                },
            ],
        }).compile();

        service = module.get<EventBusService>(EventBusService);
        logger = module.get('logger');
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('emit and subscribe', () => {
        it('should notify subscribers when an event is emitted', () => {
            const eventType = PlayerEventType.PositionUpdated;
            const eventData = {
                channelId: 'test-channel',
                playerId: 'test-player',
                positionUpdate: { row: 0, col: 0 } as GridCoordinate,
                updateType: PositionUpdateType.Movement,
            };
            const subscriber = jest.fn();

            const subscription = service.on(eventType, subscriber);
            service.emit(eventType, eventData);

            expect(subscriber).toHaveBeenCalledWith({ type: eventType, ...eventData });
            expect(logger.debug).toHaveBeenCalledWith(`Event emitted: ${eventType} for channel ${eventData.channelId}`);

            subscription.unsubscribe();
        });

        it('should only notify subscribers of the correct event type', () => {
            const subscriber1 = jest.fn();
            const subscriber2 = jest.fn();

            const subscription1 = service.on(PlayerEventType.PositionUpdated, subscriber1);
            const subscription2 = service.on(PlayerEventType.MovementCompleted, subscriber2);

            service.emit(PlayerEventType.PositionUpdated, {
                channelId: 'test-channel',
                playerId: 'test-player',
                positionUpdate: { row: 0, col: 0 } as GridCoordinate,
                updateType: PositionUpdateType.Movement,
            });

            expect(subscriber1).toHaveBeenCalledWith({
                type: PlayerEventType.PositionUpdated,
                channelId: 'test-channel',
                playerId: 'test-player',
                positionUpdate: { row: 0, col: 0 },
                updateType: PositionUpdateType.Movement,
            });
            expect(subscriber2).not.toHaveBeenCalled();

            subscription1.unsubscribe();
            subscription2.unsubscribe();
        });

        it('should handle multiple subscribers for the same event', () => {
            const eventType = PlayerEventType.PositionUpdated;
            const eventData = {
                channelId: 'test-channel',
                playerId: 'test-player',
                positionUpdate: { row: 0, col: 0 } as GridCoordinate,
                updateType: PositionUpdateType.Movement,
            };
            const subscriber1 = jest.fn();
            const subscriber2 = jest.fn();

            const subscription1 = service.on(eventType, subscriber1);
            const subscription2 = service.on(eventType, subscriber2);

            service.emit(eventType, eventData);

            expect(subscriber1).toHaveBeenCalledWith({ type: eventType, ...eventData });
            expect(subscriber2).toHaveBeenCalledWith({ type: eventType, ...eventData });

            subscription1.unsubscribe();
            subscription2.unsubscribe();
        });

        it('should allow unsubscribing from events', () => {
            const eventType = PlayerEventType.PositionUpdated;
            const eventData = {
                channelId: 'test-channel',
                playerId: 'test-player',
                positionUpdate: { row: 0, col: 0 } as GridCoordinate,
                updateType: PositionUpdateType.Movement,
            };
            const subscriber = jest.fn();

            const subscription = service.on(eventType, subscriber);
            service.emit(eventType, eventData);

            expect(subscriber).toHaveBeenCalledTimes(1);

            subscription.unsubscribe();
            service.emit(eventType, eventData);

            expect(subscriber).toHaveBeenCalledTimes(1);
        });

        it('should add type to event payload', (done) => {
            const testEvent = {
                channelId: mockChannelId,
                playerId: 'player1',
                finalPosition: mockPosition,
            };

            service.on(PlayerEventType.MovementCompleted, (event) => {
                expect(event).toEqual({
                    type: PlayerEventType.MovementCompleted,
                    ...testEvent,
                });
                done();
            });

            service.emit(PlayerEventType.MovementCompleted, testEvent);
        });
    });
});
