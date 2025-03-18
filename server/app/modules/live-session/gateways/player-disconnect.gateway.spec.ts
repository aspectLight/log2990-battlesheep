import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { PlayerDisconnectGateway } from './player-disconnect.gateway';

describe('PlayerDisconnectGateway', () => {
    let gateway: PlayerDisconnectGateway;
    let eventBusMock: Partial<EventBusService>;
    let liveSessionOrchestratorMock: Partial<LiveSessionOrchestrator>;
    let playerAbandonmentServiceMock: Partial<PlayerAbandonmentService>;
    let serverMock: Partial<Server>;
    let loggerMock: Partial<Logger>;

    const mockSocketId = 'mock-socket-id';
    const mockPlayerId = 'mock-player-id';
    const mockChannelId = 'mock-channel-id';

    beforeEach(async () => {
        eventBusMock = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            emit: jest.fn(),
        };

        liveSessionOrchestratorMock = {
            getSession: jest.fn(),
        };

        playerAbandonmentServiceMock = {
            handlePlayerAbandonment: jest.fn(),
            isPlayerAbandoned: jest.fn(),
            getAbandonedPlayer: jest.fn(),
        };

        serverMock = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        };

        loggerMock = {
            log: jest.fn(),
            debug: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerDisconnectGateway,
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: liveSessionOrchestratorMock,
                },
                {
                    provide: PlayerAbandonmentService,
                    useValue: playerAbandonmentServiceMock,
                },
            ],
        }).compile();

        gateway = module.get<PlayerDisconnectGateway>(PlayerDisconnectGateway);
        (gateway as any).server = serverMock;
        (gateway as any).logger = loggerMock;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('afterInit', () => {
        it('should log initialization message', () => {
            gateway.afterInit();
            expect(loggerMock.log).toHaveBeenCalledWith('Player Disconnect Gateway initialized');
        });
    });

    describe('handleConnection', () => {
        it('should log client connection and set up room handlers', () => {
            const mockSocket = {
                id: mockSocketId,
                on: jest.fn(),
            };

            gateway.handleConnection(mockSocket as unknown as Socket);

            expect(loggerMock.log).toHaveBeenCalledWith(`Client ${mockSocketId} connected to player disconnect gateway`);
            expect(mockSocket.on).toHaveBeenCalledWith('joinRoom', expect.any(Function));
        });

        it('should handle errors during connection', () => {
            const mockSocket = {
                id: mockSocketId,
                on: jest.fn().mockImplementation(() => {
                    throw new Error('Test error');
                }),
            };

            gateway.handleConnection(mockSocket as unknown as Socket);

            expect(loggerMock.error).toHaveBeenCalled();
        });
    });

    describe('handleDisconnect', () => {
        it('should log client disconnection and process disconnect', () => {
            // Setup the client mappings
            (gateway as any).socketPlayerMap.set(mockSocketId, mockPlayerId);
            (gateway as any).playerRoomMap.set(mockPlayerId, mockChannelId);

            playerAbandonmentServiceMock.handlePlayerAbandonment = jest.fn().mockReturnValue(true);

            const mockSocket = {
                id: mockSocketId,
            };

            gateway.handleDisconnect(mockSocket as unknown as Socket);

            expect(loggerMock.log).toHaveBeenCalledWith(`Client ${mockSocketId} disconnected from player disconnect gateway`);
            expect(playerAbandonmentServiceMock.handlePlayerAbandonment).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
        });

        it('should handle unmapped client disconnect', () => {
            // Clear any mappings
            (gateway as any).socketPlayerMap.clear();

            jest.spyOn(gateway as any, 'tryFindAndAbandonPlayerFromActiveSessions').mockImplementation();

            const mockSocket = {
                id: mockSocketId,
            };

            gateway.handleDisconnect(mockSocket as unknown as Socket);

            expect(loggerMock.debug).toHaveBeenCalled();
            expect(gateway['tryFindAndAbandonPlayerFromActiveSessions']).toHaveBeenCalledWith(mockSocketId);
        });
    });

    describe('onModuleInit', () => {
        it('should set up event listeners', () => {
            (gateway as any).setupEventListeners = jest.fn();

            gateway.onModuleInit();

            expect(gateway['setupEventListeners']).toHaveBeenCalled();
            expect(loggerMock.log).toHaveBeenCalledWith('Player disconnect event listeners set up');
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up event listeners', () => {
            (gateway as any).cleanupEventListeners = jest.fn();

            gateway.onModuleDestroy();

            expect(gateway['cleanupEventListeners']).toHaveBeenCalled();
            expect(loggerMock.log).toHaveBeenCalledWith('Player disconnect gateway cleaned up');
        });
    });

    describe('handlePlayerAbandonedEvent', () => {
        it('should process abandonment and broadcast attributes', () => {
            const mockEvent = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
            };

            const mockPlayer = {
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Speed]: 5,
                    [Attribute.Attack]: 3,
                    [Attribute.Defense]: 2,
                },
                hasAbandoned: true,
            };

            playerAbandonmentServiceMock.getAbandonedPlayer = jest.fn().mockReturnValue(mockPlayer);
            (gateway as any).broadcastAbandonmentAttributes = jest.fn();

            (gateway as any).handlePlayerAbandonedEvent(mockEvent);

            expect(playerAbandonmentServiceMock.getAbandonedPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(gateway['broadcastAbandonmentAttributes']).toHaveBeenCalled();
        });
    });
});
