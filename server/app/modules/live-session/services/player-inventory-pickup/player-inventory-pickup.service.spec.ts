/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';

import { MAX_INVENTORY_SIZE, NON_PICKABLE_ITEM_TYPES } from '@app/modules/live-session/constants/item-pickup.constants';
import { PlayerInventoryChoiceEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, WorldGridEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/events.interfaces';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { WorldObject } from '@app/modules/live-session/models/world-map.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { BoardChangeOperation } from '@common/dtos/board-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { PlayerItemPickupService } from './player-inventory-pickup.service';

describe('PlayerItemPickupService', () => {
    let service: PlayerItemPickupService;
    let eventBus: EventBusService;
    let sessionOrchestrator: LiveSessionOrchestrator;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockPosition = { row: 5, col: 5 };
    const mockItemType = ItemType.Potion;
    const mockSubscription: EventSubscription = { unsubscribe: jest.fn() };

    // Mock session and player
    const mockPlayer: Partial<SessionParticipant> = {
        id: mockPlayerId,
        inventory: [ItemType.Random],
        name: 'TestPlayer',
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 5,
            [Attribute.Attack]: 3,
            [Attribute.Defense]: 2,
        },
        maxAttributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 5,
            [Attribute.Attack]: 3,
            [Attribute.Defense]: 2,
        },
        avatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Health,
        position: { row: 5, col: 5 },
        spawnPoint: { row: 5, col: 5 },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 3,
    };

    const mockWorldObject: WorldObject = {
        type: mockItemType,
        position: { ...mockPosition },
    };

    const mockSession = {
        participants: [mockPlayer],
        worldMap: {
            objects: [mockWorldObject],
        },
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerItemPickupService,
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

        service = module.get<PlayerItemPickupService>(PlayerItemPickupService);
        eventBus = module.get<EventBusService>(EventBusService);
        sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
    });

    describe('lifecycle methods', () => {
        it('should call setupEventListeners when onModuleInit is called', () => {
            // Arrange
            const setupEventListenersSpy = jest.spyOn(service as any, 'setupEventListeners').mockImplementation(() => {});

            // Act
            service.onModuleInit();

            // Assert
            expect(setupEventListenersSpy).toHaveBeenCalled();
        });

        it('should call cleanupEventListeners when onModuleDestroy is called', () => {
            // Arrange
            const cleanupEventListenersSpy = jest.spyOn(service as any, 'cleanupEventListeners').mockImplementation(() => {});

            // Act
            service.onModuleDestroy();

            // Assert
            expect(cleanupEventListenersSpy).toHaveBeenCalled();
        });
    });

    describe('initialization', () => {
        it('should set up event listeners and store subscriptions', () => {
            // Arrange
            jest.clearAllMocks();
            const eventSubscriptions = new Set<EventSubscription>();
            (service as any).eventSubscriptions = eventSubscriptions;
            const addSpy = jest.spyOn(eventSubscriptions, 'add');

            // Act
            (service as any).setupEventListeners();

            // Assert
            expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Function), 'player-item-pickup-service');
            expect(addSpy).toHaveBeenCalledWith(mockSubscription);
        });

        it('should properly clean up event listeners', () => {
            // Arrange
            const unsubscribeSpy = jest.fn();
            const mockSub1: EventSubscription = { unsubscribe: unsubscribeSpy };
            const mockSub2: EventSubscription = { unsubscribe: unsubscribeSpy };
            const eventSubscriptions = new Set<EventSubscription>([mockSub1, mockSub2]);
            (service as any).eventSubscriptions = eventSubscriptions;
            const clearSpy = jest.spyOn(eventSubscriptions, 'clear');

            // Act
            (service as any).cleanupEventListeners();

            // Assert
            expect(unsubscribeSpy).toHaveBeenCalledTimes(2);
            expect(clearSpy).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-item-pickup-service');
        });

        it('should handle position update events', () => {
            // Arrange
            const checkForItemPickupSpy = jest.spyOn(service as any, 'checkForItemPickup').mockReturnValue(true);
            const mockPositionEvent: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                positionUpdate: mockPosition,
                updateType: 'MOVEMENT' as any,
            };

            // Act
            (service as any).handlePositionUpdate(mockPositionEvent);

            // Assert
            expect(checkForItemPickupSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPosition);
        });
    });

    describe('handlePlayerInventoryChoice', () => {
        it('should return unsuccessful response when session data is not found', () => {
            // Arrange
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);

            const choiceEvent: PlayerInventoryChoiceEvent = {
                type: PlayerEventType.InventoryChoice,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemToDiscard: ItemType.Random,
                position: mockPosition,
            };

            // Act
            const result = service.handlePlayerInventoryChoice(choiceEvent);

            // Assert
            expect(result).toEqual({
                channelId: mockChannelId,
                playerId: mockPlayerId,
                updatedItems: [],
                success: false,
            });
        });

        it('should return unsuccessful response when player is not found', () => {
            // Arrange
            const sessionWithoutPlayer = {
                participants: [],
                worldMap: { objects: [] },
            };
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithoutPlayer as any);

            const choiceEvent: PlayerInventoryChoiceEvent = {
                type: PlayerEventType.InventoryChoice,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemToDiscard: ItemType.Random,
                position: mockPosition,
            };

            // Act
            const result = service.handlePlayerInventoryChoice(choiceEvent);

            // Assert
            expect(result).toEqual({
                channelId: mockChannelId,
                playerId: mockPlayerId,
                updatedItems: [],
                success: false,
            });
        });

        it('should return unsuccessful response when no items at position', () => {
            // Arrange
            const sessionWithNoItems = {
                participants: [mockPlayer],
                worldMap: { objects: [] },
            };
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithNoItems as any);

            const choiceEvent: PlayerInventoryChoiceEvent = {
                type: PlayerEventType.InventoryChoice,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemToDiscard: ItemType.Random,
                position: mockPosition,
            };

            // Act
            const result = service.handlePlayerInventoryChoice(choiceEvent);

            // Assert
            expect(result).toEqual({
                channelId: mockChannelId,
                playerId: mockPlayerId,
                updatedItems: [ItemType.Random],
                success: false,
            });
        });

        it('should return successful response when item to discard matches item on tile', () => {
            // Arrange
            const itemToDiscard = mockItemType;
            const sessionWithMatchingItems = {
                participants: [mockPlayer],
                worldMap: { objects: [mockWorldObject] },
            };
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithMatchingItems as any);

            const choiceEvent: PlayerInventoryChoiceEvent = {
                type: PlayerEventType.InventoryChoice,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemToDiscard,
                position: mockPosition,
            };

            // Act
            const result = service.handlePlayerInventoryChoice(choiceEvent);

            // Assert
            expect(result).toEqual({
                channelId: mockChannelId,
                playerId: mockPlayerId,
                updatedItems: [ItemType.Random],
                success: true,
            });
        });

        it('should handle swapping inventory items successfully', () => {
            // Arrange
            const itemToDiscard = ItemType.Random;
            const playerWithItem = { ...mockPlayer, inventory: [itemToDiscard] };
            const sessionWithItems = {
                participants: [playerWithItem],
                worldMap: { objects: [mockWorldObject] },
            };
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithItems as any);
            jest.spyOn(eventBus, 'emit').mockImplementation(() => {});

            const choiceEvent: PlayerInventoryChoiceEvent = {
                type: PlayerEventType.InventoryChoice,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemToDiscard,
                position: mockPosition,
            };

            // Act
            const result = service.handlePlayerInventoryChoice(choiceEvent);

            // Assert
            expect(result.success).toBe(true);
            expect(result.updatedItems).toContain(mockItemType);
            expect(result.updatedItems).not.toContain(itemToDiscard);
        });

        it('should handle unsuccessful swap when item not in inventory', () => {
            // Arrange
            const itemToDiscard = ItemType.FlyingBoots; // Not in inventory
            const playerWithoutItem = { ...mockPlayer, inventory: [ItemType.Random] };
            const sessionWithItems = {
                participants: [playerWithoutItem],
                worldMap: { objects: [mockWorldObject] },
            };
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithItems as any);

            const choiceEvent: PlayerInventoryChoiceEvent = {
                type: PlayerEventType.InventoryChoice,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemToDiscard,
                position: mockPosition,
            };

            // Act
            const result = service.handlePlayerInventoryChoice(choiceEvent);

            // Assert
            expect(result.success).toBe(false);
            expect(result.updatedItems).toEqual([ItemType.Random]);
        });
    });

    describe('private methods', () => {
        describe('checkForItemPickup', () => {
            it('should return false when session not found', () => {
                // Arrange
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);

                // Act
                const result = (service as any).checkForItemPickup(mockChannelId, mockPlayerId, mockPosition);

                // Assert
                expect(result).toBe(false);
            });

            it('should return false when player not found', () => {
                // Arrange
                const sessionWithoutPlayer = {
                    participants: [],
                    worldMap: { objects: [] },
                };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithoutPlayer as any);

                // Act
                const result = (service as any).checkForItemPickup(mockChannelId, mockPlayerId, mockPosition);

                // Assert
                expect(result).toBe(false);
            });

            it('should return false when no pickable items at position', () => {
                // Arrange
                const sessionWithNoItems = {
                    participants: [mockPlayer],
                    worldMap: { objects: [] },
                };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithNoItems as any);

                // Act
                const result = (service as any).checkForItemPickup(mockChannelId, mockPlayerId, mockPosition);

                // Assert
                expect(result).toBe(false);
            });

            it('should process pickup and return result when pickable item found at position', () => {
                // Arrange
                const sessionWithItems = {
                    participants: [mockPlayer],
                    worldMap: { objects: [mockWorldObject] },
                };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithItems as any);
                const processItemPickupSpy = jest.spyOn(service as any, 'processItemPickup').mockReturnValue(false);

                // Act
                const result = (service as any).checkForItemPickup(mockChannelId, mockPlayerId, mockPosition);

                // Assert
                expect(result).toBe(false);
                expect(processItemPickupSpy).toHaveBeenCalledWith(mockChannelId, mockPlayer, mockWorldObject);

                // Reset the mock to return true and test again
                processItemPickupSpy.mockReturnValue(true);
                const secondResult = (service as any).checkForItemPickup(mockChannelId, mockPlayerId, mockPosition);
                expect(secondResult).toBe(true);
            });
        });

        describe('handlePositionUpdate', () => {
            it('should call checkForItemPickup with position data', () => {
                // Arrange
                const positionEvent: PlayerPositionUpdatedEvent = {
                    type: PlayerEventType.PositionUpdated,
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    positionUpdate: mockPosition,
                    updateType: 'MOVEMENT' as any,
                };
                const checkForItemPickupSpy = jest.spyOn(service as any, 'checkForItemPickup').mockReturnValue(true);

                // Act
                (service as any).handlePositionUpdate(positionEvent);

                // Assert
                expect(checkForItemPickupSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPosition);
            });
        });

        describe('isObjectAtPosition', () => {
            it('should return true when object is at the position', () => {
                // Arrange
                const position: GridCoordinate = { row: 5, col: 5 };
                const object: WorldObject = { position: { row: 5, col: 5 }, type: ItemType.Potion };

                // Act
                const result = (service as any).isObjectAtPosition(object, position);

                // Assert
                expect(result).toBe(true);
            });

            it('should return false when object is not at the position', () => {
                // Arrange
                const position: GridCoordinate = { row: 5, col: 5 };
                const object: WorldObject = { position: { row: 6, col: 5 }, type: ItemType.Potion };

                // Act
                const result = (service as any).isObjectAtPosition(object, position);

                // Assert
                expect(result).toBe(false);
            });
        });

        describe('isItemPickable', () => {
            it('should return true when item is pickable', () => {
                // Arrange
                const object: WorldObject = { position: mockPosition, type: ItemType.Potion };

                // Act
                const result = (service as any).isItemPickable(object);

                // Assert
                expect(result).toBe(true);
            });

            it('should return false when item is not pickable', () => {
                // Arrange
                const nonPickableItem = NON_PICKABLE_ITEM_TYPES[0];
                const object: WorldObject = { position: mockPosition, type: nonPickableItem };

                // Act
                const result = (service as any).isItemPickable(object);

                // Assert
                expect(result).toBe(false);
            });
        });

        describe('processItemPickup', () => {
            it('should request inventory choice and return false when inventory is full', () => {
                // Arrange
                const fullInventoryPlayer = {
                    ...mockPlayer,
                    inventory: Array(MAX_INVENTORY_SIZE).fill(ItemType.Potion),
                };
                const requestInventoryChoiceSpy = jest.spyOn(service as any, 'requestInventoryChoice').mockImplementation(() => {});

                // Act
                const result = (service as any).processItemPickup(mockChannelId, fullInventoryPlayer, mockWorldObject);

                // Assert
                expect(result).toBe(false);
                expect(requestInventoryChoiceSpy).toHaveBeenCalledWith(mockChannelId, fullInventoryPlayer, mockWorldObject);
            });

            it('should return false when session is not found', () => {
                // Arrange
                const playerWithRoom = { ...mockPlayer, inventory: [] };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);

                // Act
                const result = (service as any).processItemPickup(mockChannelId, playerWithRoom, mockWorldObject);

                // Assert
                expect(result).toBe(false);
                expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
            });

            it('should return false when item is not found in world', () => {
                // Arrange
                const playerWithRoom = { ...mockPlayer, inventory: [] };
                const mockSessionData = {
                    worldMap: {
                        objects: [],
                    },
                };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSessionData as any);
                jest.spyOn(service as any, 'findItemIndex').mockReturnValue(-1);

                // Act
                const result = (service as any).processItemPickup(mockChannelId, playerWithRoom, mockWorldObject);

                // Assert
                expect(result).toBe(false);
            });

            it('should add item to inventory, remove from world, and return true when successful', () => {
                // Arrange
                const playerWithRoom = { ...mockPlayer, inventory: [] };
                const mockSessionData = {
                    worldMap: {
                        objects: [mockWorldObject],
                    },
                };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSessionData as any);
                jest.spyOn(service as any, 'findItemIndex').mockReturnValue(0);
                const removeItemFromWorldSpy = jest.spyOn(service as any, 'removeItemFromWorld').mockImplementation(() => {});
                const emitItemPickupEventSpy = jest.spyOn(service as any, 'emitItemPickupEvent').mockImplementation(() => {});

                // Act
                const result = (service as any).processItemPickup(mockChannelId, playerWithRoom, mockWorldObject);

                // Assert
                expect(result).toBe(true);
                expect(playerWithRoom.inventory).toContain(mockItemType);
                expect(removeItemFromWorldSpy).toHaveBeenCalledWith(mockChannelId, mockWorldObject, mockPlayerId);
                expect(emitItemPickupEventSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockWorldObject);
            });
        });

        describe('getSessionAndPlayerData', () => {
            it('should return null when session not found', () => {
                // Arrange
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);

                // Act
                const result = (service as any).getSessionAndPlayerData(mockChannelId, mockPlayerId);

                // Assert
                expect(result).toBeNull();
            });

            it('should return null when player not found', () => {
                // Arrange
                const sessionWithoutPlayer = {
                    participants: [],
                    worldMap: { objects: [] },
                };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(sessionWithoutPlayer as any);

                // Act
                const result = (service as any).getSessionAndPlayerData(mockChannelId, mockPlayerId);

                // Assert
                expect(result).toBeNull();
            });

            it('should return session and player when both found', () => {
                // Arrange
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession as any);

                // Act
                const result = (service as any).getSessionAndPlayerData(mockChannelId, mockPlayerId);

                // Assert
                expect(result).toEqual({
                    session: mockSession,
                    player: mockPlayer,
                });
            });
        });

        describe('getItemsAtPosition', () => {
            it('should return items at the specified position', () => {
                // Arrange
                const objects = [
                    { position: { row: 5, col: 5 }, type: ItemType.Potion },
                    { position: { row: 6, col: 6 }, type: ItemType.Random },
                ];
                const position = { row: 5, col: 5 };

                // Act
                const result = (service as any).getItemsAtPosition(objects, position);

                // Assert
                expect(result).toHaveLength(1);
                expect(result[0].type).toBe(ItemType.Potion);
            });

            it('should return empty array when no items at position', () => {
                // Arrange
                const objects = [{ position: { row: 6, col: 6 }, type: ItemType.Random }];
                const position = { row: 5, col: 5 };

                // Act
                const result = (service as any).getItemsAtPosition(objects, position);

                // Assert
                expect(result).toHaveLength(0);
            });
        });

        describe('getPickableItemsAtPosition', () => {
            it('should return only pickable items at the position', () => {
                // Arrange
                const nonPickableItem = NON_PICKABLE_ITEM_TYPES[0];
                const objects = [
                    { position: { row: 5, col: 5 }, type: ItemType.Potion },
                    { position: { row: 5, col: 5 }, type: nonPickableItem },
                    { position: { row: 6, col: 6 }, type: ItemType.Random },
                ];
                const position = { row: 5, col: 5 };

                // Act
                const result = (service as any).getPickableItemsAtPosition(objects, position);

                // Assert
                expect(result).toHaveLength(1);
                expect(result[0].type).toBe(ItemType.Potion);
            });

            it('should return empty array when no pickable items at position', () => {
                // Arrange
                const nonPickableItem = NON_PICKABLE_ITEM_TYPES[0];
                const objects = [
                    { position: { row: 5, col: 5 }, type: nonPickableItem },
                    { position: { row: 6, col: 6 }, type: ItemType.Random },
                ];
                const position = { row: 5, col: 5 };

                // Act
                const result = (service as any).getPickableItemsAtPosition(objects, position);

                // Assert
                expect(result).toHaveLength(0);
            });
        });

        describe('swapInventoryItem', () => {
            it('should return false when item to discard is not in inventory', () => {
                // Arrange
                const player = {
                    ...mockPlayer,
                    inventory: [ItemType.Potion],
                };
                const params = {
                    channelId: mockChannelId,
                    player,
                    itemToPickup: mockWorldObject,
                    itemToDiscard: ItemType.Random,
                    position: mockPosition,
                };

                // Act
                const result = (service as any).swapInventoryItem(params);

                // Assert
                expect(result).toBe(false);
                expect(player.inventory).toEqual([ItemType.Potion]);
            });

            it('should swap items and emit events when successful', () => {
                // Arrange
                const player = {
                    ...mockPlayer,
                    inventory: [ItemType.Random],
                };
                const params = {
                    channelId: mockChannelId,
                    player,
                    itemToPickup: mockWorldObject,
                    itemToDiscard: ItemType.Random,
                    position: mockPosition,
                };
                const removeItemFromWorldSpy = jest.spyOn(service as any, 'removeItemFromWorld').mockImplementation(() => {});
                const addDiscardedItemToWorldSpy = jest.spyOn(service as any, 'addDiscardedItemToWorld').mockImplementation(() => {});
                const emitItemPickupEventSpy = jest.spyOn(service as any, 'emitItemPickupEvent').mockImplementation(() => {});

                // Act
                const result = (service as any).swapInventoryItem(params);

                // Assert
                expect(result).toBe(true);
                expect(player.inventory).toEqual([ItemType.Potion]);
                expect(removeItemFromWorldSpy).toHaveBeenCalledWith(mockChannelId, mockWorldObject, mockPlayerId);
                expect(addDiscardedItemToWorldSpy).toHaveBeenCalledWith(mockChannelId, ItemType.Random, mockPosition, mockPlayerId);
                expect(emitItemPickupEventSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockWorldObject);
            });
        });

        describe('enforceInventorySizeLimit', () => {
            it('should trim inventory to max size when over limit', () => {
                // Arrange
                const player = {
                    ...mockPlayer,
                    inventory: Array(MAX_INVENTORY_SIZE + 2).fill(ItemType.Potion),
                };

                // Act
                (service as any).enforceInventorySizeLimit(player);

                // Assert
                expect(player.inventory.length).toBe(MAX_INVENTORY_SIZE);
            });

            it('should not modify inventory when under size limit', () => {
                // Arrange
                const player = {
                    ...mockPlayer,
                    inventory: Array(MAX_INVENTORY_SIZE - 1).fill(ItemType.Potion),
                };
                const originalInventory = [...player.inventory];

                // Act
                (service as any).enforceInventorySizeLimit(player);

                // Assert
                expect(player.inventory).toEqual(originalInventory);
            });
        });

        describe('addDiscardedItemToWorld', () => {
            it('should not modify world when session not found', () => {
                // Arrange
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);
                const emitBoardChangedEventSpy = jest.spyOn(service as any, 'emitBoardChangedEvent');

                // Act
                (service as any).addDiscardedItemToWorld(mockChannelId, ItemType.Random, mockPosition, mockPlayerId);

                // Assert
                expect(emitBoardChangedEventSpy).not.toHaveBeenCalled();
            });

            it('should add item to world and emit event when session exists', () => {
                // Arrange
                const mockSessionData = {
                    participants: [],
                    worldMap: {
                        objects: [],
                    },
                };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSessionData as any);
                const emitBoardChangedEventSpy = jest.spyOn(service as any, 'emitBoardChangedEvent').mockImplementation(() => {});

                // Act
                (service as any).addDiscardedItemToWorld(mockChannelId, ItemType.Random, mockPosition, mockPlayerId);

                // Assert
                expect(mockSessionData.worldMap.objects.length).toBe(1);
                expect(mockSessionData.worldMap.objects[0]).toEqual({
                    type: ItemType.Random,
                    position: mockPosition,
                });
                expect(emitBoardChangedEventSpy).toHaveBeenCalledWith(
                    mockChannelId,
                    {
                        type: ItemType.Random,
                        position: mockPosition,
                    },
                    BoardChangeOperation.Added,
                    mockPlayerId,
                );
            });
        });

        describe('requestInventoryChoice', () => {
            it('should emit inventory full event with correct data', () => {
                // Arrange
                const player = {
                    ...mockPlayer,
                    inventory: [ItemType.Random, ItemType.Potion],
                };
                const newItem = {
                    type: ItemType.Boat,
                    position: mockPosition,
                };
                const emitSpy = jest.spyOn(eventBus, 'emit');

                // Act
                (service as any).requestInventoryChoice(mockChannelId, player, newItem);

                // Assert
                expect(emitSpy).toHaveBeenCalledWith(
                    PlayerEventType.InventoryFull,
                    expect.objectContaining({
                        type: PlayerEventType.InventoryFull,
                        channelId: mockChannelId,
                        playerId: mockPlayerId,
                        currentItems: [ItemType.Random, ItemType.Potion],
                        newItemType: ItemType.Boat,
                        position: mockPosition,
                    }),
                );
            });
        });

        describe('removeItemFromWorld', () => {
            it('should not modify world when session not found', () => {
                // Arrange
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);
                const emitBoardChangedEventSpy = jest.spyOn(service as any, 'emitBoardChangedEvent');

                // Act
                (service as any).removeItemFromWorld(mockChannelId, mockWorldObject, mockPlayerId);

                // Assert
                expect(emitBoardChangedEventSpy).not.toHaveBeenCalled();
            });

            it('should not modify world when item not found', () => {
                // Arrange
                const mockSessionData = {
                    participants: [],
                    worldMap: {
                        objects: [],
                    },
                };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSessionData as any);
                const findItemIndexSpy = jest.spyOn(service as any, 'findItemIndex').mockReturnValue(-1);
                const emitBoardChangedEventSpy = jest.spyOn(service as any, 'emitBoardChangedEvent');

                // Act
                (service as any).removeItemFromWorld(mockChannelId, mockWorldObject, mockPlayerId);

                // Assert
                expect(findItemIndexSpy).toHaveBeenCalled();
                expect(emitBoardChangedEventSpy).not.toHaveBeenCalled();
            });

            it('should remove item from world and emit event when item exists', () => {
                // Arrange
                const mockSessionData = {
                    participants: [],
                    worldMap: {
                        objects: [mockWorldObject],
                    },
                };
                jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSessionData as any);
                jest.spyOn(service as any, 'findItemIndex').mockReturnValue(0);
                const emitBoardChangedEventSpy = jest.spyOn(service as any, 'emitBoardChangedEvent').mockImplementation(() => {});

                // Act
                (service as any).removeItemFromWorld(mockChannelId, mockWorldObject, mockPlayerId);

                // Assert
                expect(mockSessionData.worldMap.objects.length).toBe(0);
                expect(emitBoardChangedEventSpy).toHaveBeenCalledWith(mockChannelId, mockWorldObject, BoardChangeOperation.Removed, mockPlayerId);
            });
        });

        describe('findItemIndex', () => {
            it('should return index of matching item', () => {
                // Arrange
                const objects = [
                    { position: { row: 5, col: 5 }, type: ItemType.Potion },
                    { position: { row: 6, col: 6 }, type: ItemType.Random },
                ];
                const item = { position: { row: 6, col: 6 }, type: ItemType.Random };

                // Act
                const result = (service as any).findItemIndex(objects, item);

                // Assert
                expect(result).toBe(1);
            });

            it('should return -1 when item not found', () => {
                // Arrange
                const objects = [{ position: { row: 5, col: 5 }, type: ItemType.Potion }];
                const item = { position: { row: 6, col: 6 }, type: ItemType.Random };

                // Act
                const result = (service as any).findItemIndex(objects, item);

                // Assert
                expect(result).toBe(-1);
            });

            it('should return -1 when position matches but type does not', () => {
                // Arrange
                const objects = [{ position: { row: 5, col: 5 }, type: ItemType.Potion }];
                const item = { position: { row: 5, col: 5 }, type: ItemType.Random };

                // Act
                const result = (service as any).findItemIndex(objects, item);

                // Assert
                expect(result).toBe(-1);
            });
        });

        describe('emitBoardChangedEvent', () => {
            it('should emit board changed event with correct data', () => {
                // Arrange
                const emitSpy = jest.spyOn(eventBus, 'emit');

                // Act
                (service as any).emitBoardChangedEvent(mockChannelId, mockWorldObject, BoardChangeOperation.Added, mockPlayerId);

                // Assert
                expect(emitSpy).toHaveBeenCalledWith(
                    WorldGridEventType.BoardChanged,
                    expect.objectContaining({
                        type: WorldGridEventType.BoardChanged,
                        channelId: mockChannelId,
                        operationType: BoardChangeOperation.Added,
                        targetElement: {
                            position: mockPosition,
                            itemType: mockItemType,
                        },
                        playerId: mockPlayerId,
                    }),
                );
            });
        });

        describe('emitItemPickupEvent', () => {
            it('should emit item pickup event with correct data', () => {
                // Arrange
                const emitSpy = jest.spyOn(eventBus, 'emit');

                // Act
                (service as any).emitItemPickupEvent(mockChannelId, mockPlayerId, mockWorldObject);

                // Assert
                expect(emitSpy).toHaveBeenCalledWith(
                    PlayerEventType.ItemPickup,
                    expect.objectContaining({
                        type: PlayerEventType.ItemPickup,
                        channelId: mockChannelId,
                        playerId: mockPlayerId,
                        itemType: mockItemType,
                        position: mockPosition,
                    }),
                );
            });
        });

        describe('emitItemRemovedEvent', () => {
            it('should emit item removed event with correct data', () => {
                // Arrange
                const emitSpy = jest.spyOn(eventBus, 'emit');

                // Act
                (service as any).emitItemRemovedEvent(mockChannelId, mockPlayerId, mockItemType);

                // Assert
                expect(emitSpy).toHaveBeenCalledWith(
                    PlayerEventType.ItemDrop,
                    expect.objectContaining({
                        type: PlayerEventType.ItemDrop,
                        channelId: mockChannelId,
                        playerId: mockPlayerId,
                        itemType: mockItemType,
                    }),
                );
            });
        });

        describe('getItemAtPosition', () => {
            it('should return the first item at the specified position', () => {
                // Arrange
                const objects = [
                    { position: { row: 5, col: 5 }, type: ItemType.Potion },
                    { position: { row: 5, col: 5 }, type: ItemType.Random },
                ];
                const position = { row: 5, col: 5 };

                // Act
                const result = (service as any).getItemAtPosition(objects, position);

                // Assert
                expect(result).toEqual(objects[0]);
            });

            it('should return null when no items at the position', () => {
                // Arrange
                const objects = [{ position: { row: 6, col: 6 }, type: ItemType.Random }];
                const position = { row: 5, col: 5 };

                // Act
                const result = (service as any).getItemAtPosition(objects, position);

                // Assert
                expect(result).toBeNull();
            });
        });

        describe('isSameItemType', () => {
            it('should return true when item types are the same', () => {
                // Arrange
                const itemTypeA = ItemType.Potion;
                const itemTypeB = ItemType.Potion;

                // Act
                const result = (service as any).isSameItemType(itemTypeA, itemTypeB);

                // Assert
                expect(result).toBe(true);
            });

            it('should return false when item types are different', () => {
                // Arrange
                const itemTypeA = ItemType.Potion;
                const itemTypeB = ItemType.Random;

                // Act
                const result = (service as any).isSameItemType(itemTypeA, itemTypeB);

                // Assert
                expect(result).toBe(false);
            });
        });

        describe('performInventorySwap', () => {
            it('should call swapInventoryItem with correct parameters', () => {
                // Arrange
                const player = { ...mockPlayer };
                const itemToPickup = { ...mockWorldObject };
                const itemToDiscard = ItemType.Random;
                const position = { ...mockPosition };
                const swapInventoryItemSpy = jest.spyOn(service as any, 'swapInventoryItem').mockReturnValue(true);

                // Act
                const result = (service as any).performInventorySwap(mockChannelId, player, itemToPickup, itemToDiscard, position);

                // Assert
                expect(result).toBe(true);
                expect(swapInventoryItemSpy).toHaveBeenCalledWith({
                    channelId: mockChannelId,
                    player,
                    itemToPickup,
                    itemToDiscard,
                    position,
                });
            });
        });

        describe('createSuccessResponse', () => {
            it('should create a successful response with inventory items', () => {
                // Arrange
                const inventory = [ItemType.Potion, ItemType.Random];

                // Act
                const result = (service as any).createSuccessResponse(mockChannelId, mockPlayerId, inventory);

                // Assert
                expect(result).toEqual({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    updatedItems: [...inventory],
                    success: true,
                });
            });
        });

        describe('createFailureResponse', () => {
            it('should create a failure response with inventory items when provided', () => {
                // Arrange
                const inventory = [ItemType.Potion, ItemType.Random];

                // Act
                const result = (service as any).createFailureResponse(mockChannelId, mockPlayerId, inventory);

                // Assert
                expect(result).toEqual({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    updatedItems: [...inventory],
                    success: false,
                });
            });

            it('should create a failure response with empty inventory when not provided', () => {
                // Act
                const result = (service as any).createFailureResponse(mockChannelId, mockPlayerId);

                // Assert
                expect(result).toEqual({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    updatedItems: [],
                    success: false,
                });
            });
        });
    });
});
