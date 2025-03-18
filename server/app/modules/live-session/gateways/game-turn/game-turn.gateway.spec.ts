/* eslint-disable max-lines */
import { CurrentPlayerChangedEvent, NextPlayerChangedEvent } from '@app/modules/live-session/events/event-payloads';
import { GameTurnEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade.service';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { GameSocketEvent } from '@common/dtos/game-event.dto';
import { PlayerAttributeUpdatedEventDto } from '@common/dtos/player-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { GameTurnGateway } from './game-turn.gateway';

// Mock interfaces for testing
interface MockSubscription {
    unsubscribe: jest.Mock;
}

// Event handler types
type CurrentPlayerChangedHandlerType = (event: CurrentPlayerChangedEvent) => void;
type NextPlayerChangedHandlerType = (event: NextPlayerChangedEvent) => void;

// Define the extended TurnTransitionResult to match the service's return type
interface ExtendedTurnTransitionResult {
    readonly success: boolean;
    readonly possibleMoves: GridCoordinateDto[];
    readonly attributeUpdates: PlayerAttributeUpdatedEventDto[];
}

describe('GameTurnGateway', () => {
    let gateway: GameTurnGateway;
    let eventBus: jest.Mocked<EventBusService>;
    let playerMovementService: jest.Mocked<PlayerMovementFacadeService>;
    let server: jest.Mocked<Server>;
    let mockLogger: jest.Mocked<Logger>;

    // Mock event subscriptions
    const mockSubscription: MockSubscription = { unsubscribe: jest.fn() };

    // Store event handlers for testing
    let currentPlayerChangedHandler: CurrentPlayerChangedHandlerType;
    let nextPlayerChangedHandler: NextPlayerChangedHandlerType;

    // Test data
    const channelId = 'test-channel';
    const playerId = 'test-player';
    const mockPossibleMoves: GridCoordinateDto[] = [
        { row: 1, col: 1 },
        { row: 1, col: 2 },
    ];
    const mockAttributeUpdates: PlayerAttributeUpdatedEventDto[] = [];

    beforeEach(async () => {
        jest.clearAllMocks();

        // Create mocks for dependencies
        eventBus = {
            on: jest.fn().mockReturnValue(mockSubscription),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        // Setup mock event handlers
        eventBus.on.mockImplementation((eventType, handler) => {
            if (eventType === GameTurnEventType.CurrentPlayerChanged) {
                currentPlayerChangedHandler = handler as CurrentPlayerChangedHandlerType;
            } else if (eventType === GameTurnEventType.NextPlayerChanged) {
                nextPlayerChangedHandler = handler as NextPlayerChangedHandlerType;
            }
            return mockSubscription;
        });

        playerMovementService = {
            handlePlayerTurnTransition: jest.fn(),
        } as unknown as jest.Mocked<PlayerMovementFacadeService>;

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        mockLogger = {
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
        } as unknown as jest.Mocked<Logger>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameTurnGateway,
                { provide: EventBusService, useValue: eventBus },
                { provide: PlayerMovementFacadeService, useValue: playerMovementService },
            ],
        }).compile();

        gateway = module.get<GameTurnGateway>(GameTurnGateway);

        // Set server property manually as it's usually set by WebSocketGateway decorator
        (gateway as any).server = server;

        // Replace logger with our mock
        (gateway as any).logger = mockLogger;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('Lifecycle methods', () => {
        describe('onModuleInit', () => {
            it('should set up event listeners successfully', () => {
                gateway.onModuleInit();

                expect(eventBus.on).toHaveBeenCalledWith(GameTurnEventType.CurrentPlayerChanged, expect.any(Function), 'game-turn-gateway');
                expect(eventBus.on).toHaveBeenCalledWith(GameTurnEventType.NextPlayerChanged, expect.any(Function), 'game-turn-gateway');
                expect(mockLogger.log).toHaveBeenCalledWith('Game turn event listeners set up successfully');
            });

            it('should handle errors during initialization', () => {
                // Force an error during initialization
                eventBus.on.mockImplementationOnce(() => {
                    throw new Error('Test error');
                });

                gateway.onModuleInit();

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Failed to initialize game turn event listeners'));
            });
        });

        describe('onModuleDestroy', () => {
            it('should clean up event listeners', () => {
                // Add subscriptions first
                (gateway as any).eventSubscriptions.add(mockSubscription);

                gateway.onModuleDestroy();

                // Verify cleanup
                expect(mockSubscription.unsubscribe).toHaveBeenCalled();
                expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('game-turn-gateway');
                expect(mockLogger.log).toHaveBeenCalledWith('Game turn gateway cleaned up successfully');
            });

            it('should handle errors during cleanup', () => {
                // Force an error during cleanup
                mockSubscription.unsubscribe.mockImplementationOnce(() => {
                    throw new Error('Test error');
                });

                // Add subscription to be cleaned up
                (gateway as any).eventSubscriptions.add(mockSubscription);

                gateway.onModuleDestroy();

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error cleaning up event listeners'));
            });

            it('should handle errors from any source during destroy', () => {
                // Mock the cleanupEventListeners method to simulate successful cleanup
                jest.spyOn(gateway as any, 'cleanupEventListeners').mockImplementation(() => {
                    // This runs successfully
                });

                // But then cause an error after cleanup is done
                mockLogger.log.mockImplementationOnce(() => {
                    throw new Error('Test error');
                });

                // Call method
                gateway.onModuleDestroy();

                // Verify that handleError is called with the correct message for gateway cleanup
                expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error during game turn gateway cleanup'));
            });
        });

        describe('afterInit', () => {
            it('should log initialization', () => {
                gateway.afterInit();
                expect(mockLogger.log).toHaveBeenCalledWith('Game Turn Gateway initialized');
            });
        });
    });

    describe('Event handling', () => {
        beforeEach(() => {
            // Initialize to set up handlers
            gateway.onModuleInit();
        });

        describe('handleCurrentPlayerChangedEvent', () => {
            it('should handle current player changed event successfully', () => {
                // Setup spy on private method
                jest.spyOn(gateway as any, 'emitCurrentPlayerChanged');

                const event: CurrentPlayerChangedEvent = {
                    channelId,
                    playerId,
                    type: GameTurnEventType.CurrentPlayerChanged,
                };

                // Call handler directly
                currentPlayerChangedHandler(event);

                // Verify handling
                expect(mockLogger.log).toHaveBeenCalledWith(`Received current player change event for channel: ${channelId}, player: ${playerId}`);
                expect((gateway as any).emitCurrentPlayerChanged).toHaveBeenCalledWith({
                    channelId,
                    playerId,
                });
            });

            it('should handle errors during current player event processing', () => {
                // Setup spy to throw error
                jest.spyOn(gateway as any, 'emitCurrentPlayerChanged').mockImplementation(() => {
                    throw new Error('Test error');
                });

                const event: CurrentPlayerChangedEvent = {
                    channelId,
                    playerId,
                    type: GameTurnEventType.CurrentPlayerChanged,
                };

                // Call handler directly
                currentPlayerChangedHandler(event);

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error handling current player changed event for channel ${channelId}`),
                );
            });
        });

        describe('handleNextPlayerChangedEvent', () => {
            it('should handle next player changed event successfully', () => {
                // Setup spy on private method
                jest.spyOn(gateway as any, 'emitNextPlayerChanged');

                const event: NextPlayerChangedEvent = {
                    channelId,
                    playerId,
                    type: GameTurnEventType.NextPlayerChanged,
                };

                // Call handler directly
                nextPlayerChangedHandler(event);

                // Verify handling
                expect(mockLogger.log).toHaveBeenCalledWith(`Received next player change event for channel: ${channelId}, player: ${playerId}`);
                expect((gateway as any).emitNextPlayerChanged).toHaveBeenCalledWith({
                    channelId,
                    playerId,
                });
            });

            it('should handle errors during next player event processing', () => {
                // Setup spy to throw error
                jest.spyOn(gateway as any, 'emitNextPlayerChanged').mockImplementation(() => {
                    throw new Error('Test error');
                });

                const event: NextPlayerChangedEvent = {
                    channelId,
                    playerId,
                    type: GameTurnEventType.NextPlayerChanged,
                };

                // Call handler directly
                nextPlayerChangedHandler(event);

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error handling next player changed event for channel ${channelId}`),
                );
            });
        });
    });

    describe('Player turn handling', () => {
        describe('emitCurrentPlayerChanged', () => {
            it('should handle turn transition successfully', () => {
                // Mock successful turn transition
                const mockTransition: ExtendedTurnTransitionResult = {
                    success: true,
                    possibleMoves: mockPossibleMoves,
                    attributeUpdates: mockAttributeUpdates,
                };
                playerMovementService.handlePlayerTurnTransition.mockReturnValue(mockTransition);

                // Setup spies on private methods
                jest.spyOn(gateway as any, 'broadcastCurrentPlayerChanged');

                // Call method directly
                (gateway as any).emitCurrentPlayerChanged({ channelId, playerId });

                // Verify method calls
                expect(playerMovementService.handlePlayerTurnTransition).toHaveBeenCalledWith(channelId, playerId);
                expect((gateway as any).broadcastCurrentPlayerChanged).toHaveBeenCalledWith(channelId, playerId, mockPossibleMoves);
                expect(mockLogger.log).toHaveBeenCalledWith(`Successfully completed turn transition for player ${playerId}`);
            });

            it('should log error if turn transition fails', () => {
                // Mock failed turn transition
                const mockTransition: ExtendedTurnTransitionResult = {
                    success: false,
                    possibleMoves: [],
                    attributeUpdates: mockAttributeUpdates,
                };
                playerMovementService.handlePlayerTurnTransition.mockReturnValue(mockTransition);

                // Call method directly
                (gateway as any).emitCurrentPlayerChanged({ channelId, playerId });

                // Verify error logged
                expect(mockLogger.error).toHaveBeenCalledWith(`Failed to handle turn transition for player ${playerId} in channel ${channelId}`);
            });

            it('should handle errors during emit process', () => {
                // Force error in handlePlayerTurnTransition
                jest.spyOn(gateway as any, 'handlePlayerTurnTransition').mockImplementation(() => {
                    throw new Error('Test error');
                });

                // Call method directly
                (gateway as any).emitCurrentPlayerChanged({ channelId, playerId });

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error emitting current player changed event for channel ${channelId}`),
                );
            });
        });

        describe('handlePlayerTurnTransition', () => {
            it('should handle player turn transition successfully', () => {
                // Mock successful turn transition
                const mockTransition: ExtendedTurnTransitionResult = {
                    success: true,
                    possibleMoves: mockPossibleMoves,
                    attributeUpdates: mockAttributeUpdates,
                };
                playerMovementService.handlePlayerTurnTransition.mockReturnValue(mockTransition);

                // Call method directly
                const result = (gateway as any).handlePlayerTurnTransition(channelId, playerId);

                // Verify result
                expect(result).toEqual(mockTransition);
                expect(playerMovementService.handlePlayerTurnTransition).toHaveBeenCalledWith(channelId, playerId);
            });

            it('should return null if transition is not successful', () => {
                // Mock failed turn transition
                const mockTransition: ExtendedTurnTransitionResult = {
                    success: false,
                    possibleMoves: [],
                    attributeUpdates: mockAttributeUpdates,
                };
                playerMovementService.handlePlayerTurnTransition.mockReturnValue(mockTransition);

                // Call method directly
                const result = (gateway as any).handlePlayerTurnTransition(channelId, playerId);

                // Verify result
                expect(result).toBeNull();
            });

            it('should handle errors and return null', () => {
                // Force service to throw error
                playerMovementService.handlePlayerTurnTransition.mockImplementation(() => {
                    throw new Error('Test error');
                });

                // Call method directly
                const result = (gateway as any).handlePlayerTurnTransition(channelId, playerId);

                // Verify error handling and result
                expect(result).toBeNull();
                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error handling turn transition for player ${playerId} in channel ${channelId}`),
                );
            });
        });

        describe('broadcastCurrentPlayerChanged', () => {
            it('should broadcast current player changed event', () => {
                // Setup spies on private methods
                jest.spyOn(gateway as any, 'createCurrentPlayerChangedPayload');
                jest.spyOn(gateway as any, 'emitToChannel');
                jest.spyOn(gateway as any, 'logCurrentPlayerChanged');

                // Call method directly
                (gateway as any).broadcastCurrentPlayerChanged(channelId, playerId, mockPossibleMoves);

                // Verify method calls
                expect((gateway as any).createCurrentPlayerChangedPayload).toHaveBeenCalledWith(channelId, playerId, mockPossibleMoves);
                expect((gateway as any).emitToChannel).toHaveBeenCalledWith(
                    channelId,
                    GameSocketEvent.CurrentPlayerChanged,
                    expect.objectContaining({
                        channelId,
                        playerId,
                        possiblePositions: mockPossibleMoves,
                    }),
                );
                expect((gateway as any).logCurrentPlayerChanged).toHaveBeenCalledWith(playerId, mockPossibleMoves);
            });

            it('should handle errors during broadcast', () => {
                // Force error in emitToChannel
                jest.spyOn(gateway as any, 'emitToChannel').mockImplementation(() => {
                    throw new Error('Test error');
                });

                // Call method directly
                (gateway as any).broadcastCurrentPlayerChanged(channelId, playerId, mockPossibleMoves);

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error broadcasting current player changed event for channel ${channelId}`),
                );
            });
        });

        describe('createCurrentPlayerChangedPayload', () => {
            it('should create payload correctly', () => {
                // Call method directly
                const payload = (gateway as any).createCurrentPlayerChangedPayload(channelId, playerId, mockPossibleMoves);

                // Verify payload structure
                expect(payload).toEqual({
                    channelId,
                    playerId,
                    possiblePositions: mockPossibleMoves,
                });
            });
        });

        describe('logCurrentPlayerChanged', () => {
            it('should log current player changed message', () => {
                // Call method directly
                (gateway as any).logCurrentPlayerChanged(playerId, mockPossibleMoves);

                // Verify log message
                expect(mockLogger.log).toHaveBeenCalledWith(
                    `Emitted current player changed with ${mockPossibleMoves.length} possible moves for player ${playerId}`,
                );
            });
        });

        describe('emitNextPlayerChanged', () => {
            it('should emit next player changed event', () => {
                // Setup spies on private methods
                jest.spyOn(gateway as any, 'createNextPlayerChangedPayload');
                jest.spyOn(gateway as any, 'emitToChannel');

                // Call method directly
                (gateway as any).emitNextPlayerChanged({ channelId, playerId });

                // Verify method calls
                expect((gateway as any).createNextPlayerChangedPayload).toHaveBeenCalledWith(channelId, playerId);
                expect((gateway as any).emitToChannel).toHaveBeenCalledWith(
                    channelId,
                    GameSocketEvent.NextPlayerChanged,
                    expect.objectContaining({
                        channelId,
                        playerId,
                    }),
                );
                expect(mockLogger.log).toHaveBeenCalledWith(`Emitted next player changed event for player ${playerId} in channel ${channelId}`);
            });

            it('should handle errors during emit', () => {
                // Force error in emitToChannel
                jest.spyOn(gateway as any, 'emitToChannel').mockImplementation(() => {
                    throw new Error('Test error');
                });

                // Call method directly
                (gateway as any).emitNextPlayerChanged({ channelId, playerId });

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error emitting next player changed event for channel ${channelId}`),
                );
            });
        });

        describe('createNextPlayerChangedPayload', () => {
            it('should create payload correctly', () => {
                // Call method directly
                const payload = (gateway as any).createNextPlayerChangedPayload(channelId, playerId);

                // Verify payload structure
                expect(payload).toEqual({
                    channelId,
                    playerId,
                });
            });
        });
    });

    describe('Utility methods', () => {
        describe('emitToChannel', () => {
            it('should emit event to channel', () => {
                const eventType = 'test-event';
                const payload = { test: 'data' };

                // Call method directly
                (gateway as any).emitToChannel(channelId, eventType, payload);

                // Verify socket.io calls
                expect(server.to).toHaveBeenCalledWith(channelId);
                expect(server.emit).toHaveBeenCalledWith(eventType, payload);
            });
        });

        describe('cleanupEventListeners', () => {
            it('should clean up all event subscriptions', () => {
                // Add subscriptions
                (gateway as any).eventSubscriptions.add(mockSubscription);
                (gateway as any).eventSubscriptions.add({ ...mockSubscription });

                // Call method directly
                (gateway as any).cleanupEventListeners();

                // Verify cleanup
                expect(mockSubscription.unsubscribe).toHaveBeenCalledTimes(2);
                expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('game-turn-gateway');
                expect((gateway as any).eventSubscriptions.size).toBe(0);
                expect(mockLogger.log).toHaveBeenCalledWith('Cleaned up all event subscriptions');
            });

            it('should handle errors during cleanup', () => {
                // Force error during unsubscribe
                mockSubscription.unsubscribe.mockImplementationOnce(() => {
                    throw new Error('Test error');
                });

                // Add subscription that will cause error
                (gateway as any).eventSubscriptions.add(mockSubscription);

                // Call method directly
                (gateway as any).cleanupEventListeners();

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error cleaning up event listeners'));
            });
        });

        describe('handleError', () => {
            it('should log error message and stack trace for Error objects', () => {
                const message = 'Test error message';
                const error = new Error('Test error');

                // Call method directly
                (gateway as any).handleError(message, error);

                // Verify error logging
                expect(mockLogger.error).toHaveBeenCalledWith(`${message}: Test error`);
                expect(mockLogger.error).toHaveBeenCalledWith(error.stack);
            });

            it('should handle non-Error objects properly', () => {
                const message = 'Test error message';
                const error = 'string error';

                // Call method directly
                (gateway as any).handleError(message, error);

                // Verify error logging without stack trace
                expect(mockLogger.error).toHaveBeenCalledWith(`${message}: Unknown error`);
                expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
            });
        });
    });

    describe('Setup methods', () => {
        describe('setupEventListeners', () => {
            it('should set up event listeners', () => {
                // Setup spies
                jest.spyOn(gateway as any, 'setupCurrentPlayerListener');
                jest.spyOn(gateway as any, 'setupNextPlayerListener');

                // Call method directly
                (gateway as any).setupEventListeners();

                // Verify method calls
                expect((gateway as any).setupCurrentPlayerListener).toHaveBeenCalled();
                expect((gateway as any).setupNextPlayerListener).toHaveBeenCalled();
                expect(mockLogger.debug).toHaveBeenCalledWith('All event listeners set up for game turn gateway');
            });
        });

        describe('setupCurrentPlayerListener', () => {
            it('should set up current player changed event listener', () => {
                // Call method directly
                (gateway as any).setupCurrentPlayerListener();

                // Verify event bus subscription
                expect(eventBus.on).toHaveBeenCalledWith(GameTurnEventType.CurrentPlayerChanged, expect.any(Function), 'game-turn-gateway');
                expect((gateway as any).eventSubscriptions.size).toBe(1);
            });
        });

        describe('setupNextPlayerListener', () => {
            it('should set up next player changed event listener', () => {
                // Call method directly
                (gateway as any).setupNextPlayerListener();

                // Verify event bus subscription
                expect(eventBus.on).toHaveBeenCalledWith(GameTurnEventType.NextPlayerChanged, expect.any(Function), 'game-turn-gateway');
                expect((gateway as any).eventSubscriptions.size).toBe(1);
            });
        });
    });
});
