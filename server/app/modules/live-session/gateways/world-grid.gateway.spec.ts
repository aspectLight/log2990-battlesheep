import { BoardChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { BoardChangeOperation, WorldGridEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { WorldGridEvent } from '@common/dto/board-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { WorldGridGateway } from './world-grid.gateway';

describe('WorldGridGateway', () => {
    let gateway: WorldGridGateway;
    let eventBus: jest.Mocked<EventBusService>;
    let server: jest.Mocked<Server>;
    let logger: { log: jest.Mock; debug: jest.Mock; error: jest.Mock };

    beforeEach(async () => {
        logger = {
            log: jest.fn(),
            debug: jest.fn(),
            error: jest.fn(),
        };

        jest.spyOn(Logger.prototype, 'log').mockImplementation(logger.log);
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(logger.debug);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(logger.error);

        // Mock EventBusService
        eventBus = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            unsubscribeAll: jest.fn(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        // Mock socket.io Server
        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WorldGridGateway,
                {
                    provide: EventBusService,
                    useValue: eventBus,
                },
            ],
        }).compile();

        gateway = module.get<WorldGridGateway>(WorldGridGateway);

        // Inject the server
        (gateway as any).server = server;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('should initialize correctly', () => {
        gateway.afterInit();
        expect(logger.log).toHaveBeenCalledWith('WorldGridGateway initialized');
    });

    describe('onModuleInit', () => {
        it('should set up event listeners', () => {
            gateway.onModuleInit();
            expect(eventBus.on).toHaveBeenCalledWith(WorldGridEventType.BoardChanged, expect.any(Function), 'world-grid-gateway');
            expect(logger.log).toHaveBeenCalledWith('World grid event listeners set up');
        });

        it('should handle errors during setup', () => {
            eventBus.on.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.onModuleInit();
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Failed to set up event listeners'));
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up event listeners', () => {
            gateway.onModuleDestroy();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('world-grid-gateway');
            expect(logger.log).toHaveBeenCalledWith('World grid event listeners cleaned up');
        });

        it('should handle errors during cleanup', () => {
            eventBus.unsubscribeAll.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.onModuleDestroy();
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error cleaning up event listeners'));
        });
    });

    describe('handleBoardChangedEvent', () => {
        it('should broadcast board updates to the correct channel', () => {
            const mockEvent: BoardChangedEvent = {
                type: WorldGridEventType.BoardChanged,
                channelId: 'test-channel',
                operationType: BoardChangeOperation.Added,
                targetElement: {
                    position: { row: 1, col: 1 },
                    itemType: ItemType.Trap,
                },
            };

            // Manually invoke the private method
            (gateway as any).handleBoardChangedEvent(mockEvent);

            expect(server.to).toHaveBeenCalledWith('test-channel');
            expect(server.emit).toHaveBeenCalledWith(WorldGridEvent.GridUpdated, {
                channelId: 'test-channel',
                operationType: BoardChangeOperation.Added,
                targetElement: {
                    position: { row: 1, col: 1 },
                    itemType: ItemType.Trap,
                },
            });
        });

        it('should handle errors during board update', () => {
            const mockEvent: BoardChangedEvent = {
                type: WorldGridEventType.BoardChanged,
                channelId: 'test-channel',
                operationType: BoardChangeOperation.Added,
                targetElement: {
                    position: { row: 1, col: 1 },
                    itemType: ItemType.Trap,
                },
            };

            // Make server.to throw an error
            server.to.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            // Manually invoke the private method
            (gateway as any).handleBoardChangedEvent(mockEvent);

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error handling board changed event for channel test-channel'));
        });
    });
});
