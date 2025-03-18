/* eslint-disable max-lines */
import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade.service';
import { PlayerMovementRequestDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { PlayerPositionGateway } from './player-position.gateway';

// Define mock types and interfaces for testing
type PlayerPositionUpdatedHandler = (event: PlayerPositionUpdatedEvent) => void;
type MovementCompletedHandler = (event: MovementCompletedEvent) => void;

class MockEventBusService {
    on = jest.fn().mockImplementation(() => ({ unsubscribe: jest.fn() }));
    unsubscribeAll = jest.fn();
}

class MockPlayerMovementFacadeService {
    constructor(private readonly moveResult: boolean = true) {}
    movePlayer = jest.fn().mockImplementation(() => this.moveResult);
}

describe('PlayerPositionGateway', () => {
    let gateway: PlayerPositionGateway;
    let eventBusMock: jest.Mocked<EventBusService>;
    let playerMovementServiceMock: jest.Mocked<PlayerMovementFacadeService>;
    let serverMock: jest.Mocked<Server>;
    let socketMock: jest.Mocked<Socket>;
    let loggerMock: jest.SpyInstance;
    let errorMock: jest.SpyInstance;
    let warnMock: jest.SpyInstance;
    let eventSubscriptionMock: EventSubscription;

    // Mock handlers for event testing
    let positionUpdatedHandler: PlayerPositionUpdatedHandler;
    let movementCompletedHandler: MovementCompletedHandler;

    // Common test variables
    const channelId = 'test-channel';
    const playerId = 'player-1';
    const socketId = 'socket-1';

    // Common test objects
    const validDestination: GridCoordinate = { row: 5, col: 5 };
    const validMovementRequest: PlayerMovementRequestDto = {
        channelId,
        destination: validDestination,
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        // Create mock for EventSubscription
        eventSubscriptionMock = {
            unsubscribe: jest.fn(),
        };

        // Create mock for EventBusService with handler capture
        eventBusMock = {
            on: jest.fn().mockImplementation((eventType, handler) => {
                if (eventType === PlayerEventType.PositionUpdated) {
                    positionUpdatedHandler = handler as PlayerPositionUpdatedHandler;
                } else if (eventType === PlayerEventType.MovementCompleted) {
                    movementCompletedHandler = handler as MovementCompletedHandler;
                }
                return eventSubscriptionMock;
            }),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        // Create mock for PlayerMovementFacadeService
        playerMovementServiceMock = {
            movePlayer: jest.fn().mockReturnValue(true),
        } as unknown as jest.Mocked<PlayerMovementFacadeService>;

        // Create mock for Socket
        socketMock = {
            id: socketId,
        } as unknown as jest.Mocked<Socket>;

        // Create mock for Server
        serverMock = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        // Create mock for Logger
        loggerMock = jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
        warnMock = jest.spyOn(Logger.prototype, 'warn').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(jest.fn());
        errorMock = jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());

        // Configure testing module
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerPositionGateway,
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
                {
                    provide: PlayerMovementFacadeService,
                    useValue: playerMovementServiceMock,
                },
            ],
        }).compile();

        // Get gateway instance and set server property
        gateway = module.get<PlayerPositionGateway>(PlayerPositionGateway);
        (gateway as any).server = serverMock;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('onModuleInit', () => {
        it('should set up event listeners successfully', () => {
            gateway.onModuleInit();

            // Verify event subscriptions are set up
            expect(eventBusMock.on).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Function), 'player-position-gateway');
            expect(eventBusMock.on).toHaveBeenCalledWith(PlayerEventType.MovementCompleted, expect.any(Function), 'player-position-gateway');
            expect(loggerMock).toHaveBeenCalledWith('Player position event listeners set up');
        });

        it('should handle errors during initialization', () => {
            // Force an error during initialization
            eventBusMock.on.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.onModuleInit();

            // Verify error handling
            expect(errorMock).toHaveBeenCalledWith('Failed to initialize player position event listeners: Test error');
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up event listeners', () => {
            // Add subscriptions to the set
            (gateway as any).eventSubscriptions.add(eventSubscriptionMock);

            gateway.onModuleDestroy();

            // Verify subscriptions are cleaned up
            expect(eventSubscriptionMock.unsubscribe).toHaveBeenCalled();
            expect(eventBusMock.unsubscribeAll).toHaveBeenCalledWith('player-position-gateway');
            expect(loggerMock).toHaveBeenCalledWith('Player position gateway cleaned up');
        });

        it('should handle errors during cleanup', () => {
            // Reset mocks
            jest.clearAllMocks();

            // Add a subscription
            (gateway as any).eventSubscriptions.add(eventSubscriptionMock);

            // Force an error during cleanup
            jest.spyOn(gateway as any, 'cleanupEventListeners').mockImplementation(() => {
                throw new Error('Test error');
            });

            gateway.onModuleDestroy();

            // Verify error handling
            expect(errorMock).toHaveBeenCalledWith('Error during player position gateway cleanup: Test error');
        });
    });

    describe('handleMoveToPosition', () => {
        it('should process valid movement request successfully', () => {
            const response = gateway.handleMoveToPosition(socketMock, validMovementRequest);

            // Verify player socket is stored
            expect((gateway as any).playerSockets.get(socketId)).toBe(socketId);

            // Verify movement service is called
            expect(playerMovementServiceMock.movePlayer).toHaveBeenCalledWith(channelId, socketId, validDestination);

            // Verify success response
            expect(response).toEqual({ success: true });
        });

        it('should handle validation failure and return false', () => {
            // Test the catch block scenario directly
            jest.spyOn(gateway as any, 'validateMovementRequest').mockImplementation(() => {
                throw new Error('Validation error');
            });

            const response = gateway.handleMoveToPosition(socketMock, validMovementRequest);

            // Verify error handling
            expect(response).toEqual({ success: false });
            expect(errorMock).toHaveBeenCalledWith('Error processing movement request: Validation error');
        });

        it('should reject request with invalid player ID', () => {
            // Create socket with undefined id
            const invalidSocket = { id: undefined } as unknown as Socket;

            const response = gateway.handleMoveToPosition(invalidSocket, validMovementRequest);

            // Verify rejection
            expect(response).toEqual({ success: false });
            expect(warnMock).toHaveBeenCalledWith('Movement request rejected: No socket ID available');
        });

        it('should reject request with missing channel ID', () => {
            const invalidRequest = { destination: validDestination } as PlayerMovementRequestDto;

            const response = gateway.handleMoveToPosition(socketMock, invalidRequest);

            // Verify rejection
            expect(response).toEqual({ success: false });
            expect(warnMock).toHaveBeenCalledWith('Movement request rejected: Missing channelId');
        });

        it('should reject request with invalid destination', () => {
            // Test cases for invalid destinations
            const testCases = [
                { destination: undefined },
                { destination: { row: 'invalid', col: 5 } },
                { destination: { row: 5, col: 'invalid' } },
                { destination: {} },
            ];

            testCases.forEach((testCase) => {
                const invalidRequest = {
                    channelId,
                    destination: testCase.destination,
                } as unknown as PlayerMovementRequestDto;

                const response = gateway.handleMoveToPosition(socketMock, invalidRequest);

                // Verify rejection
                expect(response).toEqual({ success: false });
                expect(warnMock).toHaveBeenCalledWith('Movement request rejected: Invalid destination coordinates');
            });
        });

        it('should handle movement service failure', () => {
            // Mock movement service to return failure
            playerMovementServiceMock.movePlayer.mockReturnValueOnce(false);

            const response = gateway.handleMoveToPosition(socketMock, validMovementRequest);

            // Verify failure response
            expect(response).toEqual({ success: false });
            expect(warnMock).toHaveBeenCalledWith(expect.stringContaining('Movement failed for player'));
        });

        it('should handle errors during movement processing', () => {
            // Reset mocks first
            jest.clearAllMocks();

            // Mock the error at the top level
            jest.spyOn(gateway as any, 'processMovementRequest').mockImplementation(() => {
                throw new Error('Test error');
            });

            const response = gateway.handleMoveToPosition(socketMock, validMovementRequest);

            // Verify error handling
            expect(response).toEqual({ success: false });
            expect(errorMock).toHaveBeenCalledWith('Error processing movement request: Test error');
        });

        it('should handle processing errors in processMovementRequest', () => {
            // Reset mocks
            jest.clearAllMocks();

            // Mock the executeMovement method to throw an error
            jest.spyOn(gateway as any, 'executeMovement').mockImplementation(() => {
                throw new Error('Movement service error');
            });

            const response = gateway.handleMoveToPosition(socketMock, validMovementRequest);

            // Verify error handling
            expect(response).toEqual({ success: false });
            expect(errorMock).toHaveBeenCalledWith(`Error in player movement service for player ${socketId}: Movement service error`);
        });
    });

    describe('handlePlayerPositionUpdated event', () => {
        it('should broadcast position update to the channel', () => {
            // Initialize gateway to set up event handlers
            gateway.onModuleInit();

            // Create position update event
            const positionUpdate: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId,
                playerId,
                positionUpdate: { row: 3, col: 4 },
                updateType: PositionUpdateType.Movement,
            };

            // Trigger event handler
            positionUpdatedHandler(positionUpdate);

            // Verify broadcast to channel
            expect(serverMock.to).toHaveBeenCalledWith(channelId);
            expect(serverMock.emit).toHaveBeenCalledWith(
                PlayerSocketEvent.PositionUpdated,
                expect.objectContaining({
                    channelId,
                    playerId,
                    positionUpdate: { row: 3, col: 4 },
                    updateType: PositionUpdateType.Movement,
                }),
            );
        });

        it('should handle errors during position update broadcasting', () => {
            // Initialize gateway to set up event handlers
            gateway.onModuleInit();

            // Force error during broadcast
            serverMock.to.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            // Create position update event
            const positionUpdate: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId,
                playerId,
                positionUpdate: { row: 3, col: 4 },
                updateType: PositionUpdateType.Movement,
            };

            // Trigger event handler
            positionUpdatedHandler(positionUpdate);

            // Verify error handling
            expect(errorMock).toHaveBeenCalledWith(`Error handling position update for player ${playerId}: Test error`);
        });
    });

    describe('handleMovementCompleted event', () => {
        it('should notify specific player when socket is found', () => {
            // Initialize gateway to set up event handlers
            gateway.onModuleInit();

            // Store player socket
            (gateway as any).playerSockets.set(playerId, socketId);

            // Create movement completed event
            const completedEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId,
                playerId,
                finalPosition: { row: 3, col: 4 },
                possiblePositions: [
                    { row: 4, col: 4 },
                    { row: 3, col: 5 },
                ],
            };

            // Trigger event handler
            movementCompletedHandler(completedEvent);

            // Verify notification to specific player
            expect(serverMock.to).toHaveBeenCalledWith(socketId);
            expect(serverMock.emit).toHaveBeenCalledWith(
                PlayerSocketEvent.MovementComplete,
                expect.objectContaining({
                    channelId,
                    playerId,
                    finalPosition: { row: 3, col: 4 },
                    possiblePositions: [
                        { row: 4, col: 4 },
                        { row: 3, col: 5 },
                    ],
                }),
            );

            // Verify player socket cleanup
            expect((gateway as any).playerSockets.has(playerId)).toBeFalsy();
        });

        it('should broadcast to channel when player socket is not found', () => {
            // Initialize gateway to set up event handlers
            gateway.onModuleInit();

            // Create movement completed event without storing player socket
            const completedEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId,
                playerId,
                finalPosition: { row: 3, col: 4 },
                possiblePositions: [
                    { row: 4, col: 4 },
                    { row: 3, col: 5 },
                ],
            };

            // Trigger event handler
            movementCompletedHandler(completedEvent);

            // Verify broadcast to channel
            expect(serverMock.to).toHaveBeenCalledWith(channelId);
            expect(serverMock.emit).toHaveBeenCalledWith(
                PlayerSocketEvent.MovementComplete,
                expect.objectContaining({
                    channelId,
                    playerId,
                    finalPosition: { row: 3, col: 4 },
                }),
            );
            expect(warnMock).toHaveBeenCalledWith(`Player socket not found, broadcasting movement completion to channel ${channelId}`);
        });

        it('should handle errors during movement completion notification', () => {
            // Initialize gateway to set up event handlers
            gateway.onModuleInit();

            // Store player socket
            (gateway as any).playerSockets.set(playerId, socketId);

            // Force error during notification
            serverMock.to.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            // Create movement completed event
            const completedEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId,
                playerId,
                finalPosition: { row: 3, col: 4 },
                possiblePositions: [
                    { row: 4, col: 4 },
                    { row: 3, col: 5 },
                ],
            };

            // Trigger event handler
            movementCompletedHandler(completedEvent);

            // Verify error handling
            expect(errorMock).toHaveBeenCalledWith(`Error handling movement completion for player ${playerId}: Test error`);
        });

        it('should clean up player socket mapping', () => {
            // Store player socket
            (gateway as any).playerSockets.set(playerId, socketId);

            // Call the cleanup method directly
            (gateway as any).cleanupPlayerSocket(playerId);

            // Verify socket was removed
            expect((gateway as any).playerSockets.has(playerId)).toBeFalsy();
        });
    });

    describe('error handling', () => {
        it('should handle errors during event listener cleanup', () => {
            // Add subscriptions
            (gateway as any).eventSubscriptions.add(eventSubscriptionMock);

            // Force unsubscribe to throw an error
            const unsubscribeMock = eventSubscriptionMock.unsubscribe as jest.Mock;
            unsubscribeMock.mockImplementation(() => {
                throw new Error('Unsubscribe error');
            });

            // Call cleanup directly
            (gateway as any).cleanupEventListeners();

            // Verify error handling
            expect(errorMock).toHaveBeenCalledWith('Error cleaning up event listeners: Unsubscribe error');
        });

        it('should handle error with stack trace', () => {
            const errorWithStack = new Error('Test stack error');
            errorWithStack.stack = 'Stack trace';

            (gateway as any).handleError('Test message', errorWithStack);

            expect(errorMock).toHaveBeenCalledWith('Test message: Test stack error');
            expect(errorMock).toHaveBeenCalledWith('Stack trace');
        });

        it('should handle error without stack trace', () => {
            const errorWithoutStack = new Error('Test no stack error');
            Object.defineProperty(errorWithoutStack, 'stack', { value: undefined });

            (gateway as any).handleError('Test message', errorWithoutStack);

            expect(errorMock).toHaveBeenCalledWith('Test message: Test no stack error');
            expect(errorMock).toHaveBeenCalledWith('No stack trace available');
        });

        it('should handle non-Error objects', () => {
            (gateway as any).handleError('Test message', 'string error');

            expect(errorMock).toHaveBeenCalledWith('Test message: Unknown error');
            expect(errorMock).toHaveBeenCalledWith('No stack trace available');
        });
    });

    // Test private method behavior through public interfaces
    describe('private method behaviors', () => {
        it('should set up and clean up event subscriptions', () => {
            // Create a fresh gateway instance to avoid cross-contamination
            const mockEventBus = new MockEventBusService();
            const mockMovementService = new MockPlayerMovementFacadeService(true);

            const freshGateway = new PlayerPositionGateway();
            (freshGateway as any).eventBus = mockEventBus;
            (freshGateway as any).playerMovementService = mockMovementService;

            // Add spy to ensure both subscription methods get called
            const positionUpdatedSpy = jest.spyOn(freshGateway as any, 'subscribeToPositionUpdatedEvents');
            const movementCompletedSpy = jest.spyOn(freshGateway as any, 'subscribeToMovementCompletedEvents');

            // Call onModuleInit which sets up both subscriptions
            freshGateway.onModuleInit();

            // Verify both subscription methods were called
            expect(positionUpdatedSpy).toHaveBeenCalledTimes(1);
            expect(movementCompletedSpy).toHaveBeenCalledTimes(1);

            // Verify event bus subscription was called twice
            expect(mockEventBus.on).toHaveBeenCalledTimes(2);

            // Clean up and verify
            freshGateway.onModuleDestroy();
            expect((freshGateway as any).eventSubscriptions.size).toBe(0);
        });
    });

    // Test private method access using type assertion
    describe('private method direct testing', () => {
        it('should validate movement request correctly and create DTOs properly', () => {
            // Valid request
            const validResult = (gateway as any).validateMovementRequest(playerId, validMovementRequest);
            expect(validResult.isValid).toBe(true);

            // Invalid player ID
            const invalidPlayerResult = (gateway as any).validateMovementRequest('', validMovementRequest);
            expect(invalidPlayerResult.isValid).toBe(false);
            expect(invalidPlayerResult.message).toContain('No socket ID available');

            // Invalid channel ID
            const invalidChannelResult = (gateway as any).validateMovementRequest(playerId, { destination: validDestination });
            expect(invalidChannelResult.isValid).toBe(false);
            expect(invalidChannelResult.message).toContain('Missing channelId');

            // Invalid destination
            const invalidDestResult = (gateway as any).validateMovementRequest(playerId, { channelId });
            expect(invalidDestResult.isValid).toBe(false);
            expect(invalidDestResult.message).toContain('Invalid destination coordinates');

            // Create position update DTO
            const posEvent: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId,
                playerId,
                positionUpdate: { row: 3, col: 4 },
                updateType: PositionUpdateType.Movement,
            };
            const posDto = (gateway as any).createPositionUpdateDto(posEvent);
            expect(posDto).toEqual({
                channelId,
                playerId,
                positionUpdate: { row: 3, col: 4 },
                updateType: PositionUpdateType.Movement,
            });

            // Create movement completion DTO
            const moveEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId,
                playerId,
                finalPosition: { row: 3, col: 4 },
                possiblePositions: [
                    { row: 4, col: 4 },
                    { row: 3, col: 5 },
                ],
            };
            const moveDto = (gateway as any).createMovementCompletionDto(moveEvent);
            expect(moveDto).toEqual({
                channelId,
                playerId,
                finalPosition: { row: 3, col: 4 },
                possiblePositions: [
                    { row: 4, col: 4 },
                    { row: 3, col: 5 },
                ],
            });
        });

        it('should log movement rejection message', () => {
            (gateway as any).logMovementRejection('Test rejection reason');
            expect(warnMock).toHaveBeenCalledWith('Movement request rejected: Test rejection reason');
        });

        it('should log movement success message', () => {
            (gateway as any).logMovementSuccess('test-player');
            expect(loggerMock).toHaveBeenCalledWith('Movement request accepted for player test-player');
        });
    });
});
