import { MovementCompletedEvent, PlayerAttributesUpdatedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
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
        } as unknown as jest.Mocked<PlayerManager>;

        eventBus = {
            emit: jest.fn(),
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
});
