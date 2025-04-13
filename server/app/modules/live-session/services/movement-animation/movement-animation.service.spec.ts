import { MovementCompletedEvent, PlayerAttributesUpdatedEvent, PlayerInventoryFullEvent, PlayerItemPickupEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { MovementAnimationService } from './movement-animation.service';

describe('MovementAnimationService', () => {
    let service: MovementAnimationService;
    let playerManager: jest.Mocked<PlayerManager>;
    let eventBus: jest.Mocked<EventBusService>;

    const mockChannelId = 'test-channel-123';
    const mockPlayerId = 'player-789';
    const mockPosition: GridCoordinate = { row: 5, col: 5 };
    // eslint-disable-next-line no-unused-vars
    const mockNextPosition: GridCoordinate = { row: 5, col: 6 };
    const mockPath: GridCoordinate[] = [
        { row: 5, col: 5 },
        { row: 5, col: 6 },
        { row: 5, col: 7 },
    ];
    const mockStepCosts = [1, 2];
    const mockInitialSpeed = 10;
    const mockTimerKey = `${mockChannelId}-${mockPlayerId}`;

    beforeEach(async () => {
        jest.useFakeTimers();

        // Create mocks
        playerManager = {
            updatePosition: jest.fn(),
            updateMovementPoints: jest.fn(),
            getPlayer: jest.fn(),
        } as unknown as jest.Mocked<PlayerManager>;

        eventBus = {
            emit: jest.fn(),
            on: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MovementAnimationService,
                { provide: PlayerManager, useValue: playerManager },
                { provide: EventBusService, useValue: eventBus },
            ],
        }).compile();

        service = module.get<MovementAnimationService>(MovementAnimationService);
    });

    afterEach(() => {
        jest.clearAllTimers();
        jest.useRealTimers();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('cancelExistingMovement', () => {
        it('should cancel existing movement timer and clear the maps', () => {
            // Arrange
            const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');

            // Simulate existing timer
            const playerMoveTimersSetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerMoveTimers'],
                'set',
            );
            const playerMoveTimersGetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerMoveTimers'],
                'get',
            );
            const playerMoveTimersDeleteSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerMoveTimers'],
                'delete',
            );
            const playerPathCostsMapDeleteSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerPathCostsMap'],
                'delete',
            );

            // eslint-disable-next-line @typescript-eslint/no-magic-numbers, @typescript-eslint/no-empty-function
            const mockTimeout = setTimeout(() => {}, 1000);
            playerMoveTimersSetSpy.mockImplementation(() => new Map());
            playerMoveTimersGetSpy.mockReturnValue(mockTimeout);

            // Set up a timer manually
            // @ts-ignore: Access private property for testing
            service['playerMoveTimers'].set(mockTimerKey, mockTimeout);

            // Act
            service.cancelExistingMovement(mockChannelId, mockPlayerId);

            // Assert
            expect(clearTimeoutSpy).toHaveBeenCalledWith(mockTimeout);
            expect(playerMoveTimersDeleteSpy).toHaveBeenCalledWith(mockTimerKey);
            expect(playerPathCostsMapDeleteSpy).toHaveBeenCalledWith(mockTimerKey);
        });

        it('should do nothing if no existing timer', () => {
            // Arrange
            const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
            const playerMoveTimersGetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerMoveTimers'],
                'get',
            );
            const playerMoveTimersDeleteSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerMoveTimers'],
                'delete',
            );

            playerMoveTimersGetSpy.mockReturnValue(undefined);

            // Act
            service.cancelExistingMovement(mockChannelId, mockPlayerId);

            // Assert
            expect(clearTimeoutSpy).not.toHaveBeenCalled();
            expect(playerMoveTimersDeleteSpy).not.toHaveBeenCalled();
        });
    });

    describe('startMovementAnimation', () => {
        it('should initialize path costs map and start processing movement steps', () => {
            // Arrange
            const playerPathCostsMapSetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerPathCostsMap'],
                'set',
            );

            // We can't directly spy on the private method, so use a spy on event emission instead

            // Act
            service.startMovementAnimation(mockChannelId, mockPlayerId, mockPath, mockStepCosts, mockInitialSpeed);

            // Assert
            expect(playerPathCostsMapSetSpy).toHaveBeenCalledWith(mockTimerKey, {
                path: mockPath,
                stepCosts: mockStepCosts,
                totalCost: 3, // Sum of [1, 2]
            });

            // Verify that the service tried to update position (which happens in processMovementStep)
            expect(playerManager.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPath[1]);
        });

        it('should not start animation if path length < 2', () => {
            // Arrange
            const invalidPath: GridCoordinate[] = [{ row: 5, col: 5 }];
            const playerPathCostsMapSetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerPathCostsMap'],
                'set',
            );

            // Act
            service.startMovementAnimation(mockChannelId, mockPlayerId, invalidPath, mockStepCosts, mockInitialSpeed);

            // Assert
            expect(playerPathCostsMapSetSpy).not.toHaveBeenCalled();
            expect(playerManager.updatePosition).not.toHaveBeenCalled();
        });

        it('should not start animation if stepCosts length does not match path.length - 1', () => {
            // Arrange
            const invalidStepCosts = [1]; // Should be 2 for the path with 3 points
            const playerPathCostsMapSetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerPathCostsMap'],
                'set',
            );

            // Act
            service.startMovementAnimation(mockChannelId, mockPlayerId, mockPath, invalidStepCosts, mockInitialSpeed);

            // Assert
            expect(playerPathCostsMapSetSpy).not.toHaveBeenCalled();
            expect(playerManager.updatePosition).not.toHaveBeenCalled();
        });

        it('should not start animation if path is undefined', () => {
            // Arrange
            const playerPathCostsMapSetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerPathCostsMap'],
                'set',
            );

            // Act
            service.startMovementAnimation(mockChannelId, mockPlayerId, undefined, mockStepCosts, mockInitialSpeed);

            // Assert
            expect(playerPathCostsMapSetSpy).not.toHaveBeenCalled();
            expect(playerManager.updatePosition).not.toHaveBeenCalled();
        });

        it('should not start animation if stepCosts is undefined', () => {
            // Arrange
            const playerPathCostsMapSetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerPathCostsMap'],
                'set',
            );

            // Act
            service.startMovementAnimation(mockChannelId, mockPlayerId, mockPath, undefined, mockInitialSpeed);

            // Assert
            expect(playerPathCostsMapSetSpy).not.toHaveBeenCalled();
            expect(playerManager.updatePosition).not.toHaveBeenCalled();
        });
    });

    describe('emitPositionUpdated', () => {
        it('should emit position updated event', () => {
            // Act
            service.emitPositionUpdated(mockChannelId, mockPlayerId, mockPosition, PositionUpdateType.Movement);

            // Assert
            const expectedEvent: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                positionUpdate: mockPosition,
                updateType: PositionUpdateType.Movement,
            };
            expect(eventBus.emit).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expectedEvent);
        });
    });

    describe('emitMovementCompleted', () => {
        it('should emit movement completed event', () => {
            // Act
            service.emitMovementCompleted(mockChannelId, mockPlayerId, mockPosition);

            // Assert
            const expectedEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: mockPosition,
            };
            expect(eventBus.emit).toHaveBeenCalledWith(PlayerEventType.MovementCompleted, expectedEvent);
        });
    });

    describe('emitSpeedUpdated', () => {
        it('should emit speed updated event and update movement points', () => {
            // Arrange
            const newSpeed = 8;

            // Act
            service.emitSpeedUpdated(mockChannelId, mockPlayerId, newSpeed);

            // Assert
            const expectedEvent: PlayerAttributesUpdatedEvent = {
                type: PlayerEventType.AttributeUpdated,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                attributeType: Attribute.Speed,
                newValue: newSpeed,
            };
            expect(eventBus.emit).toHaveBeenCalledWith(PlayerEventType.AttributeUpdated, expectedEvent);
            expect(playerManager.updateMovementPoints).toHaveBeenCalledWith(mockChannelId, mockPlayerId, newSpeed);
        });
    });

    describe('movement animation execution', () => {
        it('should execute movement steps correctly and schedule next step', () => {
            // Arrange
            playerManager.updatePosition.mockReturnValue(true);

            // We'll test by calling the public method and asserting on its behavior
            // eslint-disable-next-line no-unused-vars
            const playerPathCostsMapSetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerPathCostsMap'],
                'set',
            );
            const playerMoveTimersSetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerMoveTimers'],
                'set',
            );

            // Act - call startMovementAnimation which will trigger processMovementStep
            service.startMovementAnimation(mockChannelId, mockPlayerId, mockPath, mockStepCosts, mockInitialSpeed);

            // Assert
            expect(playerManager.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPath[1]);
            expect(eventBus.emit).toHaveBeenCalledTimes(2); // Position update and speed update
            expect(playerMoveTimersSetSpy).toHaveBeenCalled();

            // Reset mocks to verify next step
            playerManager.updatePosition.mockClear();
            eventBus.emit.mockClear();

            // Advance timer
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.advanceTimersByTime(150);

            // Verify next step was called - should see position update to the last position
            expect(playerManager.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPath[2]);
            expect(eventBus.emit).toHaveBeenCalledWith(PlayerEventType.MovementCompleted, expect.any(Object));
        });

        it('should not continue if position update fails', () => {
            // Arrange
            playerManager.updatePosition.mockReturnValue(false);

            // Act
            service.startMovementAnimation(mockChannelId, mockPlayerId, mockPath, mockStepCosts, mockInitialSpeed);

            // Assert
            expect(playerManager.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPath[1]);
            expect(eventBus.emit).not.toHaveBeenCalled(); // No events should be emitted
        });

        it('should not process steps if path data is not found', () => {
            // This is hard to test directly since processMovementStep is private
            // Instead, we simulate the situation by emptying the path costs map before animation

            // Arrange
            const playerPathCostsMapGetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerPathCostsMap'],
                'get',
            );

            playerPathCostsMapGetSpy.mockReturnValue(undefined);

            // Act - directly manipulate the map and then try to run animation
            // @ts-ignore: Access private property for testing
            service['playerPathCostsMap'].clear();
            service.startMovementAnimation(mockChannelId, mockPlayerId, mockPath, mockStepCosts, mockInitialSpeed);

            // Since we mocked the get to return undefined, no update should happen
            expect(playerManager.updatePosition).not.toHaveBeenCalled();
        });

        it('should not process steps when currentIndex is out of bounds', () => {
            // Arrange
            const playerPathCostsMapGetSpy = jest.spyOn(
                // @ts-ignore: Access private property for testing
                service['playerPathCostsMap'],
                'get',
            );
            
            // Mock a valid path data but we'll call processMovementStep with an out-of-bounds index
            playerPathCostsMapGetSpy.mockReturnValue({
                path: mockPath,
                stepCosts: mockStepCosts,
                totalCost: 3,
            });
            
            // @ts-ignore: Access private method for testing
            const processMovementStepSpy = jest.spyOn(service, 'processMovementStep' as any);
            
            // Act: Call the private method directly with an out-of-bounds index
            // @ts-ignore: Call private method for testing
            service['processMovementStep'](mockChannelId, mockPlayerId, mockPath.length + 1, mockInitialSpeed);
            
            // Assert: The executeMovementStep method should not be called
            expect(processMovementStepSpy).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPath.length + 1, mockInitialSpeed);
            expect(playerManager.updatePosition).not.toHaveBeenCalled();
        });
    });

    describe('isPlayerMoving', () => {
        it('should return true when player has active movement timer and path costs', () => {
            // Arrange
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers, @typescript-eslint/no-empty-function
            const mockTimeout = setTimeout(() => {}, 1000);
            const timerKey = `${mockChannelId}-${mockPlayerId}`;
            
            // @ts-ignore: Access private property for testing
            service['playerMoveTimers'].set(timerKey, mockTimeout);
            // @ts-ignore: Access private property for testing
            service['playerPathCostsMap'].set(timerKey, {
                path: mockPath,
                stepCosts: mockStepCosts,
                totalCost: 3,
            });

            // Act
            const result = service.isPlayerMoving(mockChannelId, mockPlayerId);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when player has no movement timer or path costs', () => {
            // Act
            const result = service.isPlayerMoving(mockChannelId, mockPlayerId);

            // Assert
            expect(result).toBe(false);
        });

        it('should clean up and return false when player has timer but no path costs', () => {
            // Arrange
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers, @typescript-eslint/no-empty-function
            const mockTimeout = setTimeout(() => {}, 1000);
            const timerKey = `${mockChannelId}-${mockPlayerId}`;
            const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
            
            // @ts-ignore: Access private property for testing
            service['playerMoveTimers'].set(timerKey, mockTimeout);

            // Act
            const result = service.isPlayerMoving(mockChannelId, mockPlayerId);

            // Assert
            expect(result).toBe(false);
            expect(clearTimeoutSpy).toHaveBeenCalledWith(mockTimeout);
            // @ts-ignore: Access private property for testing
            expect(service['playerMoveTimers'].has(timerKey)).toBe(false);
        });

        it('should clean up and return false when player has path costs but no timer', () => {
            // Arrange
            const timerKey = `${mockChannelId}-${mockPlayerId}`;
            
            // @ts-ignore: Access private property for testing
            service['playerPathCostsMap'].set(timerKey, {
                path: mockPath,
                stepCosts: mockStepCosts,
                totalCost: 3,
            });

            // Act
            const result = service.isPlayerMoving(mockChannelId, mockPlayerId);

            // Assert
            expect(result).toBe(false);
            // @ts-ignore: Access private property for testing
            expect(service['playerPathCostsMap'].has(timerKey)).toBe(false);
        });
    });

    describe('admin/test', () => {
        it('should perform a smoke test of the service', () => {
            // Arrange
            playerManager.updatePosition.mockReturnValue(true);

            // Act - Test a complete animation flow
            service.startMovementAnimation(mockChannelId, mockPlayerId, mockPath, mockStepCosts, mockInitialSpeed);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            jest.advanceTimersByTime(150); // Advance to the next step
            service.cancelExistingMovement(mockChannelId, mockPlayerId);

            // Act - Test event emission
            service.emitPositionUpdated(mockChannelId, mockPlayerId, mockPosition, PositionUpdateType.Movement);
            service.emitMovementCompleted(mockChannelId, mockPlayerId, mockPosition);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            service.emitSpeedUpdated(mockChannelId, mockPlayerId, 5);

            // Assert
            expect(playerManager.updatePosition).toHaveBeenCalled();
            expect(eventBus.emit).toHaveBeenCalled(); // Just check that emissions happened, not the exact count
            expect(playerManager.updateMovementPoints).toHaveBeenCalled();
        });
    });

    describe('onModuleInit', () => {
        it('should set up event listeners', () => {
            // Act
            service.onModuleInit();
            
            // Assert
            expect(eventBus.on).toHaveBeenCalledTimes(2);
            expect(eventBus.on).toHaveBeenCalledWith(
                PlayerEventType.ItemPickup,
                expect.any(Function),
                'movement-animation-service'
            );
            expect(eventBus.on).toHaveBeenCalledWith(
                PlayerEventType.InventoryFull,
                expect.any(Function),
                'movement-animation-service'
            );
        });
    });

    describe('event handlers', () => {
        beforeEach(() => {
            // Need to capture event handlers for testing
            eventBus.on.mockImplementation((event, handler) => {
                if (event === PlayerEventType.ItemPickup) {
                    // @ts-ignore: Store handler for testing
                    service['itemPickupHandler'] = handler;
                } else if (event === PlayerEventType.InventoryFull) {
                    // @ts-ignore: Store handler for testing
                    service['inventoryFullHandler'] = handler;
                }
                return { unsubscribe: jest.fn() };
            });
            
            // Initialize the service which sets up the event handlers
            service.onModuleInit();
            
            // Set up spies
            jest.spyOn(service, 'isPlayerMoving');
            jest.spyOn(service, 'cancelExistingMovement');
            jest.spyOn(service, 'emitMovementCompleted');
            
            // Mock player manager
            playerManager.getPlayer.mockReturnValue({
                id: mockPlayerId,
                position: mockPosition,
            } as any);
        });
        
        it('should handle item pickup events for moving players', () => {
            // Arrange
            const event: PlayerItemPickupEvent = {
                type: PlayerEventType.ItemPickup,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemType: ItemType.Potion,
                position: mockPosition,
            };
            
            // Mock player is moving
            jest.spyOn(service, 'isPlayerMoving').mockReturnValue(true);
            
            // Act
            // @ts-ignore: Call private event handler directly
            service['itemPickupHandler'](event);
            
            // Assert
            expect(service.isPlayerMoving).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(service.cancelExistingMovement).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(service.emitMovementCompleted).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPosition);
        });
        
        it('should handle inventory full events for moving players', () => {
            // Arrange
            const event: PlayerInventoryFullEvent = {
                type: PlayerEventType.InventoryFull,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                currentItems: [ItemType.Potion],
                newItemType: ItemType.Booster,
                position: mockPosition,
            };
            
            // Mock player is moving
            jest.spyOn(service, 'isPlayerMoving').mockReturnValue(true);
            
            // Act
            // @ts-ignore: Call private event handler directly
            service['inventoryFullHandler'](event);
            
            // Assert
            expect(service.isPlayerMoving).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(service.cancelExistingMovement).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(service.emitMovementCompleted).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockPosition);
        });
        
        it('should not cancel movement if player is not moving', () => {
            // Arrange
            const event: PlayerItemPickupEvent = {
                type: PlayerEventType.ItemPickup,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemType: ItemType.Potion,
                position: mockPosition,
            };
            
            // Mock player is not moving
            jest.spyOn(service, 'isPlayerMoving').mockReturnValue(false);
            
            // Act
            // @ts-ignore: Call private event handler directly
            service['itemPickupHandler'](event);
            
            // Assert
            expect(service.isPlayerMoving).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(service.cancelExistingMovement).not.toHaveBeenCalled();
            expect(service.emitMovementCompleted).not.toHaveBeenCalled();
        });
        
        it('should not emit movement completed if player is null', () => {
            // Arrange
            const event: PlayerItemPickupEvent = {
                type: PlayerEventType.ItemPickup,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                itemType: ItemType.Potion,
                position: mockPosition,
            };
            
            // Mock player is moving but getPlayer returns null
            jest.spyOn(service, 'isPlayerMoving').mockReturnValue(true);
            playerManager.getPlayer.mockReturnValue(null);
            
            // Act
            // @ts-ignore: Call private event handler directly
            service['itemPickupHandler'](event);
            
            // Assert
            expect(service.isPlayerMoving).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(service.cancelExistingMovement).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(service.emitMovementCompleted).not.toHaveBeenCalled();
        });
    });
});
