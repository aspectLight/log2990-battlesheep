/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { JoinRoomData } from '@app/modules/live-session/interfaces/player-disconnect.interface';
import { CombatLifecycleService } from '@app/modules/live-session/services/combat-lifecycle/combat-lifecycle.service';
import { CombatOrchestratorService } from '@app/modules/live-session/services/combat-orchestrator/combat-orchestrator.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment/player-abandonment.service';
import { PlayerSocketEvent } from '@common/dtos/player-event.dto';
import { PlayerDisconnectGateway } from './player-disconnect.gateway';

describe('PlayerDisconnectGateway', () => {
    let gateway: PlayerDisconnectGateway;
    let playerAbandonmentService: PlayerAbandonmentService;
    let eventBus: EventBusService;
    let combatOrchestrator: CombatOrchestratorService;
    let combatLifecycleService: CombatLifecycleService;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockAttackerId = 'attacker123';
    const mockDefenderId = 'defender123';
    const mockSocketId = 'socket123';
    const mockSubscription = { unsubscribe: jest.fn() };
    const mockSocket = {
        id: mockSocketId,
        on: jest.fn(),
        join: jest.fn(),
        leave: jest.fn(),
    } as unknown as Socket;

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerDisconnectGateway,
                {
                    provide: PlayerAbandonmentService,
                    useValue: {
                        handlePlayerAbandonment: jest.fn(),
                        getAbandonedPlayer: jest.fn(),
                    },
                },
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        emit: jest.fn(),
                        unsubscribeAll: jest.fn(),
                    },
                },
                {
                    provide: CombatOrchestratorService,
                    useValue: {
                        getPlayerCombat: jest.fn(),
                    },
                },
                {
                    provide: CombatLifecycleService,
                    useValue: {
                        handlePlayerAbandonment: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<PlayerDisconnectGateway>(PlayerDisconnectGateway);
        playerAbandonmentService = module.get<PlayerAbandonmentService>(PlayerAbandonmentService);
        eventBus = module.get<EventBusService>(EventBusService);
        combatOrchestrator = module.get<CombatOrchestratorService>(CombatOrchestratorService);
        combatLifecycleService = module.get<CombatLifecycleService>(CombatLifecycleService);

        // Mock socket.io server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Set the private server property
        Object.defineProperty(gateway, 'server', { value: server });
    });

    describe('initialization and cleanup', () => {
        it('should subscribe to events on init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'player-disconnect-gateway');
        });

        it('should clean up event listeners on destroy', () => {
            // Arrange
            const mockEventSub = { unsubscribe: jest.fn() };

            // Set the private eventSubscriptions property
            Object.defineProperty(gateway, 'eventSubscriptions', { value: new Set([mockEventSub]) });

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventSub.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-disconnect-gateway');
        });
    });

    describe('handleConnection', () => {
        it('should set up client room handlers', () => {
            // Act
            gateway.handleConnection(mockSocket);

            // Assert
            expect(mockSocket.on).toHaveBeenCalledWith('joinRoom', expect.any(Function));
        });

        it('should handle joinRoom events correctly', () => {
            // Arrange
            const joinRoomData: JoinRoomData = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
            };

            let joinRoomCallback: (data: JoinRoomData) => void;

            // Properly mock the Socket.on method
            (mockSocket.on as jest.Mock).mockImplementation((event: string, callback: any) => {
                if (event === 'joinRoom') {
                    joinRoomCallback = callback;
                }
            });

            // Set the private playerRoomMap and socketPlayerMap properties
            const playerRoomMap = new Map<string, string>();
            const socketPlayerMap = new Map<string, string>();
            Object.defineProperty(gateway, 'playerRoomMap', { value: playerRoomMap });
            Object.defineProperty(gateway, 'socketPlayerMap', { value: socketPlayerMap });

            // Act
            gateway.handleConnection(mockSocket);
            joinRoomCallback(joinRoomData);

            // Assert
            expect(mockSocket.join).toHaveBeenCalledWith(mockChannelId);
            expect(socketPlayerMap.get(mockSocketId)).toBe(mockPlayerId);
            expect(playerRoomMap.get(mockPlayerId)).toBe(mockChannelId);
        });

        it('should not join room if player or channel ID is missing', () => {
            // Arrange
            const incompleteData = { channelId: mockChannelId }; // Missing playerId

            let joinRoomCallback: (data: any) => void;

            // Properly mock the Socket.on method
            (mockSocket.on as jest.Mock).mockImplementation((event: string, callback: any) => {
                if (event === 'joinRoom') {
                    joinRoomCallback = callback;
                }
            });

            // Set the private playerRoomMap and socketPlayerMap properties
            const playerRoomMap = new Map<string, string>();
            const socketPlayerMap = new Map<string, string>();
            Object.defineProperty(gateway, 'playerRoomMap', { value: playerRoomMap });
            Object.defineProperty(gateway, 'socketPlayerMap', { value: socketPlayerMap });

            // Act
            gateway.handleConnection(mockSocket);
            joinRoomCallback(incompleteData);

            // Assert
            expect(mockSocket.join).not.toHaveBeenCalled();
            expect(socketPlayerMap.size).toBe(0);
            expect(playerRoomMap.size).toBe(0);
        });
    });

    describe('handleDisconnect', () => {
        it('should process client disconnection and handle player abandonment', () => {
            // Arrange
            // Set up the maps with our test data
            const playerRoomMap = new Map<string, string>();
            const socketPlayerMap = new Map<string, string>();
            playerRoomMap.set(mockPlayerId, mockChannelId);
            socketPlayerMap.set(mockSocketId, mockPlayerId);

            Object.defineProperty(gateway, 'playerRoomMap', { value: playerRoomMap });
            Object.defineProperty(gateway, 'socketPlayerMap', { value: socketPlayerMap });

            // Act
            gateway.handleDisconnect(mockSocket);

            // Assert
            expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(socketPlayerMap.has(mockSocketId)).toBe(false);
            expect(playerRoomMap.has(mockPlayerId)).toBe(false);
        });

        it('should not process abandonment if player ID not found', () => {
            // Arrange
            // Set up empty maps
            const playerRoomMap = new Map<string, string>();
            const socketPlayerMap = new Map<string, string>();

            Object.defineProperty(gateway, 'playerRoomMap', { value: playerRoomMap });
            Object.defineProperty(gateway, 'socketPlayerMap', { value: socketPlayerMap });

            // Act
            gateway.handleDisconnect(mockSocket);

            // Assert
            expect(playerAbandonmentService.handlePlayerAbandonment).not.toHaveBeenCalled();
        });

        it('should not process abandonment if channel ID not found', () => {
            // Arrange
            // Set up the maps with only the socket-to-player mapping
            const playerRoomMap = new Map<string, string>();
            const socketPlayerMap = new Map<string, string>();
            socketPlayerMap.set(mockSocketId, mockPlayerId);

            Object.defineProperty(gateway, 'playerRoomMap', { value: playerRoomMap });
            Object.defineProperty(gateway, 'socketPlayerMap', { value: socketPlayerMap });

            // Act
            gateway.handleDisconnect(mockSocket);

            // Assert
            expect(playerAbandonmentService.handlePlayerAbandonment).not.toHaveBeenCalled();
            expect(socketPlayerMap.has(mockSocketId)).toBe(true); // Socket mapping should not be cleaned up
        });
    });

    describe('event handlers', () => {
        it('should handle PlayerAbandoned events and broadcast abandonment info', () => {
            // Arrange
            const mockEvent = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
                type: PlayerAbandonmentType.PlayerAbandoned,
                isCurrentTurnPlayer: false,
            };

            jest.spyOn(playerAbandonmentService, 'getAbandonedPlayer').mockReturnValue({ hasAbandoned: true } as any);
            jest.spyOn(combatOrchestrator, 'getPlayerCombat').mockReturnValue(null);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const eventHandler = onSpy.mock.calls[0][1];

            // Act
            eventHandler(mockEvent);

            // Assert
            expect(combatOrchestrator.getPlayerCombat).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(playerAbandonmentService.getAbandonedPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(PlayerSocketEvent.AbandonmentUpdated, {
                playerId: mockPlayerId,
                channelId: mockChannelId,
                hasAbandoned: true,
            });
        });

        it('should handle combat abandonment if player is in combat', () => {
            // Arrange
            const mockEvent = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
                type: PlayerAbandonmentType.PlayerAbandoned,
                isCurrentTurnPlayer: true,
            };

            const mockCombat = {
                attackerId: mockAttackerId,
                defenderId: mockDefenderId,
                channelId: mockChannelId,
                evasionAttemptsLeft: { [mockDefenderId]: 1 },
                combatTurn: {
                    currentAttackerId: mockAttackerId,
                    turnTimeRemaining: 30,
                    turnDuration: 30,
                },
            };

            jest.spyOn(combatOrchestrator, 'getPlayerCombat').mockReturnValue(mockCombat);
            jest.spyOn(playerAbandonmentService, 'getAbandonedPlayer').mockReturnValue({ hasAbandoned: true } as any);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const eventHandler = onSpy.mock.calls[0][1];

            // Act
            eventHandler(mockEvent);

            // Assert
            expect(combatOrchestrator.getPlayerCombat).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(combatLifecycleService.handlePlayerAbandonment).toHaveBeenCalledWith(mockChannelId, mockAttackerId, mockDefenderId, mockPlayerId);
        });

        it('should not broadcast if abandoned player not found', () => {
            // Arrange
            const mockEvent = {
                playerId: mockPlayerId,
                channelId: mockChannelId,
                type: PlayerAbandonmentType.PlayerAbandoned,
                isCurrentTurnPlayer: false,
            };

            jest.spyOn(combatOrchestrator, 'getPlayerCombat').mockReturnValue(null);
            jest.spyOn(playerAbandonmentService, 'getAbandonedPlayer').mockReturnValue(null);

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const eventHandler = onSpy.mock.calls[0][1];

            // Act
            eventHandler(mockEvent);

            // Assert
            expect(playerAbandonmentService.getAbandonedPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(server.to).not.toHaveBeenCalled();
        });
    });
});
