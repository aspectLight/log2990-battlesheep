/* eslint-disable max-lines */
import { BoardChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { BoardChangeOperation, WorldGridEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { WorldGridEvent } from '@common/dtos/board-event.dto';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { WorldGridGateway } from './world-grid.gateway';

import { BoardElement } from '@app/modules/live-session/events/event-models';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { TileType } from '@common/enums/tile.enum';

describe('WorldGridGateway', () => {
    let gateway: WorldGridGateway;
    let eventBusMock: jest.Mocked<EventBusService>;
    let serverMock: jest.Mocked<Server>;
    let socketToMock: any;
    let testChannel: string;

    const createMockEventSubscription = (): jest.Mocked<EventSubscription> => ({
        unsubscribe: jest.fn(),
    });

    // Test constants
    const SUBSCRIBER_ID = 'world-grid-gateway';
    const NUM_EVENT_TYPES = 1; // Only subscribing to BoardChanged events

    // Sample test data
    const testPosition: GridCoordinate = { row: 5, col: 10 };
    const testBoardElement: BoardElement = {
        position: testPosition,
        tileType: TileType.Grass,
    };

    beforeEach(async () => {
        socketToMock = {
            emit: jest.fn(),
        };

        serverMock = {
            to: jest.fn().mockReturnValue(socketToMock),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        eventBusMock = {
            on: jest.fn().mockImplementation(() => createMockEventSubscription()),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        testChannel = 'test-channel';

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WorldGridGateway,
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
            ],
        })
            .setLogger({
                log: jest.fn(),
                error: jest.fn(),
                warn: jest.fn(),
                debug: jest.fn(),
                verbose: jest.fn(),
            })
            .compile();

        gateway = module.get<WorldGridGateway>(WorldGridGateway);
        // Set the server manually since it's using the @WebSocketServer decorator
        (gateway as any).server = serverMock;
    });

    describe('lifecycle hooks', () => {
        it('should set up event listeners during module initialization', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledTimes(NUM_EVENT_TYPES);
            expect(eventBusMock.on).toHaveBeenCalledWith(WorldGridEventType.BoardChanged, expect.any(Function), SUBSCRIBER_ID);
        });

        it('should handle errors in setupEventListeners during initialization', () => {
            // Arrange
            jest.spyOn(gateway as any, 'subscribeToBoardChangedEvents').mockImplementationOnce(() => {
                throw new Error('Subscription error');
            });
            const errorSpy = jest.spyOn((gateway as any).logger, 'error');

            // Act
            gateway.onModuleInit();

            // Assert
            expect(errorSpy).toHaveBeenCalled();
        });

        it('should clean up event listeners on module destruction', () => {
            // Arrange
            const subscriptionMock = createMockEventSubscription();
            (gateway as any).eventSubscriptions = new Set([subscriptionMock]);

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(subscriptionMock.unsubscribe).toHaveBeenCalledTimes(1);
            expect(eventBusMock.unsubscribeAll).toHaveBeenCalledWith(SUBSCRIBER_ID);
        });

        it('should handle errors during event listener cleanup', () => {
            // Arrange
            const subscriptionMock = {
                unsubscribe: jest.fn().mockImplementationOnce(() => {
                    throw new Error('Unsubscribe error');
                }),
            };
            (gateway as any).eventSubscriptions = new Set([subscriptionMock]);
            const errorSpy = jest.spyOn((gateway as any).logger, 'error');

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(errorSpy).toHaveBeenCalled();
        });

        it('should log initialization message when afterInit is called', () => {
            // Arrange
            const logSpy = jest.spyOn((gateway as any).logger, 'log');

            // Act
            gateway.afterInit();

            // Assert
            expect(logSpy).toHaveBeenCalledWith('WorldGridGateway initialized');
        });
    });

    describe('event handling', () => {
        it('should handle board changed events', () => {
            // Arrange
            let boardChangedHandler: (event: BoardChangedEvent) => void;
            eventBusMock.on.mockImplementation((eventType, handler) => {
                if (eventType === WorldGridEventType.BoardChanged) {
                    boardChangedHandler = handler;
                }
                return createMockEventSubscription();
            });

            gateway.onModuleInit();
            const event: BoardChangedEvent = {
                type: WorldGridEventType.BoardChanged,
                channelId: testChannel,
                operationType: BoardChangeOperation.Added,
                targetElement: testBoardElement,
            };

            // Act
            boardChangedHandler(event);

            // Assert
            expect(serverMock.to).toHaveBeenCalledWith(testChannel);
            expect(socketToMock.emit).toHaveBeenCalledWith(WorldGridEvent.GridUpdated, {
                channelId: testChannel,
                operationType: BoardChangeOperation.Added,
                targetElement: testBoardElement,
            });
        });

        it('should handle errors during board changed event processing', () => {
            // Arrange
            let boardChangedHandler: (event: BoardChangedEvent) => void;
            eventBusMock.on.mockImplementation((eventType, handler) => {
                if (eventType === WorldGridEventType.BoardChanged) {
                    boardChangedHandler = handler;
                }
                return createMockEventSubscription();
            });

            gateway.onModuleInit();
            const event: BoardChangedEvent = {
                type: WorldGridEventType.BoardChanged,
                channelId: testChannel,
                operationType: BoardChangeOperation.Added,
                targetElement: testBoardElement,
            };

            // Mock implementation to throw an error
            serverMock.to.mockImplementationOnce(() => {
                throw new Error('Broadcast error');
            });

            // Act
            boardChangedHandler(event);

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });
    });

    describe('private methods', () => {
        it('should set up event listeners', () => {
            // Act
            (gateway as any).setupEventListeners();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledTimes(NUM_EVENT_TYPES);
        });

        it('should handle errors during event listener setup', () => {
            // Arrange
            eventBusMock.on.mockImplementationOnce(() => {
                throw new Error('Setup error');
            });

            // Act
            (gateway as any).setupEventListeners();

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });

        it('should subscribe to board changed events', () => {
            // Act
            (gateway as any).subscribeToBoardChangedEvents();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledWith(WorldGridEventType.BoardChanged, expect.any(Function), SUBSCRIBER_ID);
            expect((gateway as any).eventSubscriptions.size).toBe(1);
        });

        it('should create a board update DTO', () => {
            // Arrange
            const event: BoardChangedEvent = {
                type: WorldGridEventType.BoardChanged,
                channelId: testChannel,
                operationType: BoardChangeOperation.Added,
                targetElement: testBoardElement,
            };

            // Act
            const result = (gateway as any).createBoardUpdateDto(event);

            // Assert
            expect(result).toEqual({
                channelId: testChannel,
                operationType: BoardChangeOperation.Added,
                targetElement: testBoardElement,
            });
        });

        it('should broadcast board updates', () => {
            // Arrange
            const boardUpdate = {
                channelId: testChannel,
                operationType: BoardChangeOperation.Added,
                targetElement: testBoardElement,
            };

            // Act
            (gateway as any).broadcastBoardUpdate(testChannel, boardUpdate);

            // Assert
            expect(serverMock.to).toHaveBeenCalledWith(testChannel);
            expect(socketToMock.emit).toHaveBeenCalledWith(WorldGridEvent.GridUpdated, boardUpdate);
        });

        it('should clean up event listeners', () => {
            // Arrange
            const subscription1 = createMockEventSubscription();
            const subscription2 = createMockEventSubscription();
            (gateway as any).eventSubscriptions = new Set([subscription1, subscription2]);

            // Act
            (gateway as any).cleanupEventListeners();

            // Assert
            expect(subscription1.unsubscribe).toHaveBeenCalled();
            expect(subscription2.unsubscribe).toHaveBeenCalled();
            expect((gateway as any).eventSubscriptions.size).toBe(0);
            expect(eventBusMock.unsubscribeAll).toHaveBeenCalledWith(SUBSCRIBER_ID);
        });

        it('should handle error objects with message and stack', () => {
            // Arrange
            const errorMessage = 'Test error message';
            const error = new Error(errorMessage);
            error.stack = 'Test stack trace';
            const logSpy = jest.spyOn((gateway as any).logger, 'error');

            // Act
            (gateway as any).handleError('Test context', error);

            // Assert
            expect(logSpy).toHaveBeenCalledWith(`Test context: ${errorMessage}`);
            expect(logSpy).toHaveBeenCalledWith('Test stack trace');
        });

        it('should handle error objects with message but no stack', () => {
            // Arrange
            const errorMessage = 'Test error message';
            const error = new Error(errorMessage);
            error.stack = undefined;
            const logSpy = jest.spyOn((gateway as any).logger, 'error');

            // Act
            (gateway as any).handleError('Test context', error);

            // Assert
            expect(logSpy).toHaveBeenCalledWith(`Test context: ${errorMessage}`);
            expect(logSpy).toHaveBeenCalledWith('No stack trace available');
        });

        it('should handle non-Error objects', () => {
            // Arrange
            const error = 'String error';
            const logSpy = jest.spyOn((gateway as any).logger, 'error');

            // Act
            (gateway as any).handleError('Test context', error);

            // Assert
            expect(logSpy).toHaveBeenCalledWith('Test context: Unknown error');
            expect(logSpy).toHaveBeenCalledWith('No stack trace available');
        });
    });
});
