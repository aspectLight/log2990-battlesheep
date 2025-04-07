/* eslint-disable @typescript-eslint/ban-types */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';

import { BoardChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { BoardChangeOperation, WorldGridEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { BoardUpdatedEventDto, WorldGridEvent } from '@common/dtos/board-event.dto';

import { WorldGridGateway } from './world-grid.gateway';

describe('WorldGridGateway', () => {
    let gateway: WorldGridGateway;
    let mockServer: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockOperationType = BoardChangeOperation.Added;
    const mockTargetElement = {
        position: { row: 1, col: 2 },
        itemType: 'POTION' as any,
        tileType: 'FLOOR' as any,
    };

    // Helper to get private properties
    const getPrivateProperty = <T>(instance: any, propertyName: string): T => {
        return instance[propertyName] as T;
    };

    const mockEventBus = {
        on: jest.fn(),
        emit: jest.fn(),
        unsubscribe: jest.fn(),
        unsubscribeAll: jest.fn(),
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as Server;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WorldGridGateway,
                {
                    provide: EventBusService,
                    useValue: mockEventBus,
                },
            ],
        }).compile();

        gateway = module.get<WorldGridGateway>(WorldGridGateway);

        // Set the WebSocketServer
        (gateway as any).server = mockServer;
    });

    describe('lifecycle methods', () => {
        it('should setup event listeners on module init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(mockEventBus.on).toHaveBeenCalledTimes(1);
            expect(mockEventBus.on).toHaveBeenCalledWith(WorldGridEventType.BoardChanged, expect.any(Function), 'world-grid-gateway');
        });

        it('should call setupEventListeners from onModuleInit', () => {
            // Arrange
            const setupEventListenersSpy = jest.spyOn(gateway as any, 'setupEventListeners');

            // Act
            gateway.onModuleInit();

            // Assert
            expect(setupEventListenersSpy).toHaveBeenCalledTimes(1);
        });

        it('should call subscribeToBoardChangedEvents from setupEventListeners', () => {
            // Arrange
            const subscribeToBoardChangedEventsSpy = jest.spyOn(gateway as any, 'subscribeToBoardChangedEvents');

            const setupEventListeners = getPrivateProperty<Function>(gateway, 'setupEventListeners').bind(gateway);

            // Act
            setupEventListeners();

            // Assert
            expect(subscribeToBoardChangedEventsSpy).toHaveBeenCalledTimes(1);
        });

        it('should cleanup event listeners using cleanupEventListeners method', () => {
            // Arrange
            const cleanupEventListeners = getPrivateProperty<Function>(gateway, 'cleanupEventListeners').bind(gateway);

            // Act
            cleanupEventListeners();

            // Assert
            expect(mockEventBus.unsubscribeAll).toHaveBeenCalledWith('world-grid-gateway');
        });

        it('should cleanup event listeners on module destroy', () => {
            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventBus.unsubscribeAll).toHaveBeenCalledWith('world-grid-gateway');
        });
    });

    describe('event handlers', () => {
        it('should handle board changed event', () => {
            // Arrange
            gateway.onModuleInit();
            const boardChangedEvent: BoardChangedEvent = {
                channelId: mockChannelId,
                operationType: mockOperationType,
                targetElement: mockTargetElement,
                playerId: mockPlayerId,
                type: WorldGridEventType.BoardChanged,
            };

            const boardChangedHandler = mockEventBus.on.mock.calls.find((call) => call[0] === WorldGridEventType.BoardChanged)[1];

            // Act
            boardChangedHandler(boardChangedEvent);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(WorldGridEvent.GridUpdated, {
                channelId: mockChannelId,
                operationType: mockOperationType,
                targetElement: mockTargetElement,
                playerId: mockPlayerId,
            });
        });

        it('should handle board changed event directly', () => {
            // Arrange
            const handleBoardChangedEvent = getPrivateProperty<Function>(gateway, 'handleBoardChangedEvent').bind(gateway);

            const boardChangedEvent: BoardChangedEvent = {
                channelId: mockChannelId,
                operationType: mockOperationType,
                targetElement: mockTargetElement,
                playerId: mockPlayerId,
                type: WorldGridEventType.BoardChanged,
            };

            // Act
            handleBoardChangedEvent(boardChangedEvent);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(WorldGridEvent.GridUpdated, {
                channelId: mockChannelId,
                operationType: mockOperationType,
                targetElement: mockTargetElement,
                playerId: mockPlayerId,
            });
        });
    });

    describe('private methods', () => {
        it('should create board update DTO correctly', () => {
            // Arrange
            const createBoardUpdateDto = getPrivateProperty<Function>(gateway, 'createBoardUpdateDto').bind(gateway);

            const boardChangedEvent: BoardChangedEvent = {
                channelId: mockChannelId,
                operationType: mockOperationType,
                targetElement: mockTargetElement,
                playerId: mockPlayerId,
                type: WorldGridEventType.BoardChanged,
            };

            // Act
            const result = createBoardUpdateDto(boardChangedEvent);

            // Assert
            expect(result).toEqual({
                channelId: mockChannelId,
                operationType: mockOperationType,
                targetElement: mockTargetElement,
                playerId: mockPlayerId,
            });
        });

        it('should broadcast board update correctly', () => {
            // Arrange
            const broadcastBoardUpdate = getPrivateProperty<Function>(gateway, 'broadcastBoardUpdate').bind(gateway);

            const boardUpdate: BoardUpdatedEventDto = {
                channelId: mockChannelId,
                operationType: mockOperationType,
                targetElement: mockTargetElement,
                playerId: mockPlayerId,
            };

            // Act
            broadcastBoardUpdate(mockChannelId, boardUpdate);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(WorldGridEvent.GridUpdated, boardUpdate);
        });

        it('should subscribe to board changed events', () => {
            // Arrange
            const subscribeToBoardChangedEvents = getPrivateProperty<Function>(gateway, 'subscribeToBoardChangedEvents').bind(gateway);

            // Act
            subscribeToBoardChangedEvents();

            // Assert
            expect(mockEventBus.on).toHaveBeenCalledTimes(1);
            expect(mockEventBus.on).toHaveBeenCalledWith(WorldGridEventType.BoardChanged, expect.any(Function), 'world-grid-gateway');
        });
    });
});
