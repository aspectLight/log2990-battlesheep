/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    PlayerAttributesUpdatedEvent,
    PlayerItemDropEvent,
    PlayerItemPickupEvent,
    PlayerPositionUpdatedEvent,
} from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { ItemEffectService } from './item-effect.service';

// Constants for testing
const CHANNEL_ID = 'test-channel-id';
const PLAYER_ID = 'test-player-id';
const DEFAULT_HEALTH = 100;
const DEFAULT_STAT = 10;
const EFFECT_VALUE = 2;
const EXPECTED_EVENT_SUBSCRIPTIONS = 3;

describe('ItemEffectService', () => {
    let service: ItemEffectService;
    let mockEventBus: any;
    let mockSessionOrchestrator: any;

    // Create mock player for testing
    const mockPlayer = {
        id: PLAYER_ID,
        position: { row: 0, col: 0 } as GridCoordinate,
        attributes: {
            [Attribute.Health]: DEFAULT_HEALTH,
            [Attribute.Attack]: DEFAULT_STAT,
            [Attribute.Defense]: DEFAULT_STAT,
            [Attribute.Speed]: DEFAULT_STAT,
        },
        maxAttributes: {
            [Attribute.Health]: DEFAULT_HEALTH,
            [Attribute.Attack]: DEFAULT_STAT,
            [Attribute.Defense]: DEFAULT_STAT,
            [Attribute.Speed]: DEFAULT_STAT,
        },
        inventory: [],
        terrainEffects: [],
    };

    // Create mock session with terrain
    const mockSession = {
        channelId: CHANNEL_ID,
        worldMap: {
            terrain: [
                [{ type: TileType.Grass }, { type: TileType.Grass }],
                [{ type: TileType.Water }, { type: TileType.Grass }],
                [{ type: TileType.Ice }, { type: TileType.Grass }],
            ],
        },
    };

    // Create mock subscription for event bus
    const mockSubscription = {
        unsubscribe: jest.fn(),
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        // Setup mock dependencies
        mockEventBus = {
            on: jest.fn().mockReturnValue(mockSubscription),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        };

        mockSessionOrchestrator = {
            findSessionAndPlayer: jest.fn().mockReturnValue([mockSession, mockPlayer]),
            getSession: jest.fn().mockReturnValue(mockSession),
            getPlayer: jest.fn().mockReturnValue(mockPlayer),
        };

        // Reset player attributes and inventory before each test
        mockPlayer.attributes = {
            [Attribute.Health]: DEFAULT_HEALTH,
            [Attribute.Attack]: DEFAULT_STAT,
            [Attribute.Defense]: DEFAULT_STAT,
            [Attribute.Speed]: DEFAULT_STAT,
        };

        mockPlayer.maxAttributes = {
            [Attribute.Health]: DEFAULT_HEALTH,
            [Attribute.Attack]: DEFAULT_STAT,
            [Attribute.Defense]: DEFAULT_STAT,
            [Attribute.Speed]: DEFAULT_STAT,
        };

        mockPlayer.inventory = [];
        mockPlayer.position = { row: 0, col: 0 };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ItemEffectService,
                { provide: LiveSessionOrchestrator, useValue: mockSessionOrchestrator },
                { provide: EventBusService, useValue: mockEventBus },
            ],
        }).compile();

        service = module.get<ItemEffectService>(ItemEffectService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('Lifecycle hooks', () => {
        it('should set up event handlers on init', () => {
            // Arrange
            const subscribeToEventsSpy = jest.spyOn<any, any>(service, 'subscribeToEvents');

            // Act
            (service as any).onModuleInit();

            // Assert
            expect(subscribeToEventsSpy).toHaveBeenCalled();
        });

        it('should clean up event listeners when destroyed', () => {
            // Arrange
            (service as any).eventSubscriptions = new Set([mockSubscription]);

            // Act
            (service as any).onModuleDestroy();

            // Assert
            expect(mockSubscription.unsubscribe).toHaveBeenCalled();
            expect(mockEventBus.unsubscribeAll).toHaveBeenCalledWith((service as any).subscriberId);
        });

        it('should subscribe to the correct events', () => {
            // Act
            (service as any).subscribeToEvents();

            // Assert
            expect(mockEventBus.on).toHaveBeenCalledTimes(EXPECTED_EVENT_SUBSCRIPTIONS);
            expect(mockEventBus.on).toHaveBeenCalledWith(PlayerEventType.ItemPickup, expect.any(Function), (service as any).subscriberId);
            expect(mockEventBus.on).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Function), (service as any).subscriberId);
            expect(mockEventBus.on).toHaveBeenCalledWith(PlayerEventType.ItemDrop, expect.any(Function), (service as any).subscriberId);
        });
    });

    describe('handlePositionUpdated', () => {
        it('should update terrain effects when player position is updated', () => {
            // Arrange
            const updateTerrainEffectsSpy = jest.spyOn<any, any>(service, 'updateTerrainEffects');
            const event: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: CHANNEL_ID,
                playerId: PLAYER_ID,
                positionUpdate: { row: 1, col: 0 },
                updateType: PositionUpdateType.Movement,
            };

            // Act
            (service as any).handlePositionUpdated(event);

            // Assert
            expect(mockSessionOrchestrator.findSessionAndPlayer).toHaveBeenCalledWith(CHANNEL_ID, PLAYER_ID);
            expect(updateTerrainEffectsSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer);
        });

        it('should not update terrain effects if player or session is not found', () => {
            // Arrange
            mockSessionOrchestrator.findSessionAndPlayer.mockReturnValueOnce([null, null]);
            const updateTerrainEffectsSpy = jest.spyOn<any, any>(service, 'updateTerrainEffects');
            const event: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: CHANNEL_ID,
                playerId: 'nonExistentPlayer',
                positionUpdate: { row: 1, col: 0 },
                updateType: PositionUpdateType.Movement,
            };

            // Act
            (service as any).handlePositionUpdated(event);

            // Assert
            expect(updateTerrainEffectsSpy).not.toHaveBeenCalled();
        });
    });

    describe('updateTerrainEffects', () => {
        it('should update WaterSword terrain effect if player has one', () => {
            // Arrange
            mockPlayer.inventory = [ItemType.WaterSword];
            const updateTerrainEffectSpy = jest.spyOn<any, any>(service, 'updateTerrainEffect');

            // Act
            (service as any).updateTerrainEffects(CHANNEL_ID, mockPlayer);

            // Assert
            expect(updateTerrainEffectSpy).toHaveBeenCalledTimes(1);
            expect(updateTerrainEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, expect.objectContaining({ itemType: ItemType.WaterSword }));
        });

        it('should update IceShield terrain effect if player has one', () => {
            // Arrange
            mockPlayer.inventory = [ItemType.IceShield];
            const updateTerrainEffectSpy = jest.spyOn<any, any>(service, 'updateTerrainEffect');

            // Act
            (service as any).updateTerrainEffects(CHANNEL_ID, mockPlayer);

            // Assert
            expect(updateTerrainEffectSpy).toHaveBeenCalledTimes(1);
            expect(updateTerrainEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, expect.objectContaining({ itemType: ItemType.IceShield }));
        });

        it('should update both effects if player has both items', () => {
            // Arrange
            mockPlayer.inventory = [ItemType.WaterSword, ItemType.IceShield];
            const updateTerrainEffectSpy = jest.spyOn<any, any>(service, 'updateTerrainEffect');

            // Act
            (service as any).updateTerrainEffects(CHANNEL_ID, mockPlayer);

            // Assert
            expect(updateTerrainEffectSpy).toHaveBeenCalledTimes(2);
        });
    });

    describe('updateTerrainEffect', () => {
        it('should apply terrain effect when player is on matching tile and has no active effect', () => {
            // Arrange
            mockPlayer.position = { row: 1, col: 0 }; // Water tile
            const mockEffect = {
                itemType: ItemType.WaterSword,
                tileType: TileType.Water,
                attribute: Attribute.Attack,
                value: EFFECT_VALUE,
                effectKey: 'water-sword',
                playerEffectSet: new Set(),
            };
            const applyTerrainEffectSpy = jest.spyOn<any, any>(service, 'applyTerrainEffect');

            // Act
            (service as any).updateTerrainEffect(CHANNEL_ID, mockPlayer, mockEffect);

            // Assert
            expect(applyTerrainEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, mockEffect, `${mockPlayer.id}-${mockEffect.effectKey}`);
        });

        it('should remove terrain effect when player is not on matching tile but has active effect', () => {
            // Arrange
            mockPlayer.position = { row: 0, col: 0 }; // Grass tile
            const playerKey = `${mockPlayer.id}-water-sword`;
            const mockEffect = {
                itemType: ItemType.WaterSword,
                tileType: TileType.Water,
                attribute: Attribute.Attack,
                value: EFFECT_VALUE,
                effectKey: 'water-sword',
                playerEffectSet: new Set([playerKey]),
            };
            const removeTerrainEffectSpy = jest.spyOn<any, any>(service, 'removeTerrainEffect');

            // Act
            (service as any).updateTerrainEffect(CHANNEL_ID, mockPlayer, mockEffect);

            // Assert
            expect(removeTerrainEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, mockEffect, playerKey);
        });

        it('should do nothing if player tile is not found', () => {
            // Arrange
            const getPlayerTileSpy = jest.spyOn<any, any>(service, 'getPlayerTile').mockReturnValueOnce(null);
            const mockEffect = {
                itemType: ItemType.WaterSword,
                tileType: TileType.Water,
                attribute: Attribute.Attack,
                value: EFFECT_VALUE,
                effectKey: 'water-sword',
                playerEffectSet: new Set(),
            };
            const applyTerrainEffectSpy = jest.spyOn<any, any>(service, 'applyTerrainEffect');
            const removeTerrainEffectSpy = jest.spyOn<any, any>(service, 'removeTerrainEffect');

            // Act
            (service as any).updateTerrainEffect(CHANNEL_ID, mockPlayer, mockEffect);

            // Assert
            expect(getPlayerTileSpy).toHaveBeenCalled();
            expect(applyTerrainEffectSpy).not.toHaveBeenCalled();
            expect(removeTerrainEffectSpy).not.toHaveBeenCalled();
        });
    });

    describe('applyTerrainEffect', () => {
        it('should save original attributes, update player attribute, and emit event', () => {
            // Arrange
            const playerKey = 'test-player-id-water-sword';
            const mockEffect = {
                itemType: ItemType.WaterSword,
                tileType: TileType.Water,
                attribute: Attribute.Attack,
                value: EFFECT_VALUE,
                effectKey: 'water-sword',
                playerEffectSet: new Set(),
            };
            const saveOriginalAttributesSpy = jest.spyOn<any, any>(service, 'saveOriginalAttributes');
            const updatePlayerAttributeSpy = jest.spyOn<any, any>(service, 'updatePlayerAttribute');
            const emitAttributeUpdatedEventSpy = jest.spyOn<any, any>(service, 'emitAttributeUpdatedEvent');

            // Act
            (service as any).applyTerrainEffect(CHANNEL_ID, mockPlayer, mockEffect, playerKey);

            // Assert
            expect(saveOriginalAttributesSpy).toHaveBeenCalledWith(playerKey, mockPlayer);
            expect(updatePlayerAttributeSpy).toHaveBeenCalledWith(mockPlayer, mockEffect.attribute, mockEffect.value);
            expect(emitAttributeUpdatedEventSpy).toHaveBeenCalled();
            expect(mockEffect.playerEffectSet.has(playerKey)).toBe(true);
        });
    });

    describe('removeTerrainEffect', () => {
        it('should restore original attributes and emit event when removing effect', () => {
            // Arrange
            const playerKey = 'test-player-id-water-sword';
            const originalAttributes = { ...mockPlayer.attributes };
            const mockEffect = {
                itemType: ItemType.WaterSword,
                tileType: TileType.Water,
                attribute: Attribute.Attack,
                value: EFFECT_VALUE,
                effectKey: 'water-sword',
                playerEffectSet: new Set([playerKey]),
            };

            // Apply effect first to set up state
            mockPlayer.attributes[Attribute.Attack] += EFFECT_VALUE;
            mockPlayer.maxAttributes[Attribute.Attack] += EFFECT_VALUE;
            (service as any).originalAttributes.set(playerKey, originalAttributes);

            const emitAttributeUpdatedEventSpy = jest.spyOn<any, any>(service, 'emitAttributeUpdatedEvent');

            // Act
            (service as any).removeTerrainEffect(CHANNEL_ID, mockPlayer, mockEffect, playerKey);

            // Assert
            expect(mockPlayer.attributes[Attribute.Attack]).toBe(originalAttributes[Attribute.Attack]);
            expect(emitAttributeUpdatedEventSpy).toHaveBeenCalled();
            expect(mockEffect.playerEffectSet.has(playerKey)).toBe(false);
            expect((service as any).originalAttributes.has(playerKey)).toBe(false);
        });

        it('should do nothing if original attributes are not found', () => {
            // Arrange
            const playerKey = 'test-player-id-water-sword';
            const mockEffect = {
                itemType: ItemType.WaterSword,
                tileType: TileType.Water,
                attribute: Attribute.Attack,
                value: EFFECT_VALUE,
                effectKey: 'water-sword',
                playerEffectSet: new Set([playerKey]),
            };
            const emitAttributeUpdatedEventSpy = jest.spyOn<any, any>(service, 'emitAttributeUpdatedEvent');

            // Act
            (service as any).removeTerrainEffect(CHANNEL_ID, mockPlayer, mockEffect, playerKey);

            // Assert
            expect(emitAttributeUpdatedEventSpy).not.toHaveBeenCalled();
            expect(mockEffect.playerEffectSet.has(playerKey)).toBe(true);
        });
    });

    describe('getPlayerTile', () => {
        it('should return the tile at player position', () => {
            // Arrange
            mockPlayer.position = { row: 1, col: 0 }; // Water tile

            // Act
            const result = (service as any).getPlayerTile(CHANNEL_ID, mockPlayer);

            // Assert
            expect(result).toEqual({ type: TileType.Water });
        });

        it('should return null if session is not found', () => {
            // Arrange
            mockSessionOrchestrator.getSession.mockReturnValueOnce(null);

            // Act
            const result = (service as any).getPlayerTile(CHANNEL_ID, mockPlayer);

            // Assert
            expect(result).toBeNull();
        });
    });

    describe('handleItemPickup', () => {
        it('should apply item effect when valid item is picked up', () => {
            // Arrange
            const event: PlayerItemPickupEvent = {
                type: PlayerEventType.ItemPickup,
                channelId: CHANNEL_ID,
                playerId: PLAYER_ID,
                itemType: ItemType.Potion,
                position: { row: 0, col: 0 },
            };
            const applyItemEffectSpy = jest.spyOn<any, any>(service, 'applyItemEffect');
            const checkAndApplyTerrainEffectSpy = jest.spyOn<any, any>(service, 'checkAndApplyTerrainEffect');

            // Act
            (service as any).handleItemPickup(event);

            // Assert
            expect(applyItemEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, ItemType.Potion);
            expect(checkAndApplyTerrainEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, ItemType.Potion);
        });

        it('should not apply effects for invalid item types', () => {
            // Arrange
            const event: PlayerItemPickupEvent = {
                type: PlayerEventType.ItemPickup,
                channelId: CHANNEL_ID,
                playerId: PLAYER_ID,
                itemType: ItemType.Boat,
                position: { row: 0, col: 0 },
            };
            const applyItemEffectSpy = jest.spyOn<any, any>(service, 'applyItemEffect');

            // Act
            (service as any).handleItemPickup(event);

            // Assert
            expect(applyItemEffectSpy).not.toHaveBeenCalled();
        });

        it('should not apply effects if player or session is not found', () => {
            // Arrange
            mockSessionOrchestrator.findSessionAndPlayer.mockReturnValueOnce([null, null]);
            const event: PlayerItemPickupEvent = {
                type: PlayerEventType.ItemPickup,
                channelId: CHANNEL_ID,
                playerId: 'nonExistentPlayer',
                itemType: ItemType.Potion,
                position: { row: 0, col: 0 },
            };
            const applyItemEffectSpy = jest.spyOn<any, any>(service, 'applyItemEffect');

            // Act
            (service as any).handleItemPickup(event);

            // Assert
            expect(applyItemEffectSpy).not.toHaveBeenCalled();
        });
    });

    describe('isValidItemType', () => {
        it('should return true for valid item types', () => {
            // Act & Assert
            expect((service as any).isValidItemType(ItemType.Potion)).toBe(true);
            expect((service as any).isValidItemType(ItemType.Booster)).toBe(true);
            expect((service as any).isValidItemType(ItemType.WaterSword)).toBe(true);
            expect((service as any).isValidItemType(ItemType.IceShield)).toBe(true);
        });

        it('should return false for invalid item types', () => {
            // Act & Assert
            expect((service as any).isValidItemType(ItemType.Boat)).toBe(false);
            expect((service as any).isValidItemType(ItemType.Flag)).toBe(false);
        });
    });

    describe('updatePlayerAttribute', () => {
        it('should update player attribute and max attribute', () => {
            // Arrange
            const initialAttack = mockPlayer.attributes[Attribute.Attack];

            // Act
            (service as any).updatePlayerAttribute(mockPlayer, Attribute.Attack, EFFECT_VALUE);

            // Assert
            expect(mockPlayer.attributes[Attribute.Attack]).toBe(initialAttack + EFFECT_VALUE);
            expect(mockPlayer.maxAttributes[Attribute.Attack]).toBe(initialAttack + EFFECT_VALUE);
        });
    });

    describe('emitAttributeUpdatedEvent', () => {
        it('should emit attribute updated event with correct data', () => {
            // Arrange
            const attribute = Attribute.Attack;
            const value = 15;

            // Act
            (service as any).emitAttributeUpdatedEvent(CHANNEL_ID, PLAYER_ID, attribute, value);

            // Assert
            expect(mockEventBus.emit).toHaveBeenCalledWith(
                PlayerEventType.AttributeUpdated,
                expect.objectContaining({
                    type: PlayerEventType.AttributeUpdated,
                    channelId: CHANNEL_ID,
                    playerId: PLAYER_ID,
                    attributeType: attribute,
                    newValue: value,
                } as PlayerAttributesUpdatedEvent),
            );
        });
    });

    describe('saveOriginalAttributes', () => {
        it('should save original attributes if not already saved', () => {
            // Arrange
            const playerKey = 'test-player-id-Potion';
            const originalAttributesSpy = jest.spyOn((service as any).originalAttributes, 'set');

            // Act
            (service as any).saveOriginalAttributes(playerKey, mockPlayer);

            // Assert
            expect(originalAttributesSpy).toHaveBeenCalledWith(playerKey, mockPlayer.attributes);
        });

        it('should not override original attributes if already saved', () => {
            // Arrange
            const playerKey = 'test-player-id-Potion';
            (service as any).originalAttributes.set(playerKey, { ...mockPlayer.attributes });
            const originalAttributesSpy = jest.spyOn((service as any).originalAttributes, 'set');

            // Act
            (service as any).saveOriginalAttributes(playerKey, mockPlayer);

            // Assert
            expect(originalAttributesSpy).not.toHaveBeenCalled();
        });
    });

    describe('checkAndApplyTerrainEffect', () => {
        it('should call updateTerrainEffect for WaterSword item', () => {
            // Arrange
            const updateTerrainEffectSpy = jest.spyOn<any, any>(service, 'updateTerrainEffect');

            // Act
            (service as any).checkAndApplyTerrainEffect(CHANNEL_ID, mockPlayer, ItemType.WaterSword);

            // Assert
            expect(updateTerrainEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, expect.objectContaining({ itemType: ItemType.WaterSword }));
        });

        it('should call updateTerrainEffect for IceShield item', () => {
            // Arrange
            const updateTerrainEffectSpy = jest.spyOn<any, any>(service, 'updateTerrainEffect');

            // Act
            (service as any).checkAndApplyTerrainEffect(CHANNEL_ID, mockPlayer, ItemType.IceShield);

            // Assert
            expect(updateTerrainEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, expect.objectContaining({ itemType: ItemType.IceShield }));
        });

        it('should not call updateTerrainEffect for other item types', () => {
            // Arrange
            const updateTerrainEffectSpy = jest.spyOn<any, any>(service, 'updateTerrainEffect');

            // Act
            (service as any).checkAndApplyTerrainEffect(CHANNEL_ID, mockPlayer, ItemType.Potion);

            // Assert
            expect(updateTerrainEffectSpy).not.toHaveBeenCalled();
        });
    });

    describe('applyItemEffect', () => {
        it('should save original attributes and apply effects to player', () => {
            // Arrange
            const saveOriginalAttributesSpy = jest.spyOn<any, any>(service, 'saveOriginalAttributes');
            const applyEffectsToPlayerSpy = jest.spyOn<any, any>(service, 'applyEffectsToPlayer');
            const mockItemEffects = [{ attribute: Attribute.Defense, value: EFFECT_VALUE }];
            (service as any).itemEffects = { [ItemType.Potion]: mockItemEffects };

            // Act
            (service as any).applyItemEffect(CHANNEL_ID, mockPlayer, ItemType.Potion);

            // Assert
            expect(saveOriginalAttributesSpy).toHaveBeenCalled();
            expect(applyEffectsToPlayerSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, mockItemEffects);
        });

        it('should not apply effects if none are defined for the item type', () => {
            // Arrange
            const applyEffectsToPlayerSpy = jest.spyOn<any, any>(service, 'applyEffectsToPlayer');
            (service as any).itemEffects = { [ItemType.Potion]: [] };

            // Act
            (service as any).applyItemEffect(CHANNEL_ID, mockPlayer, ItemType.Potion);

            // Assert
            expect(applyEffectsToPlayerSpy).not.toHaveBeenCalled();
        });
    });

    describe('applyEffectsToPlayer', () => {
        it('should apply multiple effects and emit events for each', () => {
            // Arrange
            const updatePlayerAttributeSpy = jest.spyOn<any, any>(service, 'updatePlayerAttribute');
            const emitAttributeUpdatedEventSpy = jest.spyOn<any, any>(service, 'emitAttributeUpdatedEvent');
            const effects = [
                { attribute: Attribute.Health, value: EFFECT_VALUE },
                { attribute: Attribute.Attack, value: EFFECT_VALUE },
            ];

            // Act
            (service as any).applyEffectsToPlayer(CHANNEL_ID, mockPlayer, effects);

            // Assert
            expect(updatePlayerAttributeSpy).toHaveBeenCalledTimes(2);
            expect(emitAttributeUpdatedEventSpy).toHaveBeenCalledTimes(2);
        });
    });

    describe('handleItemDrop', () => {
        it('should remove item effect when valid item is dropped', () => {
            // Arrange
            const event: PlayerItemDropEvent = {
                type: PlayerEventType.ItemDrop,
                channelId: CHANNEL_ID,
                playerId: PLAYER_ID,
                itemType: ItemType.Potion,
            };
            const removeItemEffectSpy = jest.spyOn<any, any>(service, 'removeItemEffect');
            const removeTerrainEffectByItemSpy = jest.spyOn<any, any>(service, 'removeTerrainEffectByItem');

            // Act
            (service as any).handleItemDrop(event);

            // Assert
            expect(removeItemEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, ItemType.Potion);
            expect(removeTerrainEffectByItemSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, ItemType.Potion);
        });

        it('should not remove effects for invalid item types', () => {
            // Arrange
            const event: PlayerItemDropEvent = {
                type: PlayerEventType.ItemDrop,
                channelId: CHANNEL_ID,
                playerId: PLAYER_ID,
                itemType: ItemType.Boat,
            };
            const removeItemEffectSpy = jest.spyOn<any, any>(service, 'removeItemEffect');

            // Act
            (service as any).handleItemDrop(event);

            // Assert
            expect(removeItemEffectSpy).not.toHaveBeenCalled();
        });

        it('should not apply effects if player or session is not found', () => {
            // Arrange
            mockSessionOrchestrator.findSessionAndPlayer.mockReturnValueOnce([null, null]);
            const event: PlayerItemDropEvent = {
                type: PlayerEventType.ItemDrop,
                channelId: CHANNEL_ID,
                playerId: 'nonExistentPlayer',
                itemType: ItemType.Potion,
            };
            const removeItemEffectSpy = jest.spyOn<any, any>(service, 'removeItemEffect');

            // Act
            (service as any).handleItemDrop(event);

            // Assert
            expect(removeItemEffectSpy).not.toHaveBeenCalled();
        });
    });

    describe('removeItemEffect', () => {
        it('should restore original attributes and emit events when removing item effects', () => {
            // Arrange
            const itemType = ItemType.Potion;
            const playerKey = `${PLAYER_ID}-${itemType}`;
            const originalAttributes = { ...mockPlayer.attributes };

            // Mock the item effects
            const mockEffects = [
                { attribute: Attribute.Defense, value: 2 },
                { attribute: Attribute.Attack, value: -1 },
            ];
            (service as any).itemEffects = { [itemType]: mockEffects };

            // Apply effect first to set up state
            mockPlayer.attributes[Attribute.Defense] += 2;
            mockPlayer.maxAttributes[Attribute.Defense] += 2;
            mockPlayer.attributes[Attribute.Attack] -= 1;
            mockPlayer.maxAttributes[Attribute.Attack] -= 1;

            (service as any).originalAttributes.set(playerKey, originalAttributes);

            const emitAttributeUpdatedEventSpy = jest.spyOn<any, any>(service, 'emitAttributeUpdatedEvent');

            // Act
            (service as any).removeItemEffect(CHANNEL_ID, mockPlayer, itemType);

            // Assert
            expect(mockPlayer.attributes[Attribute.Defense]).toBe(originalAttributes[Attribute.Defense]);
            expect(mockPlayer.attributes[Attribute.Attack]).toBe(originalAttributes[Attribute.Attack]);
            expect(emitAttributeUpdatedEventSpy).toHaveBeenCalledTimes(2);
            expect((service as any).originalAttributes.has(playerKey)).toBe(false);
        });

        it('should do nothing if original attributes are not found', () => {
            // Arrange
            const itemType = ItemType.Potion;
            const emitAttributeUpdatedEventSpy = jest.spyOn<any, any>(service, 'emitAttributeUpdatedEvent');

            // Act
            (service as any).removeItemEffect(CHANNEL_ID, mockPlayer, itemType);

            // Assert
            expect(emitAttributeUpdatedEventSpy).not.toHaveBeenCalled();
        });

        it('should do nothing if no effects are defined for the item type', () => {
            // Arrange
            const itemType = ItemType.Potion;
            const playerKey = `${PLAYER_ID}-${itemType}`;
            (service as any).originalAttributes.set(playerKey, { ...mockPlayer.attributes });
            (service as any).itemEffects = { [itemType]: [] };

            const emitAttributeUpdatedEventSpy = jest.spyOn<any, any>(service, 'emitAttributeUpdatedEvent');

            // Act
            (service as any).removeItemEffect(CHANNEL_ID, mockPlayer, itemType);

            // Assert
            expect(emitAttributeUpdatedEventSpy).not.toHaveBeenCalled();
        });
    });

    describe('removeTerrainEffectByItem', () => {
        it('should call removeTerrainEffect for WaterSword if player has active effect', () => {
            // Arrange
            const itemType = ItemType.WaterSword;
            const playerKey = `${PLAYER_ID}-water-sword`;

            const mockEffect = {
                itemType: ItemType.WaterSword,
                tileType: TileType.Water,
                attribute: Attribute.Attack,
                value: EFFECT_VALUE,
                effectKey: 'water-sword',
                playerEffectSet: new Set([playerKey]),
            };

            (service as any).terrainEffects = { [ItemType.WaterSword]: mockEffect };

            const removeTerrainEffectSpy = jest.spyOn<any, any>(service, 'removeTerrainEffect');

            // Act
            (service as any).removeTerrainEffectByItem(CHANNEL_ID, mockPlayer, itemType);

            // Assert
            expect(removeTerrainEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, mockEffect, playerKey);
        });

        it('should call removeTerrainEffect for IceShield if player has active effect', () => {
            // Arrange
            const itemType = ItemType.IceShield;
            const playerKey = `${PLAYER_ID}-ice-shield`;

            const mockEffect = {
                itemType: ItemType.IceShield,
                tileType: TileType.Ice,
                attribute: Attribute.Defense,
                value: EFFECT_VALUE,
                effectKey: 'ice-shield',
                playerEffectSet: new Set([playerKey]),
            };

            (service as any).terrainEffects = { [ItemType.IceShield]: mockEffect };

            const removeTerrainEffectSpy = jest.spyOn<any, any>(service, 'removeTerrainEffect');

            // Act
            (service as any).removeTerrainEffectByItem(CHANNEL_ID, mockPlayer, itemType);

            // Assert
            expect(removeTerrainEffectSpy).toHaveBeenCalledWith(CHANNEL_ID, mockPlayer, mockEffect, playerKey);
        });

        it('should not call removeTerrainEffect if player has no active effect', () => {
            // Arrange
            const itemType = ItemType.WaterSword;

            const mockEffect = {
                itemType: ItemType.WaterSword,
                tileType: TileType.Water,
                attribute: Attribute.Attack,
                value: EFFECT_VALUE,
                effectKey: 'water-sword',
                playerEffectSet: new Set(),
            };

            (service as any).terrainEffects = { [ItemType.WaterSword]: mockEffect };

            const removeTerrainEffectSpy = jest.spyOn<any, any>(service, 'removeTerrainEffect');

            // Act
            (service as any).removeTerrainEffectByItem(CHANNEL_ID, mockPlayer, itemType);

            // Assert
            expect(removeTerrainEffectSpy).not.toHaveBeenCalled();
        });

        it('should not call removeTerrainEffect for non-terrain effect items', () => {
            // Arrange
            const itemType = ItemType.Potion;
            const removeTerrainEffectSpy = jest.spyOn<any, any>(service, 'removeTerrainEffect');

            // Act
            (service as any).removeTerrainEffectByItem(CHANNEL_ID, mockPlayer, itemType);

            // Assert
            expect(removeTerrainEffectSpy).not.toHaveBeenCalled();
        });
    });
});
