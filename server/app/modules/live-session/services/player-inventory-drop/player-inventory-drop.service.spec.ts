/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';

import { CombatEndedEvent, PlayerAbandonedEvent } from '@app/modules/live-session/events/event-payloads';
import { CombatEndReasonType, CombatEventType, PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/events.interfaces';
import { GameSession } from '@app/modules/live-session/interfaces/room-management.interfaces';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { PathAnalyzerService } from '@app/modules/live-session/services/path-analyzer/path-analyzer.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { BoardChangeOperation, WorldGridEventType } from '@common/dtos/board-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { PlayerInventoryDropService } from './player-inventory-drop.service';

fdescribe('PlayerInventoryDropService', () => {
    let service: PlayerInventoryDropService;
    let eventBus: EventBusService;
    let playerManager: PlayerManager;
    let sessionOrchestrator: LiveSessionOrchestrator;
    let pathAnalyzer: PathAnalyzerService;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockPosition = { row: 5, col: 5 };
    const mockSubscription = { unsubscribe: jest.fn() };

    // Mock player
    const mockPlayer: Partial<SessionParticipant> = {
        id: mockPlayerId,
        inventory: [ItemType.Potion, ItemType.Random],
        name: 'TestPlayer',
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 5,
            [Attribute.Attack]: 3,
            [Attribute.Defense]: 2,
        },
        maxAttributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 5,
            [Attribute.Attack]: 3,
            [Attribute.Defense]: 2,
        },
        avatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Health,
        position: { ...mockPosition },
        spawnPoint: { row: 5, col: 5 },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 3,
    };

    // Mock terrain
    const createMockTerrain = (): TerrainTile[][] => {
        const terrain: TerrainTile[][] = [];

        // eslint-disable-next-line @typescript-eslint/no-magic-numbers
        for (let i = 0; i < 10; i++) {
            const row: TerrainTile[] = [];
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            for (let j = 0; j < 10; j++) {
                // Create default floor tiles
                const tile: TerrainTile = {
                    type: TileType.Grass,
                    position: { row: i, col: j },
                };
                row.push(tile);
            }
            terrain.push(row);
        }

        // Add some walls and doors for testing
        terrain[7][7].type = TileType.Wall;
        terrain[8][8] = {
            type: TileType.Door,
            position: { row: 8, col: 8 },
            doorState: DoorState.Closed,
        };
        terrain[8][9] = {
            type: TileType.Door,
            position: { row: 8, col: 9 },
            doorState: DoorState.Open,
        };

        return terrain;
    };

    // Mock session
    const mockSession = {
        participants: [mockPlayer],
        worldMap: {
            objects: [] as WorldObject[],
            terrain: createMockTerrain(),
        },
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerInventoryDropService,
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        emit: jest.fn(),
                        unsubscribeAll: jest.fn(),
                    },
                },
                {
                    provide: PlayerManager,
                    useValue: {
                        getPlayer: jest.fn(),
                    },
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: PathAnalyzerService,
                    useValue: {
                        isOutOfBounds: jest.fn(),
                        isPositionOccupiedByPlayer: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<PlayerInventoryDropService>(PlayerInventoryDropService);
        eventBus = module.get<EventBusService>(EventBusService);
        playerManager = module.get<PlayerManager>(PlayerManager);
        sessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
        pathAnalyzer = module.get<PathAnalyzerService>(PathAnalyzerService);
    });

    describe('initialization', () => {
        it('should initialize event listeners on module init', () => {
            // Arrange
            const setupEventListenersSpy = jest.spyOn(service as any, 'setupEventListeners');

            // Act
            service.onModuleInit();

            // Assert
            expect(setupEventListenersSpy).toHaveBeenCalled();
        });

        it('should setup event listeners for player abandonment and combat ended events', () => {
            // Act
            (service as any).setupEventListeners();

            // Assert
            expect(eventBus.on).toHaveBeenCalledTimes(2);
            expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'player-inventory-drop-service');
            expect(eventBus.on).toHaveBeenCalledWith(CombatEventType.CombatEnded, expect.any(Function), 'player-inventory-drop-service');
        });

        it('should properly cleanup event listeners when module is destroyed', () => {
            // Arrange
            const mockSubscriptions = new Set<EventSubscription>();
            const mockSubscription1 = { unsubscribe: jest.fn() };
            const mockSubscription2 = { unsubscribe: jest.fn() };
            mockSubscriptions.add(mockSubscription1);
            mockSubscriptions.add(mockSubscription2);

            // Set private property for testing
            Object.defineProperty(service, 'eventSubscriptions', {
                value: mockSubscriptions,
                writable: true,
            });

            // Act
            service.onModuleDestroy();

            // Assert
            expect(mockSubscription1.unsubscribe).toHaveBeenCalled();
            expect(mockSubscription2.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-inventory-drop-service');
            expect(mockSubscriptions.size).toBe(0);
        });

        it('should call handlePlayerAbandoned when PlayerAbandoned event is triggered', () => {
            // Arrange
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const handlePlayerAbandonedSpy = jest.spyOn(service as any, 'handlePlayerAbandoned').mockImplementation(() => {});
            let eventHandler: (event: PlayerAbandonedEvent) => void;

            // eslint-disable-next-line no-unused-vars
            jest.spyOn(eventBus, 'on').mockImplementation((eventType, handler, _subscriberId) => {
                if (eventType === PlayerAbandonmentType.PlayerAbandoned) {
                    eventHandler = handler;
                }
                return mockSubscription;
            });

            // Setup event listeners
            (service as any).setupEventListeners();

            // Create a mock event
            const mockEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: false,
            };

            // Act - Simulate event being triggered
            eventHandler(mockEvent);

            // Assert
            expect(handlePlayerAbandonedSpy).toHaveBeenCalledWith(mockEvent);
        });

        it('should call handleCombatEnded when CombatEnded event is triggered', () => {
            // Arrange
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const handleCombatEndedSpy = jest.spyOn(service as any, 'handleCombatEnded').mockImplementation(() => {});
            let eventHandler: (event: CombatEndedEvent) => void;

            // eslint-disable-next-line no-unused-vars
            jest.spyOn(eventBus, 'on').mockImplementation((eventType, handler, _subscriberId) => {
                if (eventType === CombatEventType.CombatEnded) {
                    eventHandler = handler;
                }
                return mockSubscription;
            });

            // Setup event listeners
            (service as any).setupEventListeners();

            // Create a mock event
            const mockEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                endReason: CombatEndReasonType.PlayerVictory,
                loserId: mockPlayerId,
                winnerId: 'winner123',
                attackerId: 'attacker123',
                defenderId: mockPlayerId,
            };

            // Act - Simulate event being triggered
            eventHandler(mockEvent);

            // Assert
            expect(handleCombatEndedSpy).toHaveBeenCalledWith(mockEvent);
        });
    });

    describe('handlePlayerAbandoned', () => {
        it('should not drop inventory if player not found', () => {
            // Arrange
            const abandonedEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: false,
            };
            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(null);
            const dropInventorySpy = jest.spyOn(service as any, 'dropPlayerInventory');

            // Act
            (service as any).handlePlayerAbandoned(abandonedEvent);

            // Assert
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(dropInventorySpy).not.toHaveBeenCalled();
        });

        it('should not drop inventory if player inventory is empty', () => {
            // Arrange
            const abandonedEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: false,
            };
            const playerWithEmptyInventory = { ...mockPlayer, inventory: [] };
            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(playerWithEmptyInventory as any);
            const dropInventorySpy = jest.spyOn(service as any, 'dropPlayerInventory');

            // Act
            (service as any).handlePlayerAbandoned(abandonedEvent);

            // Assert
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(dropInventorySpy).not.toHaveBeenCalled();
        });

        it('should drop inventory when player with items abandons', () => {
            // Arrange
            const abandonedEvent: PlayerAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: true,
            };
            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(mockPlayer as any);
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const dropInventorySpy = jest.spyOn(service as any, 'dropPlayerInventory').mockImplementation(() => {});

            // Act
            (service as any).handlePlayerAbandoned(abandonedEvent);

            // Assert
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(dropInventorySpy).toHaveBeenCalledWith(mockChannelId, mockPlayer);
        });
    });

    describe('handleCombatEnded', () => {
        it('should not drop inventory if end reason is not player victory', () => {
            // Arrange
            const combatEndedEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                endReason: CombatEndReasonType.PlayerAbandonment,
                loserId: mockPlayerId,
                winnerId: 'player456',
                attackerId: 'player456',
                defenderId: mockPlayerId,
            };
            const dropInventorySpy = jest.spyOn(service as any, 'dropPlayerInventory');

            // Act
            (service as any).handleCombatEnded(combatEndedEvent);

            // Assert
            expect(dropInventorySpy).not.toHaveBeenCalled();
        });

        it('should not drop inventory if loser not found', () => {
            // Arrange
            const combatEndedEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                endReason: CombatEndReasonType.PlayerVictory,
                loserId: mockPlayerId,
                winnerId: 'player456',
                attackerId: 'player456',
                defenderId: mockPlayerId,
            };
            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(null);
            const dropInventorySpy = jest.spyOn(service as any, 'dropPlayerInventory');

            // Act
            (service as any).handleCombatEnded(combatEndedEvent);

            // Assert
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(dropInventorySpy).not.toHaveBeenCalled();
        });

        it('should not drop inventory if loser inventory is empty', () => {
            // Arrange
            const combatEndedEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                endReason: CombatEndReasonType.PlayerVictory,
                loserId: mockPlayerId,
                winnerId: 'player456',
                attackerId: 'player456',
                defenderId: mockPlayerId,
            };
            const playerWithEmptyInventory = { ...mockPlayer, inventory: [] };
            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(playerWithEmptyInventory as any);
            const dropInventorySpy = jest.spyOn(service as any, 'dropPlayerInventory');

            // Act
            (service as any).handleCombatEnded(combatEndedEvent);

            // Assert
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(dropInventorySpy).not.toHaveBeenCalled();
        });

        it('should drop inventory when loser has items after player victory', () => {
            // Arrange
            const combatEndedEvent: CombatEndedEvent = {
                type: CombatEventType.CombatEnded,
                channelId: mockChannelId,
                endReason: CombatEndReasonType.PlayerVictory,
                loserId: mockPlayerId,
                winnerId: 'player456',
                attackerId: 'player456',
                defenderId: mockPlayerId,
            };
            jest.spyOn(playerManager, 'getPlayer').mockReturnValue(mockPlayer as any);
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const dropInventorySpy = jest.spyOn(service as any, 'dropPlayerInventory').mockImplementation(() => {});

            // Act
            (service as any).handleCombatEnded(combatEndedEvent);

            // Assert
            expect(playerManager.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(dropInventorySpy).toHaveBeenCalledWith(mockChannelId, mockPlayer);
        });
    });

    describe('dropPlayerInventory', () => {
        it('should not drop items if session is not found', () => {
            // Arrange
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);
            const findValidPositionSpy = jest.spyOn(service as any, 'findValidPositionForItem');

            // Act
            (service as any).dropPlayerInventory(mockChannelId, mockPlayer as any);

            // Assert
            expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(findValidPositionSpy).not.toHaveBeenCalled();
        });

        it('should not drop items if player inventory is empty', () => {
            // Arrange
            const playerWithEmptyInventory = { ...mockPlayer, inventory: [] };
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession as any);
            const findValidPositionSpy = jest.spyOn(service as any, 'findValidPositionForItem');

            // Act
            (service as any).dropPlayerInventory(mockChannelId, playerWithEmptyInventory as any);

            // Assert
            expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(findValidPositionSpy).not.toHaveBeenCalled();
        });

        it('should drop items with valid positions', () => {
            // Arrange
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession as any);
            const validPosition = { row: 6, col: 6 };
            const findValidPositionSpy = jest.spyOn(service as any, 'findValidPositionForItem').mockReturnValue(validPosition);
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const addItemToWorldSpy = jest.spyOn(service as any, 'addItemToWorld').mockImplementation(() => {});

            // Act
            (service as any).dropPlayerInventory(mockChannelId, mockPlayer as any);

            // Assert
            expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(findValidPositionSpy).toHaveBeenCalledTimes(2); // For both items in the inventory
            expect(findValidPositionSpy).toHaveBeenCalledWith(mockPlayer.position, {
                terrain: mockSession.worldMap.terrain,
                objects: mockSession.worldMap.objects,
                participants: mockSession.participants,
            });
            expect(addItemToWorldSpy).toHaveBeenCalledTimes(2);
            expect(addItemToWorldSpy).toHaveBeenCalledWith(mockChannelId, ItemType.Potion, validPosition, mockPlayerId);
            expect(addItemToWorldSpy).toHaveBeenCalledWith(mockChannelId, ItemType.Random, validPosition, mockPlayerId);
            expect((mockPlayer as any).inventory).toEqual([]);
        });

        it('should not add item to world if no valid position found', () => {
            // Arrange
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSession as any);
            // The mock should return null but still be called for each item in the inventory
            const findValidPositionSpy = jest.spyOn(service as any, 'findValidPositionForItem').mockReturnValue(null);
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            const addItemToWorldSpy = jest.spyOn(service as any, 'addItemToWorld').mockImplementation(() => {});

            // Create a test player with a known inventory of 2 items
            const testPlayer = {
                ...mockPlayer,
                inventory: [ItemType.Potion, ItemType.Random],
                id: mockPlayerId,
            };

            // Act
            (service as any).dropPlayerInventory(mockChannelId, testPlayer as any);

            // Assert
            expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(findValidPositionSpy).toHaveBeenCalledTimes(2);
            expect(addItemToWorldSpy).not.toHaveBeenCalled();
            expect(testPlayer.inventory).toEqual([]);
        });
    });

    describe('findValidPositionForItem', () => {
        it('should return start position if it is valid', () => {
            // Arrange
            const startPos = { row: 1, col: 1 };
            const searchContext = {
                terrain: mockSession.worldMap.terrain,
                objects: [],
                participants: [],
            };
            const validationParams = { pos: startPos, context: searchContext };
            const isValidPositionSpy = jest.spyOn(service as any, 'isValidPositionForItem').mockReturnValue(true);

            // Act
            const result = (service as any).findValidPositionForItem(startPos, searchContext);

            // Assert
            expect(isValidPositionSpy).toHaveBeenCalledWith(validationParams);
            expect(result).toEqual(startPos);
        });

        it('should search for valid position in radius if start position is invalid', () => {
            // Arrange
            const startPos = { row: 1, col: 1 };
            const validPos = { row: 1, col: 2 };
            const searchContext = {
                terrain: mockSession.worldMap.terrain,
                objects: [],
                participants: [],
            };

            jest.spyOn(service as any, 'isValidPositionForItem').mockImplementation(
                jest.fn((params: any) => {
                    return params.pos.row === validPos.row && params.pos.col === validPos.col;
                }),
            );

            const getPositionsInRadiusSpy = jest.spyOn(service as any, 'getPositionsInRadius').mockReturnValue([validPos]);

            // Act
            const result = (service as any).findValidPositionForItem(startPos, searchContext);

            // Assert
            expect(getPositionsInRadiusSpy).toHaveBeenCalledWith(startPos, 1);
            expect(result).toEqual(validPos);
        });

        it('should increase search radius until valid position found', () => {
            // Arrange
            const startPos = { row: 1, col: 1 };
            const searchContext = {
                terrain: mockSession.worldMap.terrain,
                objects: [],
                participants: [],
            };

            // Mock no valid position in first radius, valid in second
            jest.spyOn(service as any, 'isValidPositionForItem').mockReturnValue(false);

            jest.spyOn(service as any, 'getPositionsInRadius')
                .mockImplementationOnce(() => [{ row: 1, col: 2 }])
                .mockImplementationOnce(() => [{ row: 2, col: 2 }]);

            // Only position in radius 2 is valid
            jest.spyOn(service as any, 'isValidPositionForItem').mockImplementation(
                jest.fn((params: any) => {
                    return params.pos.row === 2 && params.pos.col === 2;
                }),
            );

            // Act
            const result = (service as any).findValidPositionForItem(startPos, searchContext);

            // Assert
            expect(result).toEqual({ row: 2, col: 2 });
        });

        it('should return null when no valid position found within max radius', () => {
            // Arrange
            const startPos = { row: 1, col: 1 };
            const searchContext = {
                terrain: mockSession.worldMap.terrain,
                objects: [],
                participants: [],
            };

            // Mock that no position is valid
            jest.spyOn(service as any, 'isValidPositionForItem').mockReturnValue(false);

            // Mock empty array for simplicity
            jest.spyOn(service as any, 'getPositionsInRadius').mockReturnValue([]);

            // Act
            const result = (service as any).findValidPositionForItem(startPos, searchContext);

            // Assert
            expect(result).toBeNull();
        });
    });

    describe('isValidPositionForItem', () => {
        it('should return false when position is out of bounds', () => {
            // Arrange
            const position = { row: -1, col: 5 };
            const context = {
                terrain: mockSession.worldMap.terrain,
                objects: [],
                participants: [],
            };
            const params = { pos: position, context };

            // Mock isOutOfBounds to return true (out of bounds)
            jest.spyOn(pathAnalyzer, 'isOutOfBounds').mockReturnValue(true);

            // Act
            const result = (service as any).isValidPositionForItem(params);

            // Assert
            expect(pathAnalyzer.isOutOfBounds).toHaveBeenCalledWith(position, context.terrain);
            expect(result).toBe(false);
        });

        it('should return false if position has an item', () => {
            // Arrange
            const position = { row: 2, col: 2 };
            const objects = [{ position: { row: 2, col: 2 }, type: ItemType.Potion }];
            const context = {
                terrain: mockSession.worldMap.terrain,
                objects,
                participants: [],
            };
            const params = { pos: position, context };

            // Mock isOutOfBounds to return false (in bounds)
            jest.spyOn(pathAnalyzer, 'isOutOfBounds').mockReturnValue(false);

            // Act
            const result = (service as any).isValidPositionForItem(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if position is occupied by a player', () => {
            // Arrange
            const position = { row: 3, col: 3 };
            const participants = [
                {
                    id: 'player1',
                    position: { row: 3, col: 3 },
                } as SessionParticipant,
            ];
            const context = {
                terrain: mockSession.worldMap.terrain,
                objects: [],
                participants,
            };
            const params = { pos: position, context };

            // Mock isOutOfBounds to return false (in bounds)
            jest.spyOn(pathAnalyzer, 'isOutOfBounds').mockReturnValue(false);
            // Mock isPositionOccupiedByPlayer to return true (player at position)
            jest.spyOn(pathAnalyzer, 'isPositionOccupiedByPlayer').mockReturnValue(true);

            // Act
            const result = (service as any).isValidPositionForItem(params);

            // Assert
            expect(pathAnalyzer.isPositionOccupiedByPlayer).toHaveBeenCalledWith(position, participants);
            expect(result).toBe(false);
        });

        it('should return false for a wall tile', () => {
            // Arrange
            const wallPosition = { row: 7, col: 7 }; // This is a wall in our mock terrain
            const context = {
                terrain: mockSession.worldMap.terrain,
                objects: [],
                participants: [],
            };
            const params = { pos: wallPosition, context };

            // Mock isOutOfBounds to return false (in bounds)
            jest.spyOn(pathAnalyzer, 'isOutOfBounds').mockReturnValue(false);
            // Mock isPositionOccupiedByPlayer to return false (no player)
            jest.spyOn(pathAnalyzer, 'isPositionOccupiedByPlayer').mockReturnValue(false);

            // Mock isDoorAccessible (we'll handle its behavior in a separate test)
            jest.spyOn(service as any, 'isDoorAccessible').mockReturnValue(true);

            // Act
            const result = (service as any).isValidPositionForItem(params);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false if the door is not accessible', () => {
            // Arrange
            const position = { row: 5, col: 5 };
            const context = {
                terrain: mockSession.worldMap.terrain,
                objects: [],
                participants: [],
            };
            const params = { pos: position, context };

            // Mock isOutOfBounds to return false (in bounds)
            jest.spyOn(pathAnalyzer, 'isOutOfBounds').mockReturnValue(false);
            // Mock isPositionOccupiedByPlayer to return false (no player)
            jest.spyOn(pathAnalyzer, 'isPositionOccupiedByPlayer').mockReturnValue(false);
            // Mock isDoorAccessible to return false (door not accessible)
            jest.spyOn(service as any, 'isDoorAccessible').mockReturnValue(false);

            // Act
            const result = (service as any).isValidPositionForItem(params);

            // Assert
            expect(service['isDoorAccessible']).toHaveBeenCalledWith(position, context.terrain);
            expect(result).toBe(false);
        });

        it('should return true for a valid position', () => {
            // Arrange
            const position = { row: 3, col: 3 }; // Regular floor in our mock terrain
            const context = {
                terrain: mockSession.worldMap.terrain,
                objects: [],
                participants: [],
            };
            const params = { pos: position, context };

            // Mock isOutOfBounds to return false (in bounds)
            jest.spyOn(pathAnalyzer, 'isOutOfBounds').mockReturnValue(false);
            // Mock isPositionOccupiedByPlayer to return false (no player)
            jest.spyOn(pathAnalyzer, 'isPositionOccupiedByPlayer').mockReturnValue(false);
            // Mock isDoorAccessible to return true
            jest.spyOn(service as any, 'isDoorAccessible').mockReturnValue(true);

            // Act
            const result = (service as any).isValidPositionForItem(params);

            // Assert
            expect(result).toBe(true);
        });
    });

    describe('isDoorAccessible', () => {
        it('should return false for a closed door', () => {
            // Arrange
            const position = { row: 8, col: 8 }; // This is a closed door in our mock terrain
            const terrain = mockSession.worldMap.terrain;

            // Act
            const result = (service as any).isDoorAccessible(position, terrain);

            // Assert
            expect(result).toBe(false);
        });

        it('should return true for an open door', () => {
            // Arrange
            const position = { row: 8, col: 9 }; // This is an open door in our mock terrain
            const terrain = mockSession.worldMap.terrain;

            // Act
            const result = (service as any).isDoorAccessible(position, terrain);

            // Assert
            expect(result).toBe(true);
        });

        it('should return true for a non-door tile', () => {
            // Arrange
            const position = { row: 3, col: 3 }; // This is a normal floor tile in our mock terrain
            const terrain = mockSession.worldMap.terrain;

            // Act
            const result = (service as any).isDoorAccessible(position, terrain);

            // Assert
            expect(result).toBe(true);
        });
    });

    describe('getPositionsInRadius', () => {
        it('should return positions in correct order within radius 1', () => {
            // Arrange
            const center = { row: 5, col: 5 };
            const radius = 1;

            // Expected positions in order of distance (Manhattan distance)
            const expected = [
                { row: 4, col: 5 }, // top
                { row: 5, col: 4 }, // left
                { row: 5, col: 6 }, // right
                { row: 6, col: 5 }, // bottom
            ];

            // Act
            const result = (service as any).getPositionsInRadius(center, radius);

            // Assert
            expect(result).toEqual(expected);
        });

        it('should return positions in correct order within radius 2', () => {
            // Arrange
            const center = { row: 5, col: 5 };
            const radius = 2;

            // Act
            const result = (service as any).getPositionsInRadius(center, radius);

            // Assert
            // Should have positions with Manhattan distance ≤ 2
            expect(result.length).toBeGreaterThan(0);

            // Check that positions are sorted by Manhattan distance
            let previousDistance = 0;
            for (const position of result) {
                const distance = Math.abs(position.row - center.row) + Math.abs(position.col - center.col);
                expect(distance).toBeGreaterThanOrEqual(previousDistance);
                expect(distance).toBeLessThanOrEqual(radius);
                previousDistance = distance;
            }

            // Check that center is not included
            expect(result.some((position) => position.row === center.row && position.col === center.col)).toBe(false);
        });
    });

    describe('addItemToWorld', () => {
        it('should not add item if session is not found', () => {
            // Arrange
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(null);
            const emitSpy = jest.spyOn(eventBus, 'emit');

            // Act
            (service as any).addItemToWorld(mockChannelId, ItemType.Potion, mockPosition, mockPlayerId);

            // Assert
            expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(emitSpy).not.toHaveBeenCalled();
        });

        it('should add item to world and emit board changed event', () => {
            // Arrange
            const mockSessionData = {
                worldMap: {
                    objects: [],
                },
            };
            jest.spyOn(sessionOrchestrator, 'getSession').mockReturnValue(mockSessionData as any);
            const emitSpy = jest.spyOn(eventBus, 'emit');

            // Act
            (service as any).addItemToWorld(mockChannelId, ItemType.Potion, mockPosition, mockPlayerId);

            // Assert
            expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(mockSessionData.worldMap.objects.length).toBe(1);
            expect(mockSessionData.worldMap.objects[0]).toEqual({
                type: ItemType.Potion,
                position: mockPosition,
            });

            expect(emitSpy).toHaveBeenCalledWith(WorldGridEventType.BoardChanged, {
                type: WorldGridEventType.BoardChanged,
                channelId: mockChannelId,
                operationType: BoardChangeOperation.Added,
                targetElement: {
                    position: mockPosition,
                    itemType: ItemType.Potion,
                },
                playerId: mockPlayerId,
            });
        });
    });

    describe('createDropContext', () => {
        it('should create a drop context with the correct properties', () => {
            // Arrange
            const session = { ...mockSession } as GameSession;
            const player = { ...mockPlayer, id: 'player123', position: { row: 3, col: 4 } } as SessionParticipant;

            // Act
            const result = (service as any).createDropContext(session, player);

            // Assert
            expect(result).toEqual({
                terrain: session.worldMap.terrain,
                objects: session.worldMap.objects,
                participants: session.participants,
                startPosition: player.position,
                playerId: player.id,
            });
        });
    });
});
