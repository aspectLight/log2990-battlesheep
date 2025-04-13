/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { PlayerInventoryFullEvent, PlayerItemPickupEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerItemPickupService } from '@app/modules/live-session/services/player-inventory-pickup/player-inventory-pickup.service';
import { PlayerInventoryChoiceRequestDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { PlayerItemPickupGateway } from './player-item-pickup.gateway';

fdescribe('PlayerItemPickupGateway', () => {
    let gateway: PlayerItemPickupGateway;
    let eventBus: EventBusService;
    let playerItemPickupService: PlayerItemPickupService;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockPosition = { row: 5, col: 5 };
    const mockItemType = ItemType.Potion;
    const mockSubscription = { unsubscribe: jest.fn() };

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerItemPickupGateway,
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        emit: jest.fn(),
                        unsubscribeAll: jest.fn(),
                    },
                },
                {
                    provide: PlayerItemPickupService,
                    useValue: {
                        handlePlayerInventoryChoice: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<PlayerItemPickupGateway>(PlayerItemPickupGateway);
        eventBus = module.get<EventBusService>(EventBusService);
        playerItemPickupService = module.get<PlayerItemPickupService>(PlayerItemPickupService);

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
            expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.ItemPickup, expect.any(Function), 'player-item-pickup-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.InventoryFull, expect.any(Function), 'player-item-pickup-gateway');
            expect(eventBus.on).toHaveBeenCalledTimes(2);
        });

        it('should clean up event listeners on destroy', () => {
            // Arrange
            const mockEventSub1 = { unsubscribe: jest.fn() };
            const mockEventSub2 = { unsubscribe: jest.fn() };

            // Set the private eventSubscriptions property
            Object.defineProperty(gateway, 'eventSubscriptions', { value: new Set([mockEventSub1, mockEventSub2]) });

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventSub1.unsubscribe).toHaveBeenCalled();
            expect(mockEventSub2.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-item-pickup-gateway');
        });

        it('should setup event subscriptions and add them to the set', () => {
            // Arrange
            const eventSubscriptions = new Set();
            Object.defineProperty(gateway, 'eventSubscriptions', { value: eventSubscriptions });
            
            // Mock the EventBusService.on to return a new subscription object for each call
            const mockSubscription1 = { unsubscribe: jest.fn() };
            const mockSubscription2 = { unsubscribe: jest.fn() };
            jest.spyOn(eventBus, 'on')
                .mockReturnValueOnce(mockSubscription1)
                .mockReturnValueOnce(mockSubscription2);

            // Act
            (gateway as any).setupEventSubscriptions();

            // Assert
            expect(eventBus.on).toHaveBeenCalledTimes(2);
            // Both subscriptions should be added to the set
            expect(eventSubscriptions.has(mockSubscription1)).toBe(true);
            expect(eventSubscriptions.has(mockSubscription2)).toBe(true);
            expect(eventSubscriptions.size).toBe(2);
        });
    });

    describe('handleInventoryChoiceFromClient', () => {
        it('should process inventory choice and return response', () => {
            // Arrange
            const mockSocket = { id: mockPlayerId } as Socket;
            const mockRequest: PlayerInventoryChoiceRequestDto = {
                channelId: mockChannelId,
                itemToDiscard: ItemType.Bone,
                position: mockPosition,
                playerId: 'should-be-ignored', // This should be ignored as the gateway uses client.id
            };
            
            const mockResponse = {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                updatedItems: [ItemType.Potion],
                success: true,
            };
            
            jest.spyOn(playerItemPickupService, 'handlePlayerInventoryChoice').mockReturnValue(mockResponse);

            // Act
            const result = gateway.handleInventoryChoiceFromClient(mockSocket, mockRequest);

            // Assert
            expect(playerItemPickupService.handlePlayerInventoryChoice).toHaveBeenCalledWith({
                type: PlayerEventType.InventoryChoice,
                channelId: mockChannelId,
                itemToDiscard: ItemType.Bone,
                position: mockPosition,
                playerId: mockPlayerId, // This should be the socket.id
            });
            expect(result).toBe(mockResponse);
        });
    });

    describe('event handlers', () => {
        it('should handle ItemPickup events and emit to channel', () => {
            // Arrange
            const mockEvent: PlayerItemPickupEvent = {
                type: PlayerEventType.ItemPickup,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemType: mockItemType,
                position: mockPosition,
            };

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const itemPickupHandler = onSpy.mock.calls[0][1]; // First call is for ItemPickup

            // Act
            itemPickupHandler(mockEvent);

            // Assert
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(PlayerSocketEvent.ItemPickup, {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemType: mockItemType,
                position: mockPosition,
            });
        });

        it('should handle InventoryFull events and emit to player', () => {
            // Arrange
            const currentItems = [ItemType.Potion, ItemType.Bone];
            const mockEvent: PlayerInventoryFullEvent = {
                type: PlayerEventType.InventoryFull,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                currentItems,
                newItemType: mockItemType,
                position: mockPosition,
            };

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const inventoryFullHandler = onSpy.mock.calls[1][1]; // Second call is for InventoryFull

            // Act
            inventoryFullHandler(mockEvent);

            // Assert
            expect(server.to).toHaveBeenCalledWith(mockPlayerId);
            expect(server.to(mockPlayerId).emit).toHaveBeenCalledWith(PlayerSocketEvent.InventoryFull, {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                currentItems,
                newItemType: mockItemType,
                position: mockPosition,
            });
        });
    });

    describe('cleanupEventListeners', () => {
        it('should unsubscribe all event subscriptions and clear the set', () => {
            // Arrange
            const mockEventSub1 = { unsubscribe: jest.fn() };
            const mockEventSub2 = { unsubscribe: jest.fn() };
            const eventSubscriptions = new Set([mockEventSub1, mockEventSub2]);
            
            Object.defineProperty(gateway, 'eventSubscriptions', { value: eventSubscriptions });

            // Act
            (gateway as any).cleanupEventListeners();

            // Assert
            expect(mockEventSub1.unsubscribe).toHaveBeenCalled();
            expect(mockEventSub2.unsubscribe).toHaveBeenCalled();
            expect(eventSubscriptions.size).toBe(0);
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-item-pickup-gateway');
        });
    });
}); 