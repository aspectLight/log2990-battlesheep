/* eslint-disable max-lines */
import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment.service';
import { DebugModeEventType } from '@common/dtos/debug-event.dto';
import { PlayerAbandonmentRequestDto, PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { PlayerAbandonmentGateway } from './player-abandonment.gateway';

// Mock interfaces for testing
interface MockSubscription {
    unsubscribe: jest.Mock;
}

// Event handler types
type PlayerAbandonedHandlerType = (event: { playerId: string; channelId: string }) => void;

describe('PlayerAbandonmentGateway', () => {
    let gateway: PlayerAbandonmentGateway;
    let playerAbandonmentService: jest.Mocked<PlayerAbandonmentService>;
    let eventBus: jest.Mocked<EventBusService>;
    let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;
    let server: jest.Mocked<Server>;
    let mockLogger: jest.Mocked<Logger>;
    let client: jest.Mocked<Socket>;
    let abandonedHandler: PlayerAbandonedHandlerType;

    // Mock subscription
    const mockSubscription: MockSubscription = { unsubscribe: jest.fn() };

    // Test data
    const channelId = 'test-channel';
    const playerId = 'test-player';
    const clientId = 'test-client-id';
    const mockAttributes = {
        [Attribute.Attack]: 5,
        [Attribute.Defense]: 5,
        [Attribute.Health]: 10,
        [Attribute.Speed]: 5,
    };

    // Mock LiveSession
    const createMockLiveSession = (overrides?: Partial<LiveSession>): LiveSession => ({
        channelId,
        roomId: channelId,
        hostId: playerId,
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 4,
        },
        state: {
            currentTurnPlayerId: playerId,
            nextPlayerId: null,
            turnTimeRemaining: 30,
            activeParticipantCount: 1,
            debugModeEnabled: true,
        },
        participants: [],
        worldMap: {
            size: GameSize.Medium,
            terrain: [[]],
            objects: [],
        },
        ...overrides,
    });

    // Mock SessionParticipant
    const createMockParticipant = (overrides?: Partial<SessionParticipant>): SessionParticipant => ({
        id: playerId,
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 0, col: 0 },
        position: { row: 0, col: 0 },
        attributeModifier: Attribute.Attack,
        attributes: mockAttributes,
        maxAttributes: mockAttributes,
        combatsWon: 0,
        hasAbandoned: true,
        actionsPerRound: 0,
        ...overrides,
    });

    beforeEach(async () => {
        jest.clearAllMocks();

        // Create mocks for dependencies
        playerAbandonmentService = {
            getAbandonedPlayer: jest.fn(),
            handlePlayerAbandonment: jest.fn(),
        } as unknown as jest.Mocked<PlayerAbandonmentService>;

        eventBus = {
            on: jest.fn().mockReturnValue(mockSubscription),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        // Setup event handler
        eventBus.on.mockImplementation((eventType, handler) => {
            if (eventType === PlayerAbandonmentType.PlayerAbandoned) {
                abandonedHandler = handler as PlayerAbandonedHandlerType;
            }
            return mockSubscription;
        });

        sessionOrchestrator = {
            getSession: jest.fn(),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        client = {
            id: clientId,
            leave: jest.fn(),
        } as unknown as jest.Mocked<Socket>;

        mockLogger = {
            log: jest.fn(),
            debug: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        } as unknown as jest.Mocked<Logger>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerAbandonmentGateway,
                { provide: PlayerAbandonmentService, useValue: playerAbandonmentService },
                { provide: EventBusService, useValue: eventBus },
                { provide: LiveSessionOrchestrator, useValue: sessionOrchestrator },
            ],
        }).compile();

        gateway = module.get<PlayerAbandonmentGateway>(PlayerAbandonmentGateway);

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

                expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'player-abandonment-gateway');
                expect(mockLogger.log).toHaveBeenCalledWith('Player abandonment event listeners set up');
                expect(mockLogger.debug).toHaveBeenCalledWith('Subscribed to player abandoned events');
            });

            it('should handle errors during initialization', () => {
                // Force an error during initialization
                eventBus.on.mockImplementationOnce(() => {
                    throw new Error('Test error');
                });

                gateway.onModuleInit();

                expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Failed to initialize player abandonment event listeners'));
            });
        });

        describe('onModuleDestroy', () => {
            it('should clean up event listeners', () => {
                // Add subscriptions first
                (gateway as any).eventSubscriptions.add(mockSubscription);

                gateway.onModuleDestroy();

                expect(mockSubscription.unsubscribe).toHaveBeenCalled();
                expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-abandonment-gateway');
                expect(mockLogger.log).toHaveBeenCalledWith('Player abandonment gateway cleaned up');
                expect(mockLogger.log).toHaveBeenCalledWith('Cleaned up all player abandonment event subscriptions');
            });

            it('should handle errors during cleanup', () => {
                // Force an error during cleanup
                mockSubscription.unsubscribe.mockImplementationOnce(() => {
                    throw new Error('Test error');
                });

                // Add subscription to be cleaned up
                (gateway as any).eventSubscriptions.add(mockSubscription);

                gateway.onModuleDestroy();

                expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error cleaning up event listeners'));
            });

            it('should handle errors from any source during destroy', () => {
                // Mock the cleanupEventListeners method to simulate successful cleanup
                jest.spyOn(gateway as any, 'cleanupEventListeners').mockImplementation(() => {
                    // Successfully completes
                });

                // But then cause an error after cleanup is done
                mockLogger.log.mockImplementationOnce(() => {
                    throw new Error('Test error');
                });

                gateway.onModuleDestroy();

                expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error during player abandonment gateway cleanup'));
            });
        });

        describe('afterInit', () => {
            it('should log initialization', () => {
                gateway.afterInit();
                expect(mockLogger.log).toHaveBeenCalledWith('Player Abandonment Gateway initialized');
            });
        });
    });

    describe('handlePlayerAbandon', () => {
        let abandonmentRequest: PlayerAbandonmentRequestDto;

        beforeEach(() => {
            abandonmentRequest = {
                playerId,
                channelId,
            };
        });

        it('should process valid abandonment request successfully', () => {
            playerAbandonmentService.handlePlayerAbandonment.mockReturnValue(true);
            sessionOrchestrator.getSession.mockReturnValue(null);

            const result = gateway.handlePlayerAbandon(client, abandonmentRequest);

            expect(result).toBe(true);
            expect(mockLogger.log).toHaveBeenCalledWith(`Received voluntary abandon request for player: ${playerId} in channel: ${channelId}`);
            expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(channelId, playerId);
            expect(client.leave).toHaveBeenCalledWith(channelId);
        });

        it('should handle invalid request without playerId', () => {
            const invalidRequest = { ...abandonmentRequest, playerId: '' };

            const result = gateway.handlePlayerAbandon(client, invalidRequest);

            expect(result).toBe(false);
            expect(mockLogger.warn).toHaveBeenCalledWith('Invalid abandonment request: Missing playerId');
            expect(playerAbandonmentService.handlePlayerAbandonment).not.toHaveBeenCalled();
        });

        it('should handle invalid request without channelId', () => {
            const invalidRequest = { ...abandonmentRequest, channelId: '' };

            const result = gateway.handlePlayerAbandon(client, invalidRequest);

            expect(result).toBe(false);
            expect(mockLogger.warn).toHaveBeenCalledWith('Invalid abandonment request: Missing channelId');
            expect(playerAbandonmentService.handlePlayerAbandonment).not.toHaveBeenCalled();
        });

        it('should handle abandonment process failure', () => {
            playerAbandonmentService.handlePlayerAbandonment.mockReturnValue(false);

            const result = gateway.handlePlayerAbandon(client, abandonmentRequest);

            expect(result).toBe(false);
            expect(mockLogger.warn).toHaveBeenCalledWith(`Failed to process voluntary abandonment for player ${playerId} in channel ${channelId}`);
            expect(client.leave).not.toHaveBeenCalled();
        });

        it('should handle errors during abandonment processing', () => {
            playerAbandonmentService.handlePlayerAbandonment.mockImplementation(() => {
                throw new Error('Test error');
            });

            const result = gateway.handlePlayerAbandon(client, abandonmentRequest);

            expect(result).toBe(false);
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error processing voluntary abandonment for player'));
        });

        it('should handle debug mode disable for host player', () => {
            // Mock session with debug mode enabled
            const mockSession = createMockLiveSession({
                hostId: playerId,
                state: {
                    ...createMockLiveSession().state,
                    debugModeEnabled: true,
                },
            });
            sessionOrchestrator.getSession.mockReturnValue(mockSession);
            playerAbandonmentService.handlePlayerAbandonment.mockReturnValue(true);

            const result = gateway.handlePlayerAbandon(client, abandonmentRequest);

            expect(result).toBe(true);
            expect(mockSession.state.debugModeEnabled).toBe(false);
            expect(server.to).toHaveBeenCalledWith(channelId);
            expect(server.emit).toHaveBeenCalledWith(
                DebugModeEventType.DebugModeChanged,
                expect.objectContaining({
                    channelId,
                    debugModeEnabled: false,
                }),
            );
        });

        it('should not disable debug mode for non-host player', () => {
            // Mock session with debug mode enabled but different host
            const mockSession = createMockLiveSession({
                hostId: 'other-player',
                state: {
                    ...createMockLiveSession().state,
                    debugModeEnabled: true,
                },
            });
            sessionOrchestrator.getSession.mockReturnValue(mockSession);
            playerAbandonmentService.handlePlayerAbandonment.mockReturnValue(true);

            const result = gateway.handlePlayerAbandon(client, abandonmentRequest);

            expect(result).toBe(true);
            expect(mockSession.state.debugModeEnabled).toBe(true);
            expect(server.to).not.toHaveBeenCalledWith(channelId);
            expect(server.emit).not.toHaveBeenCalledWith(DebugModeEventType.DebugModeChanged, expect.anything());
        });
    });

    describe('Event Handling', () => {
        beforeEach(() => {
            gateway.onModuleInit();
        });

        describe('handlePlayerAbandonedEvent', () => {
            it('should handle player abandoned event successfully', () => {
                // Mock abandoned player data
                const mockedPlayer = createMockParticipant();
                playerAbandonmentService.getAbandonedPlayer.mockReturnValue(mockedPlayer);

                // Trigger event
                abandonedHandler({ playerId, channelId });

                // Verify handling
                expect(mockLogger.log).toHaveBeenCalledWith(`Received player abandoned event for player ${playerId} in channel ${channelId}`);
                expect(playerAbandonmentService.getAbandonedPlayer).toHaveBeenCalledWith(channelId, playerId);
                expect(server.to).toHaveBeenCalledWith(channelId);
                expect(server.emit).toHaveBeenCalledWith(
                    PlayerSocketEvent.AbandonmentUpdated,
                    expect.objectContaining({
                        playerId,
                        channelId,
                        attributes: mockAttributes,
                        hasAbandoned: true,
                    }),
                );
            });

            it('should handle case when abandoned player data not found', () => {
                // Mock player not found
                playerAbandonmentService.getAbandonedPlayer.mockReturnValue(null);

                // Trigger event
                abandonedHandler({ playerId, channelId });

                // Verify handling
                expect(mockLogger.warn).toHaveBeenCalledWith(`Could not find abandoned player data for ${playerId} in channel ${channelId}`);
                expect(server.to).not.toHaveBeenCalled();
                expect(server.emit).not.toHaveBeenCalled();
            });

            it('should handle error during abandoned event processing', () => {
                // Force error in getAbandonedPlayer
                playerAbandonmentService.getAbandonedPlayer.mockImplementation(() => {
                    throw new Error('Test error');
                });

                // Trigger event
                abandonedHandler({ playerId, channelId });

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining(`Error retrieving abandonment data for player ${playerId}`));
            });

            it('should handle error during broadcast', () => {
                // Mock abandoned player data
                const mockedPlayer = createMockParticipant();
                playerAbandonmentService.getAbandonedPlayer.mockReturnValue(mockedPlayer);

                // Force error in emitToChannel by throwing in server.to or server.emit
                server.to.mockImplementation(() => {
                    throw new Error('Test error');
                });

                // Trigger event
                abandonedHandler({ playerId, channelId });

                // Verify error handling
                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error broadcasting abandonment attributes for player ${playerId}`),
                );
            });
        });
    });

    describe('Private methods', () => {
        describe('logAbandonmentRequest', () => {
            it('should log abandonment request correctly', () => {
                const request = { playerId, channelId };
                (gateway as any).logAbandonmentRequest(request);

                expect(mockLogger.log).toHaveBeenCalledWith(`Received voluntary abandon request for player: ${playerId} in channel: ${channelId}`);
            });
        });

        describe('validateAbandonmentRequest', () => {
            it('should validate correct request', () => {
                const request = { playerId, channelId };
                const result = (gateway as any).validateAbandonmentRequest(request);

                expect(result).toEqual({ isValid: true });
            });

            it('should invalidate request without playerId', () => {
                const request = { playerId: '', channelId };
                const result = (gateway as any).validateAbandonmentRequest(request);

                expect(result).toEqual({ isValid: false, message: 'Missing playerId' });
            });

            it('should invalidate request without channelId', () => {
                const request = { playerId, channelId: '' };
                const result = (gateway as any).validateAbandonmentRequest(request);

                expect(result).toEqual({ isValid: false, message: 'Missing channelId' });
            });
        });

        describe('processVoluntaryAbandonment', () => {
            it('should process abandonment successfully', () => {
                playerAbandonmentService.handlePlayerAbandonment.mockReturnValue(true);

                const context = { playerId, channelId, client };
                const result = (gateway as any).processVoluntaryAbandonment(context);

                expect(result).toBe(true);
                expect(mockLogger.log).toHaveBeenCalledWith(`Processing voluntary abandonment for player ${playerId} in channel ${channelId}`);
                expect(client.leave).toHaveBeenCalledWith(channelId);
                expect(mockLogger.log).toHaveBeenCalledWith(`Player ${clientId} disconnected from channel ${channelId} due to abandonment`);
            });

            it('should handle abandonment execution failure', () => {
                playerAbandonmentService.handlePlayerAbandonment.mockReturnValue(false);

                const context = { playerId, channelId, client };
                const result = (gateway as any).processVoluntaryAbandonment(context);

                expect(result).toBe(false);
                expect(mockLogger.warn).toHaveBeenCalledWith(
                    `Failed to process voluntary abandonment for player ${playerId} in channel ${channelId}`,
                );
                expect(client.leave).not.toHaveBeenCalled();
            });

            it('should handle errors during processing', () => {
                playerAbandonmentService.handlePlayerAbandonment.mockImplementation(() => {
                    throw new Error('Test error');
                });

                const context = { playerId, channelId, client };
                const result = (gateway as any).processVoluntaryAbandonment(context);

                expect(result).toBe(false);
                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error processing voluntary abandonment for player ${playerId}`),
                );
            });
        });

        describe('getPlayerAbandonmentData', () => {
            it('should get abandonment data successfully', () => {
                const mockedPlayer = createMockParticipant();
                playerAbandonmentService.getAbandonedPlayer.mockReturnValue(mockedPlayer);

                const result = (gateway as any).getPlayerAbandonmentData(channelId, playerId);

                expect(result).toEqual({
                    channelId,
                    playerId,
                    attributes: mockAttributes,
                    hasAbandoned: true,
                });
                expect(playerAbandonmentService.getAbandonedPlayer).toHaveBeenCalledWith(channelId, playerId);
            });

            it('should return null if player not found', () => {
                playerAbandonmentService.getAbandonedPlayer.mockReturnValue(null);

                const result = (gateway as any).getPlayerAbandonmentData(channelId, playerId);

                expect(result).toBeNull();
            });

            it('should handle errors during data retrieval', () => {
                playerAbandonmentService.getAbandonedPlayer.mockImplementation(() => {
                    throw new Error('Test error');
                });

                const result = (gateway as any).getPlayerAbandonmentData(channelId, playerId);

                expect(result).toBeNull();
                expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining(`Error retrieving abandonment data for player ${playerId}`));
            });
        });

        describe('broadcastAbandonmentAttributes', () => {
            it('should broadcast attributes successfully', () => {
                const attributes = {
                    channelId,
                    playerId,
                    attributes: mockAttributes,
                    hasAbandoned: true,
                };

                (gateway as any).broadcastAbandonmentAttributes(attributes);

                expect(server.to).toHaveBeenCalledWith(channelId);
                expect(server.emit).toHaveBeenCalledWith(
                    PlayerSocketEvent.AbandonmentUpdated,
                    expect.objectContaining({
                        playerId,
                        channelId,
                        attributes: mockAttributes,
                        hasAbandoned: true,
                    }),
                );
                expect(mockLogger.log).toHaveBeenCalledWith(`Broadcast abandonment attributes for player ${playerId} in channel ${channelId}`);
            });

            it('should handle errors during broadcast', () => {
                const attributes = {
                    channelId,
                    playerId,
                    attributes: mockAttributes,
                    hasAbandoned: true,
                };

                server.to.mockImplementation(() => {
                    throw new Error('Test error');
                });

                (gateway as any).broadcastAbandonmentAttributes(attributes);

                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error broadcasting abandonment attributes for player ${playerId}`),
                );
            });
        });

        describe('emitToChannel', () => {
            it('should emit to channel correctly', () => {
                const eventType = 'test-event';
                const payload = { test: 'data' };

                (gateway as any).emitToChannel(channelId, eventType, payload);

                expect(server.to).toHaveBeenCalledWith(channelId);
                expect(server.emit).toHaveBeenCalledWith(eventType, payload);
            });
        });

        describe('checkAndDisableDebugMode', () => {
            it('should disable debug mode for host player', () => {
                // Setup mock session with debug mode enabled
                const mockSession = createMockLiveSession({
                    hostId: playerId,
                    state: {
                        ...createMockLiveSession().state,
                        debugModeEnabled: true,
                    },
                });
                sessionOrchestrator.getSession.mockReturnValue(mockSession);

                (gateway as any).checkAndDisableDebugMode(channelId, playerId);

                expect(mockSession.state.debugModeEnabled).toBe(false);
                expect(server.to).toHaveBeenCalledWith(channelId);
                expect(server.emit).toHaveBeenCalledWith(
                    DebugModeEventType.DebugModeChanged,
                    expect.objectContaining({
                        channelId,
                        debugModeEnabled: false,
                    }),
                );
                expect(mockLogger.log).toHaveBeenCalledWith(`Broadcasted automatic debug mode disable to all clients in session ${channelId}`);
            });

            it('should not disable debug mode for non-host player', () => {
                // Setup mock session with different host
                const mockSession = createMockLiveSession({
                    hostId: 'other-player',
                    state: {
                        ...createMockLiveSession().state,
                        debugModeEnabled: true,
                    },
                });
                sessionOrchestrator.getSession.mockReturnValue(mockSession);

                (gateway as any).checkAndDisableDebugMode(channelId, playerId);

                expect(mockSession.state.debugModeEnabled).toBe(true);
                expect(server.to).not.toHaveBeenCalled();
                expect(server.emit).not.toHaveBeenCalled();
            });

            it('should handle case when session not found', () => {
                sessionOrchestrator.getSession.mockReturnValue(null);

                (gateway as any).checkAndDisableDebugMode(channelId, playerId);

                expect(server.to).not.toHaveBeenCalled();
                expect(server.emit).not.toHaveBeenCalled();
            });

            it('should handle errors during debug mode check', () => {
                sessionOrchestrator.getSession.mockImplementation(() => {
                    throw new Error('Test error');
                });

                (gateway as any).checkAndDisableDebugMode(channelId, playerId);

                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error checking and disabling debug mode for session ${channelId}`),
                );
            });
        });

        describe('disableAndBroadcastDebugMode', () => {
            it('should disable and broadcast debug mode change', () => {
                const mockSession = createMockLiveSession();
                sessionOrchestrator.getSession.mockReturnValue(mockSession);

                (gateway as any).disableAndBroadcastDebugMode(channelId);

                expect(mockSession.state.debugModeEnabled).toBe(false);
                expect(server.to).toHaveBeenCalledWith(channelId);
                expect(server.emit).toHaveBeenCalledWith(
                    DebugModeEventType.DebugModeChanged,
                    expect.objectContaining({
                        channelId,
                        debugModeEnabled: false,
                    }),
                );
            });

            it('should handle case when session not found', () => {
                sessionOrchestrator.getSession.mockReturnValue(null);

                (gateway as any).disableAndBroadcastDebugMode(channelId);

                expect(server.to).not.toHaveBeenCalled();
                expect(server.emit).not.toHaveBeenCalled();
            });

            it('should handle errors during broadcast', () => {
                const mockSession = createMockLiveSession();
                sessionOrchestrator.getSession.mockReturnValue(mockSession);

                server.to.mockImplementation(() => {
                    throw new Error('Test error');
                });

                (gateway as any).disableAndBroadcastDebugMode(channelId);

                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining(`Error disabling and broadcasting debug mode for session ${channelId}`),
                );
            });
        });

        describe('handleError', () => {
            it('should log error message and stack trace for Error objects', () => {
                const message = 'Test error message';
                const error = new Error('Test error');

                (gateway as any).handleError(message, error);

                expect(mockLogger.error).toHaveBeenCalledWith(`${message}: Test error`);
                expect(mockLogger.error).toHaveBeenCalledWith(error.stack);
            });

            it('should handle non-Error objects properly', () => {
                const message = 'Test error message';
                const error = 'string error';

                (gateway as any).handleError(message, error);

                expect(mockLogger.error).toHaveBeenCalledWith(`${message}: Unknown error`);
                expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
            });
        });

        describe('Utility methods', () => {
            it('should create abandonment attributes correctly', () => {
                const player = createMockParticipant();

                const result = (gateway as any).createAbandonmentAttributes(channelId, playerId, player);

                expect(result).toEqual({
                    channelId,
                    playerId,
                    attributes: mockAttributes,
                    hasAbandoned: true,
                });
            });

            it('should create abandonment event DTO correctly', () => {
                const attributes = {
                    channelId,
                    playerId,
                    attributes: mockAttributes,
                    hasAbandoned: true,
                };

                const result = (gateway as any).createAbandonmentEventDto(attributes);

                expect(result).toEqual({
                    channelId,
                    playerId,
                    attributes: mockAttributes,
                    hasAbandoned: true,
                });
            });

            it('should log abandonment broadcast correctly', () => {
                const attributes = {
                    channelId,
                    playerId,
                    attributes: mockAttributes,
                    hasAbandoned: true,
                };

                (gateway as any).logAbandonmentBroadcast(attributes);

                expect(mockLogger.log).toHaveBeenCalledWith(`Broadcast abandonment attributes for player ${playerId} in channel ${channelId}`);
            });

            it('should get game session correctly', () => {
                const mockSession = createMockLiveSession();
                sessionOrchestrator.getSession.mockReturnValue(mockSession);

                const result = (gateway as any).getGameSession(channelId);

                expect(result).toBe(mockSession);
                expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(channelId);
            });

            it('should check if debug mode should be disabled correctly', () => {
                const session = createMockLiveSession({
                    hostId: playerId,
                    state: {
                        ...createMockLiveSession().state,
                        debugModeEnabled: true,
                    },
                });

                // Host with debug mode enabled should return true
                expect((gateway as any).shouldDisableDebugMode(session, playerId)).toBe(true);

                // Different player should return false
                expect((gateway as any).shouldDisableDebugMode(session, 'other-player')).toBe(false);

                // Host with debug mode disabled should return false
                session.state.debugModeEnabled = false;
                expect((gateway as any).shouldDisableDebugMode(session, playerId)).toBe(false);
            });

            it('should update debug mode state correctly', () => {
                const session = createMockLiveSession({
                    state: {
                        ...createMockLiveSession().state,
                        debugModeEnabled: true,
                    },
                });

                (gateway as any).updateDebugModeState(session, false);
                expect(session.state.debugModeEnabled).toBe(false);

                (gateway as any).updateDebugModeState(session, true);
                expect(session.state.debugModeEnabled).toBe(true);
            });

            it('should broadcast debug mode change correctly', () => {
                (gateway as any).broadcastDebugModeChange(channelId, false);

                expect(server.to).toHaveBeenCalledWith(channelId);
                expect(server.emit).toHaveBeenCalledWith(
                    DebugModeEventType.DebugModeChanged,
                    expect.objectContaining({
                        channelId,
                        debugModeEnabled: false,
                    }),
                );
                expect(mockLogger.log).toHaveBeenCalledWith(`Broadcasted automatic debug mode disable to all clients in session ${channelId}`);
            });

            it('should disconnect player from channel correctly', () => {
                (gateway as any).disconnectPlayerFromChannel(client, channelId);

                expect(client.leave).toHaveBeenCalledWith(channelId);
                expect(mockLogger.log).toHaveBeenCalledWith(`Player ${clientId} disconnected from channel ${channelId} due to abandonment`);
            });

            it('should execute abandonment process correctly', () => {
                playerAbandonmentService.handlePlayerAbandonment.mockReturnValue(true);

                const result = (gateway as any).executeAbandonmentProcess(channelId, playerId);

                expect(result).toBe(true);
                expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(channelId, playerId);
            });

            it('should handle abandonment process failure correctly', () => {
                playerAbandonmentService.handlePlayerAbandonment.mockReturnValue(false);

                const result = (gateway as any).executeAbandonmentProcess(channelId, playerId);

                expect(result).toBe(false);
                expect(mockLogger.warn).toHaveBeenCalledWith(
                    `Failed to process voluntary abandonment for player ${playerId} in channel ${channelId}`,
                );
            });
        });
    });

    describe('Error handling and edge cases', () => {
        it('should handle errors in handlePlayerAbandon directly in catch block', () => {
            // Spy on the logAbandonmentRequest method to make it throw
            jest.spyOn(gateway as any, 'logAbandonmentRequest').mockImplementation(() => {
                throw new Error('Test error at catch block entry');
            });

            // Call the actual method which should now hit the catch block
            const result = gateway.handlePlayerAbandon(client, { playerId, channelId });

            // Verify our catch block was reached
            expect(result).toBe(false);
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error processing voluntary abandonment request'));

            // Restore the original method
            (gateway as any).logAbandonmentRequest.mockRestore();
        });

        it('should handle errors at the top level in handlePlayerAbandonedEvent', () => {
            // Spy on the getPlayerAbandonmentData method to make it throw
            jest.spyOn(gateway as any, 'getPlayerAbandonmentData').mockImplementation(() => {
                throw new Error('Test error in event handler');
            });

            // Setup the handler and directly invoke it to trigger the error
            gateway.onModuleInit(); // Set up the event handler
            abandonedHandler({ playerId, channelId });

            // Verify error was properly caught and handled
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining(`Error handling player abandoned event for ${playerId}`));

            // Restore original method
            (gateway as any).getPlayerAbandonmentData.mockRestore();
        });

        it('should handle errors in createAbandonmentAttributes inside getPlayerAbandonmentData', () => {
            // Mock the dependent method
            const originalGetAbandonedPlayer = playerAbandonmentService.getAbandonedPlayer;
            playerAbandonmentService.getAbandonedPlayer.mockImplementation(() => {
                return createMockParticipant(); // Return a valid SessionParticipant object
            });

            // Mock createAbandonmentAttributes to throw
            const spyCreateAttrs = jest.spyOn(gateway as any, 'createAbandonmentAttributes').mockImplementation(() => {
                throw new Error('Test error in attribute creation');
            });

            // Call the method we're testing
            const result = (gateway as any).getPlayerAbandonmentData(channelId, playerId);

            // Verify the error was caught and handled
            expect(result).toBeNull();
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Error retrieving abandonment data for player'));

            // Restore original methods
            playerAbandonmentService.getAbandonedPlayer = originalGetAbandonedPlayer;
            spyCreateAttrs.mockRestore();
        });
    });
});
