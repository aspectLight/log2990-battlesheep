import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager.service';
import { Test, TestingModule } from '@nestjs/testing';
import { MovementAnimationService } from './movement-animation.service';

// Define mock interfaces for cleaner test typing
interface MockPlayerManager {
    updatePosition: jest.Mock;
    getPlayer: jest.Mock;
}

interface MockEventBus {
    emit: jest.Mock;
}

// Define a mock player that matches what's needed in the service
interface MockPlayer {
    id: string;
    name: string;
    position: GridCoordinate;
}

describe('MovementAnimationService', () => {
    let service: MovementAnimationService;
    let playerManagerMock: MockPlayerManager;
    let eventBusMock: MockEventBus;
    const TIMER_VALUE = 150; // Match the service's movement delay

    beforeEach(async () => {
        // Create mock implementations with jest.fn() methods
        playerManagerMock = {
            updatePosition: jest.fn().mockReturnValue(true),
            getPlayer: jest.fn(),
        };

        eventBusMock = {
            emit: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MovementAnimationService,
                {
                    provide: PlayerManager,
                    useValue: playerManagerMock,
                },
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
            ],
        }).compile();

        service = module.get<MovementAnimationService>(MovementAnimationService);

        // Mock timers for testing timeouts
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.clearAllMocks();
        jest.useRealTimers();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('startMovementAnimation', () => {
        it('should properly animate player movement along a path', () => {
            // Arrange
            const playerId = 'test-player';
            const roomId = 'test-room';
            const positions: GridCoordinate[] = [
                { row: 0, col: 0 },
                { row: 1, col: 1 },
                { row: 2, col: 2 },
            ];
            const mockPlayer: MockPlayer = {
                id: playerId,
                name: 'Test Player',
                position: { row: 0, col: 0 },
            };

            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);

            // Act
            service.startMovementAnimation(roomId, playerId, positions, () => []);

            // Fast-forward time to trigger the first update
            jest.advanceTimersByTime(TIMER_VALUE);

            // Assert first position update
            expect(playerManagerMock.updatePosition).toHaveBeenCalledWith(roomId, playerId, positions[1]);
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                PlayerEventType.PositionUpdated,
                expect.objectContaining({
                    channelId: roomId,
                    playerId,
                    positionUpdate: positions[1],
                }),
            );

            // Fast-forward time to trigger the second update
            jest.advanceTimersByTime(TIMER_VALUE);

            // Assert second position update
            expect(playerManagerMock.updatePosition).toHaveBeenCalledWith(roomId, playerId, positions[2]);
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                PlayerEventType.PositionUpdated,
                expect.objectContaining({
                    channelId: roomId,
                    playerId,
                    positionUpdate: positions[2],
                }),
            );

            // Fast-forward time one more time to trigger the completion event
            jest.advanceTimersByTime(TIMER_VALUE);

            // Assert movement completed event
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                PlayerEventType.MovementCompleted,
                expect.objectContaining({
                    channelId: roomId,
                    playerId,
                    finalPosition: positions[2],
                }),
            );
        });

        it('should handle player update failures gracefully', () => {
            // Arrange
            const playerId = 'test-player';
            const roomId = 'test-room';
            const positions: GridCoordinate[] = [
                { row: 0, col: 0 },
                { row: 1, col: 1 },
            ];

            // Configure updatePosition to return false indicating failure
            playerManagerMock.updatePosition.mockReturnValue(false);

            // Act
            service.startMovementAnimation(roomId, playerId, positions, () => []);

            // Fast-forward time
            jest.advanceTimersByTime(TIMER_VALUE);

            // Reset mocks to verify no further events are emitted
            playerManagerMock.updatePosition.mockClear();
            eventBusMock.emit.mockClear();

            // Fast-forward more time
            jest.advanceTimersByTime(TIMER_VALUE);

            // Assert - no additional updates should happen after a failure
            expect(playerManagerMock.updatePosition).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });
    });

    describe('cancelExistingMovement', () => {
        it('should prevent further animations after cancellation', () => {
            // Arrange
            const playerId = 'test-player';
            const roomId = 'test-room';
            const positions: GridCoordinate[] = [
                { row: 0, col: 0 },
                { row: 1, col: 1 },
                { row: 2, col: 2 },
            ];
            const mockPlayer: MockPlayer = {
                id: playerId,
                name: 'Test Player',
                position: { row: 0, col: 0 },
            };

            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);

            // Start an animation
            service.startMovementAnimation(roomId, playerId, positions, () => []);

            // Reset mocks to clearly see what happens after cancellation
            playerManagerMock.updatePosition.mockClear();
            eventBusMock.emit.mockClear();

            // Act - cancel the movement
            service.cancelExistingMovement(roomId, playerId);

            // Fast-forward time
            jest.advanceTimersByTime(TIMER_VALUE * 3);

            // Assert - no updates should happen after cancellation
            expect(playerManagerMock.updatePosition).not.toHaveBeenCalled();
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });
    });
});
