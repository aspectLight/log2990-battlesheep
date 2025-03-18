/* eslint-disable max-lines */
/* eslint-disable prettier/prettier */
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment.service';
import { PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { PlayerDisconnectGateway } from './player-disconnect.gateway';
describe('PlayerDisconnectGateway', () => {
    let gateway: PlayerDisconnectGateway;
    let playerAbandonmentService: jest.Mocked<PlayerAbandonmentService>;
    let eventBus: jest.Mocked<EventBusService>;
    let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;
    let mockServer: Server;
    let mockLogger: jest.Mocked<Logger>;
    let mockSocket: jest.Mocked<Socket>;
    let mockSubscription: { unsubscribe: jest.Mock };

    // Test data
    const testSocketId = 'test-socket-id';
    const testPlayerId = 'test-player-id';
    const testChannelId = 'test-channel-id';
    const mockPlayerAttributes = {
        [Attribute.Health]: 100,
        [Attribute.Speed]: 80,
        [Attribute.Attack]: 50,
        [Attribute.Defense]: 30,
    };

    // Mock participant that meets the SessionParticipant interface requirements
    const mockParticipant: Partial<SessionParticipant> = {
        id: testPlayerId,
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 0, col: 0 },
        position: { row: 0, col: 0 },
        attributeModifier: Attribute.Attack,
        attributes: mockPlayerAttributes,
        maxAttributes: mockPlayerAttributes,
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 0,
    };

    // Mock session with required properties
    const mockSession: Partial<LiveSession> = {
        channelId: testChannelId,
        roomId: testChannelId,
        hostId: 'host-id',
        participants: [mockParticipant as SessionParticipant],
        config: {
            size: GameSize.Small,
            numberOfPlayers: 2,
        },
        state: {
            currentTurnPlayerId: 'player1',
            nextPlayerId: 'player2',
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        worldMap: {
            size: GameSize.Small,
            terrain: [],
            objects: [],
        },
    };

    beforeEach(async () => {
        // Create mock implementations
        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as Server;

        mockSocket = {
            id: testSocketId,
            join: jest.fn(),
            on: jest.fn(),
        } as unknown as jest.Mocked<Socket>;

        mockSubscription = {
            unsubscribe: jest.fn(),
        };

        mockLogger = {
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
            verbose: jest.fn(),
        } as unknown as jest.Mocked<Logger>;

        playerAbandonmentService = {
            handlePlayerAbandonment: jest.fn().mockReturnValue(true),
            getAbandonedPlayer: jest.fn().mockReturnValue({
                attributes: mockPlayerAttributes,
                hasAbandoned: true,
            }),
        } as unknown as jest.Mocked<PlayerAbandonmentService>;

        eventBus = {
            on: jest.fn().mockReturnValue(mockSubscription),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        sessionOrchestrator = {
            getAllSessions: jest.fn().mockReturnValue({
                [testChannelId]: mockSession as LiveSession,
            }),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerDisconnectGateway,
                {
                    provide: PlayerAbandonmentService,
                    useValue: playerAbandonmentService,
                },
                {
                    provide: EventBusService,
                    useValue: eventBus,
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: sessionOrchestrator,
                },
            ],
        }).compile();

        gateway = module.get<PlayerDisconnectGateway>(PlayerDisconnectGateway);

        // Replace the logger with our mock
        (gateway as any).logger = mockLogger;
        (gateway as any).server = mockServer;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('lifecycle hooks', () => {
        it('should initialize event listeners on module init', () => {
            gateway.onModuleInit();
            expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), expect.any(String));
            expect(mockLogger.log).toHaveBeenCalledWith('Player disconnect event listeners set up');
        });

        it('should handle errors during module init', () => {
            jest.spyOn(eventBus, 'on').mockImplementationOnce(() => {
                throw new Error('Test error');
            });
            gateway.onModuleInit();
            expect(mockLogger.error).toHaveBeenCalled();
        });

        it('should clean up event listeners on module destroy', () => {
            // First set up subscriptions
            gateway.onModuleInit();

            // Then destroy them
            gateway.onModuleDestroy();

            expect(eventBus.unsubscribeAll).toHaveBeenCalled();
            expect(mockSubscription.unsubscribe).toHaveBeenCalled();
            expect(mockLogger.log).toHaveBeenCalledWith('Player disconnect gateway cleaned up');
        });

        it('should handle errors during module destroy', () => {
            // Set up subscriptions
            gateway.onModuleInit();

            // Force an error during cleanup
            jest.spyOn(eventBus, 'unsubscribeAll').mockImplementationOnce(() => {
                throw new Error('Cleanup error');
            });

            gateway.onModuleDestroy();
            expect(mockLogger.error).toHaveBeenCalled();
        });

        it('should handle errors during cleanup in onModuleDestroy', () => {
            // Initialize with subscriptions
            gateway.onModuleInit();

            // Mock cleanupEventListeners to throw an error
            jest.spyOn(gateway as any, 'cleanupEventListeners').mockImplementationOnce(() => {
                throw new Error('Specific cleanup error');
            });

            // Now call onModuleDestroy
            gateway.onModuleDestroy();

            // Verify the error is handled correctly
            expect(mockLogger.error).toHaveBeenCalledWith('Error during player disconnect gateway cleanup: Specific cleanup error');
        });

        it('should log initialization in afterInit', () => {
            gateway.afterInit();
            expect(mockLogger.log).toHaveBeenCalledWith('Player Disconnect Gateway initialized');
        });
    });

    describe('connection handling', () => {
        it('should log connection and set up room handlers', () => {
            gateway.handleConnection(mockSocket);
            expect(mockLogger.log).toHaveBeenCalledWith(`Client ${testSocketId} connected to player disconnect gateway`);
            expect(mockSocket.on).toHaveBeenCalledWith('joinRoom', expect.any(Function));
        });

        it('should handle errors during connection handling', () => {
            jest.spyOn(mockSocket, 'on').mockImplementationOnce(() => {
                throw new Error('Connection error');
            });

            gateway.handleConnection(mockSocket);
            expect(mockLogger.error).toHaveBeenCalled();
        });

        it('should handle joinRoom event correctly', () => {
            const joinRoomHandler = jest.fn();
            jest.spyOn(mockSocket, 'on').mockImplementationOnce((_event, handler) => {
                joinRoomHandler.mockImplementation(handler);
                return mockSocket;
            });

            gateway.handleConnection(mockSocket);

            // Call the joinRoom handler
            joinRoomHandler({
                channelId: testChannelId,
                playerId: testPlayerId,
            });

            // Verify socket was added to room and mappings created
            expect(mockSocket.join).toHaveBeenCalledWith(testChannelId);

            // Test that map values are set correctly by triggering a disconnect
            // which will use the mappings
            gateway.handleDisconnect(mockSocket);
            expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(testChannelId, testPlayerId);
        });

        it('should validate joinRoom data and reject invalid data', () => {
            const joinRoomHandler = jest.fn();
            jest.spyOn(mockSocket, 'on').mockImplementationOnce((_event, handler) => {
                joinRoomHandler.mockImplementation(handler);
                return mockSocket;
            });

            gateway.handleConnection(mockSocket);

            // Call handler with invalid data (missing playerId)
            joinRoomHandler({
                channelId: testChannelId,
                playerId: undefined,
            });

            expect(mockLogger.warn).toHaveBeenCalled();
            expect(mockSocket.join).not.toHaveBeenCalled();
        });

        it('should handle errors in joinRoom handler', () => {
            const joinRoomHandler = jest.fn();
            jest.spyOn(mockSocket, 'on').mockImplementationOnce((_event, handler) => {
                joinRoomHandler.mockImplementation(handler);
                return mockSocket;
            });

            gateway.handleConnection(mockSocket);

            // Cause an error in join room handler
            jest.spyOn(mockSocket, 'join').mockImplementationOnce(() => {
                throw new Error('Join room error');
            });

            joinRoomHandler({
                channelId: testChannelId,
                playerId: testPlayerId,
            });

            expect(mockLogger.error).toHaveBeenCalled();
        });
    });

    describe('disconnect handling', () => {
        it('should log disconnect and handle client disconnect', () => {
            // First register socket in the mappings
            const joinRoomHandler = jest.fn();
            jest.spyOn(mockSocket, 'on').mockImplementationOnce((_event, handler) => {
                joinRoomHandler.mockImplementation(handler);
                return mockSocket;
            });

            gateway.handleConnection(mockSocket);
            joinRoomHandler({
                channelId: testChannelId,
                playerId: testPlayerId,
            });

            // Now handle disconnect
            gateway.handleDisconnect(mockSocket);

            expect(mockLogger.log).toHaveBeenCalledWith(`Client ${testSocketId} disconnected from player disconnect gateway`);
            expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(testChannelId, testPlayerId);
        });

        it('should handle unmapped client disconnect by searching active sessions', () => {
            // Create a new mock socket that hasn't been mapped
            const unmappedSocket = {
                id: 'unmapped-socket-id',
            } as unknown as Socket;

            // Configure the session orchestrator to find a player with the socket ID
            const sessionWithUnmappedPlayer = {
                ...mockSession,
                participants: [{ ...mockParticipant, id: 'unmapped-socket-id' } as SessionParticipant],
            };

            jest.spyOn(sessionOrchestrator, 'getAllSessions').mockReturnValueOnce({
                [testChannelId]: sessionWithUnmappedPlayer as LiveSession,
            });

            gateway.handleDisconnect(unmappedSocket);

            expect(sessionOrchestrator.getAllSessions).toHaveBeenCalled();
            expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(testChannelId, 'unmapped-socket-id');
        });

        it('should handle mapped client disconnect without channel', () => {
            // Set up the socket-player mapping without player-channel mapping
            const mockSocketPlayerMap = new Map();
            mockSocketPlayerMap.set(testSocketId, testPlayerId);
            (gateway as any).socketPlayerMap = mockSocketPlayerMap;

            gateway.handleDisconnect(mockSocket);

            expect(mockLogger.warn).toHaveBeenCalled();
            expect(playerAbandonmentService.handlePlayerAbandonment).not.toHaveBeenCalled();
        });

        it('should handle errors during disconnect', () => {
            // First register socket in the mappings
            const joinRoomHandler = jest.fn();
            jest.spyOn(mockSocket, 'on').mockImplementationOnce((_event, handler) => {
                joinRoomHandler.mockImplementation(handler);
                return mockSocket;
            });

            gateway.handleConnection(mockSocket);
            joinRoomHandler({
                channelId: testChannelId,
                playerId: testPlayerId,
            });

            // Force an error during player abandonment
            jest.spyOn(playerAbandonmentService, 'handlePlayerAbandonment').mockImplementationOnce(() => {
                throw new Error('Disconnect error');
            });

            gateway.handleDisconnect(mockSocket);

            expect(mockLogger.error).toHaveBeenCalled();
        });

        it('should handle failed player abandonment', () => {
            // First register socket in the mappings
            const joinRoomHandler = jest.fn();
            jest.spyOn(mockSocket, 'on').mockImplementationOnce((_event, handler) => {
                joinRoomHandler.mockImplementation(handler);
                return mockSocket;
            });

            gateway.handleConnection(mockSocket);
            joinRoomHandler({
                channelId: testChannelId,
                playerId: testPlayerId,
            });

            // Make the abandonment handling fail
            jest.spyOn(playerAbandonmentService, 'handlePlayerAbandonment').mockReturnValueOnce(false);

            gateway.handleDisconnect(mockSocket);

            expect(mockLogger.warn).toHaveBeenCalled();
        });

        it('should not find player in active sessions if none exists', () => {
            const unmappedSocket = {
                id: 'unmapped-socket-id',
            } as unknown as Socket;

            // Return no matching player in sessions
            const sessionWithDifferentPlayer = {
                ...mockSession,
                participants: [{ ...mockParticipant, id: 'different-socket-id' } as SessionParticipant],
            };

            jest.spyOn(sessionOrchestrator, 'getAllSessions').mockReturnValueOnce({
                [testChannelId]: sessionWithDifferentPlayer as LiveSession,
            });

            gateway.handleDisconnect(unmappedSocket);

            expect(sessionOrchestrator.getAllSessions).toHaveBeenCalled();
            expect(playerAbandonmentService.handlePlayerAbandonment).not.toHaveBeenCalled();
            expect(mockLogger.debug).toHaveBeenCalledWith(expect.stringContaining('No player found with socket ID'));
        });

        it('should handle errors when finding player in active sessions', () => {
            const unmappedSocket = {
                id: 'unmapped-socket-id',
            } as unknown as Socket;

            // Force an error when getting sessions
            jest.spyOn(sessionOrchestrator, 'getAllSessions').mockImplementationOnce(() => {
                throw new Error('Session lookup error');
            });

            gateway.handleDisconnect(unmappedSocket);

            expect(mockLogger.error).toHaveBeenCalled();
        });

        it('should handle invalid session data', () => {
            const unmappedSocket = {
                id: 'unmapped-socket-id',
            } as unknown as Socket;

            // Return invalid session data
            jest.spyOn(sessionOrchestrator, 'getAllSessions').mockReturnValueOnce({
                [testChannelId]: undefined,
            });

            gateway.handleDisconnect(unmappedSocket);

            // Should not throw and should continue executing
            expect(playerAbandonmentService.handlePlayerAbandonment).not.toHaveBeenCalled();
        });
    });

    describe('event handling', () => {
        it('should handle player abandoned events', () => {
            // Set up event handling
            gateway.onModuleInit();

            // Get the event handler function that was registered
            const eventHandler = (eventBus.on as jest.Mock).mock.calls[0][1];

            // Call the handler with test data
            eventHandler({
                playerId: testPlayerId,
                channelId: testChannelId,
            });

            // Check that the event was processed and broadcast
            expect(playerAbandonmentService.getAbandonedPlayer).toHaveBeenCalledWith(testChannelId, testPlayerId);

            expect(mockServer.to).toHaveBeenCalledWith(testChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(
                PlayerSocketEvent.AbandonmentUpdated,
                expect.objectContaining({
                    playerId: testPlayerId,
                    channelId: testChannelId,
                    attributes: mockPlayerAttributes,
                    hasAbandoned: true,
                }),
            );
        });

        it('should handle player abandoned events when player not found', () => {
            // Set up event handling
            gateway.onModuleInit();

            // Make getAbandonedPlayer return null
            jest.spyOn(playerAbandonmentService, 'getAbandonedPlayer').mockReturnValueOnce(null);

            // Get the event handler function that was registered
            const eventHandler = (eventBus.on as jest.Mock).mock.calls[0][1];

            // Call the handler with test data
            eventHandler({
                playerId: testPlayerId,
                channelId: testChannelId,
            });

            // Should log a warning and not broadcast
            expect(mockLogger.warn).toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
        });

        it('should handle errors in player abandoned event handling', () => {
            // Set up event handling
            gateway.onModuleInit();

            // Make getAbandonedPlayer throw an error
            jest.spyOn(playerAbandonmentService, 'getAbandonedPlayer').mockImplementationOnce(() => {
                throw new Error('Event handling error');
            });

            // Get the event handler function that was registered
            const eventHandler = (eventBus.on as jest.Mock).mock.calls[0][1];

            // Call the handler with test data
            eventHandler({
                playerId: testPlayerId,
                channelId: testChannelId,
            });

            // Should log an error
            expect(mockLogger.error).toHaveBeenCalled();
        });

        it('should handle errors in broadcasting abandonment attributes', () => {
            // Set up event handling
            gateway.onModuleInit();

            // Make server.to throw an error
            jest.spyOn(mockServer, 'to').mockImplementationOnce(() => {
                throw new Error('Broadcast error');
            });

            // Get the event handler function that was registered
            const eventHandler = (eventBus.on as jest.Mock).mock.calls[0][1];

            // Call the handler with test data
            eventHandler({
                playerId: testPlayerId,
                channelId: testChannelId,
            });

            // Should log an error
            expect(mockLogger.error).toHaveBeenCalled();
        });
    });

    describe('private methods', () => {
        it('should validate join room data correctly', () => {
            // Valid data
            expect((gateway as any).isJoinRoomDataValid('channel', 'player')).toBeTruthy();

            // Invalid data
            expect((gateway as any).isJoinRoomDataValid('', 'player')).toBeFalsy();
            expect((gateway as any).isJoinRoomDataValid('channel', '')).toBeFalsy();
            expect((gateway as any).isJoinRoomDataValid('', '')).toBeFalsy();
            expect((gateway as any).isJoinRoomDataValid(undefined, 'player')).toBeFalsy();
            expect((gateway as any).isJoinRoomDataValid('channel', undefined)).toBeFalsy();
        });

        it('should validate channel ID correctly', () => {
            expect((gateway as any).isChannelIdValid('channel')).toBeTruthy();
            expect((gateway as any).isChannelIdValid('')).toBeFalsy();
            expect((gateway as any).isChannelIdValid(undefined)).toBeFalsy();
        });

        it('should validate session correctly', () => {
            expect((gateway as any).isSessionValid({ participants: [] })).toBeTruthy();
            expect((gateway as any).isSessionValid(undefined)).toBeFalsy();
        });

        it('should find player by socket ID', () => {
            const session = {
                participants: [
                    { ...mockParticipant, id: 'socket-1' } as SessionParticipant,
                    { ...mockParticipant, id: 'socket-2' } as SessionParticipant,
                ],
            };

            expect((gateway as any).findPlayerBySocketId(session, 'socket-1')).toEqual(expect.objectContaining({ id: 'socket-1' }));
            expect((gateway as any).findPlayerBySocketId(session, 'socket-3')).toBeUndefined();
        });

        it('should create abandonment event DTO', () => {
            const attributes = {
                channelId: testChannelId,
                playerId: testPlayerId,
                attributes: mockPlayerAttributes,
                hasAbandoned: true,
            };

            const dto = (gateway as any).createAbandonmentEventDto(attributes);

            expect(dto).toEqual({
                playerId: testPlayerId,
                channelId: testChannelId,
                attributes: mockPlayerAttributes,
                hasAbandoned: true,
            });
        });

        it('should handle error correctly', () => {
            const error = new Error('Test error');
            error.stack = 'Test stack trace';

            (gateway as any).handleError('Test message', error);

            expect(mockLogger.error).toHaveBeenCalledWith('Test message: Test error');
            expect(mockLogger.error).toHaveBeenCalledWith('Test stack trace');
        });

        it('should handle error with no stack trace', () => {
            (gateway as any).handleError('Test message', 'string error');

            expect(mockLogger.error).toHaveBeenCalledWith('Test message: Unknown error');
            expect(mockLogger.error).toHaveBeenCalledWith('No stack trace available');
        });
    });
});
