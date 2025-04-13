/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    GameplayActionPerformedEvent,
    GameSessionInitializedEvent,
    PlayerPositionUpdatedEvent,
} from '@app/modules/live-session/events/event-payloads';
import { GameplayActionEventType, GameStateEventType, PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { AvailableAction } from '@app/modules/live-session/interfaces/game-mechanics.interfaces';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { DoorActionService } from '@app/modules/live-session/services/door-action/door-action.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { GameplayActionTrackerService } from './gameplay-action-tracker.service';

describe('GameplayActionTrackerService', () => {
    let service: GameplayActionTrackerService;
    let eventBusMock: Partial<EventBusService>;
    let sessionOrchestratorMock: Partial<LiveSessionOrchestrator>;
    let doorActionServiceMock: Partial<DoorActionService>;

    const mockChannelId = 'test-channel';
    const mockPlayerId1 = 'player-1';
    const mockPlayerId2 = 'player-2';

    // Mock position data
    const player1Position: GridCoordinate = { row: 1, col: 1 };
    const player2Position: GridCoordinate = { row: 2, col: 2 };

    // Mock actions
    const mockDoorActions: AvailableAction[] = [
        {
            type: GameplayActionType.ToggleDoor,
            targetPosition: { row: 1, col: 2 },
        },
    ];

    const createMockSession = (): LiveSession => ({
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: mockPlayerId1,
        participants: [
            {
                id: mockPlayerId1,
                name: 'Player 1',
                position: player1Position,
                spawnPoint: { row: 0, col: 0 },
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Attack,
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
                hasAbandoned: false,
                combatsWon: 0,
                actionsPerRound: 1,
                inventory: [],
            },
            {
                id: mockPlayerId2,
                name: 'Player 2',
                position: player2Position,
                spawnPoint: { row: 2, col: 0 },
                avatar: Avatar.BlueArcher,
                attributeModifier: Attribute.Defense,
                attributes: {
                    [Attribute.Health]: 8,
                    [Attribute.Speed]: 6,
                    [Attribute.Attack]: 2,
                    [Attribute.Defense]: 4,
                },
                maxAttributes: {
                    [Attribute.Health]: 8,
                    [Attribute.Speed]: 6,
                    [Attribute.Attack]: 2,
                    [Attribute.Defense]: 4,
                },
                hasAbandoned: false,
                combatsWon: 0,
                actionsPerRound: 1,
                inventory: [],
            },
        ],
        state: {
            currentTurnPlayerId: mockPlayerId1,
            nextPlayerId: mockPlayerId2,
            turnTimeRemaining: 60,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        config: {
            numberOfPlayers: 2,
            size: GameSize.Medium,
        },
        worldMap: {
            size: GameSize.Medium,
            terrain: [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                    { position: { row: 0, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                    { position: { row: 1, col: 2 }, type: TileType.Door },
                ],
                [
                    { position: { row: 2, col: 0 }, type: TileType.Grass },
                    { position: { row: 2, col: 1 }, type: TileType.Grass },
                    { position: { row: 2, col: 2 }, type: TileType.Grass },
                ],
            ],
            objects: [],
        },
    });

    beforeEach(async () => {
        // Create mock for EventBusService
        eventBusMock = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        };

        // Create mock for SessionOrchestrator
        sessionOrchestratorMock = {
            getSession: jest.fn().mockImplementation(() => createMockSession()),
        };

        // Create mock for DoorActionService
        doorActionServiceMock = {
            getDoorActions: jest.fn().mockReturnValue(mockDoorActions),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameplayActionTrackerService,
                { provide: EventBusService, useValue: eventBusMock },
                { provide: LiveSessionOrchestrator, useValue: sessionOrchestratorMock },
                { provide: DoorActionService, useValue: doorActionServiceMock },
            ],
        }).compile();

        service = module.get<GameplayActionTrackerService>(GameplayActionTrackerService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('constructor', () => {
        it('should subscribe to events during initialization', () => {
            // Constructor is called in beforeEach - verify subscriptions
            expect(eventBusMock.on).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Function), 'gameplay-action-tracker-service');
            expect(eventBusMock.on).toHaveBeenCalledWith(
                GameStateEventType.GameSessionInitialized,
                expect.any(Function),
                'gameplay-action-tracker-service',
            );
            expect(eventBusMock.on).toHaveBeenCalledWith(
                GameplayActionEventType.ActionPerformed,
                expect.any(Function),
                'gameplay-action-tracker-service',
            );
        });
    });

    describe('onModuleDestroy', () => {
        it('should unsubscribe from all events', () => {
            // Act
            service.onModuleDestroy();

            // Assert
            expect(eventBusMock.unsubscribeAll).toHaveBeenCalledWith('gameplay-action-tracker-service');
        });
    });

    describe('playerHasAvailableActions', () => {
        it('should return true if there are available actions', () => {
            // Arrange
            jest.spyOn(service, 'getAvailableActionsForPlayer').mockReturnValue(mockDoorActions);

            // Act
            const result = service.playerHasAvailableActions(mockChannelId, mockPlayerId1);

            // Assert
            expect(result).toBe(true);
            expect(service.getAvailableActionsForPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId1);
        });

        it('should return false if there are no available actions', () => {
            // Arrange
            jest.spyOn(service, 'getAvailableActionsForPlayer').mockReturnValue([]);

            // Act
            const result = service.playerHasAvailableActions(mockChannelId, mockPlayerId1);

            // Assert
            expect(result).toBe(false);
            expect(service.getAvailableActionsForPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId1);
        });
    });

    describe('getAvailableActionsForPlayer', () => {
        it('should return available actions for the player', () => {
            // Act
            const result = service.getAvailableActionsForPlayer(mockChannelId, mockPlayerId1);

            // Assert - should include both attack and door actions
            expect(result.length).toBeGreaterThan(0);
            // Player 2 is at position (2,2) which is actually adjacent to player 1 at (1,1) in the 8-direction adjacency model
            expect(result).toContainEqual({
                type: GameplayActionType.AttackPlayer,
                targetPosition: { row: 2, col: 2 },
            });
            expect(result).toContainEqual({
                type: GameplayActionType.ToggleDoor,
                targetPosition: { row: 1, col: 2 },
            });
        });

        it('should return empty array if session does not exist', () => {
            // Arrange
            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValue(null);

            // Act
            const result = service.getAvailableActionsForPlayer(mockChannelId, mockPlayerId1);

            // Assert
            expect(result).toEqual([]);
        });

        it('should return empty array if player is not found', () => {
            // Act
            const result = service.getAvailableActionsForPlayer(mockChannelId, 'non-existent-player');

            // Assert
            expect(result).toEqual([]);
        });

        it('should return empty array if player has abandoned', () => {
            // Arrange
            const mockSessionWithAbandoned = createMockSession();
            mockSessionWithAbandoned.participants[0].hasAbandoned = true;
            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValue(mockSessionWithAbandoned);

            // Act
            const result = service.getAvailableActionsForPlayer(mockChannelId, mockPlayerId1);

            // Assert
            expect(result).toEqual([]);
        });

        it('should return attack actions for adjacent players', () => {
            // Arrange - modify player2's position to be adjacent to player1
            const mockSessionWithAdjacentPlayers = createMockSession();
            mockSessionWithAdjacentPlayers.participants[1].position = { row: 1, col: 2 }; // Adjacent to player1
            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValue(mockSessionWithAdjacentPlayers);

            // Act
            const result = service.getAvailableActionsForPlayer(mockChannelId, mockPlayerId1);

            // Assert
            // Should include both door and attack actions
            expect(result.length).toBeGreaterThan(mockDoorActions.length);
            // Should include an attack action
            expect(result).toContainEqual({
                type: GameplayActionType.AttackPlayer,
                targetPosition: { row: 1, col: 2 },
            });
        });
    });

    describe('Event Handlers', () => {
        beforeEach(() => {
            // Capture event handler functions from on() calls
            const calls = (eventBusMock.on as jest.Mock).mock.calls;

            // Find each event handler by event type
            for (const call of calls) {
                if (call[0] === PlayerEventType.PositionUpdated) {
                    service['handlePlayerPositionUpdated'] = call[1];
                } else if (call[0] === GameStateEventType.GameSessionInitialized) {
                    service['handleGameSessionInitialized'] = call[1];
                } else if (call[0] === GameplayActionEventType.ActionPerformed) {
                    service['handleActionPerformed'] = call[1];
                }
            }

            // Spy on processActionsForAllPlayers
            jest.spyOn(service as any, 'processActionsForAllPlayers').mockResolvedValue(undefined);
        });

        it('should handle player position updates', async () => {
            // Arrange
            const event: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: mockChannelId,
                playerId: mockPlayerId1,
                positionUpdate: { row: 2, col: 2 },
                updateType: PositionUpdateType.Movement,
            };

            // Act
            await service['handlePlayerPositionUpdated'](event);

            // Assert
            expect(service['processActionsForAllPlayers']).toHaveBeenCalledWith(mockChannelId);
        });

        it('should handle game session initialized', async () => {
            // Arrange
            const event: GameSessionInitializedEvent = {
                type: GameStateEventType.GameSessionInitialized,
                channelId: mockChannelId,
            };

            // Act
            await service['handleGameSessionInitialized'](event);

            // Assert
            expect(service['processActionsForAllPlayers']).toHaveBeenCalledWith(mockChannelId);
        });

        it('should handle action performed', async () => {
            // Arrange
            const event: GameplayActionPerformedEvent = {
                type: GameplayActionEventType.ActionPerformed,
                channelId: mockChannelId,
            };

            // Act
            await service['handleActionPerformed'](event);

            // Assert
            expect(service['processActionsForAllPlayers']).toHaveBeenCalledWith(mockChannelId);
        });
    });

    describe('processActionsForAllPlayers', () => {
        beforeEach(() => {
            // Spy on processActionsForPlayer
            jest.spyOn(service as any, 'processActionsForPlayer').mockResolvedValue(undefined);
        });

        it('should process actions for all active players', async () => {
            // Act
            await (service as any).processActionsForAllPlayers(mockChannelId);

            // Assert
            expect(service['processActionsForPlayer']).toHaveBeenCalledWith(mockChannelId, mockPlayerId1);
            expect(service['processActionsForPlayer']).toHaveBeenCalledWith(mockChannelId, mockPlayerId2);
            expect(service['processActionsForPlayer']).toHaveBeenCalledTimes(2);
        });

        it('should do nothing if session does not exist', async () => {
            // Arrange
            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValue(null);

            // Act
            await (service as any).processActionsForAllPlayers(mockChannelId);

            // Assert
            expect(service['processActionsForPlayer']).not.toHaveBeenCalled();
        });

        it('should skip abandoned players', async () => {
            // Arrange
            const mockSessionWithAbandoned = createMockSession();
            mockSessionWithAbandoned.participants[1].hasAbandoned = true;
            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValue(mockSessionWithAbandoned);

            // Act
            await (service as any).processActionsForAllPlayers(mockChannelId);

            // Assert
            expect(service['processActionsForPlayer']).toHaveBeenCalledWith(mockChannelId, mockPlayerId1);
            expect(service['processActionsForPlayer']).not.toHaveBeenCalledWith(mockChannelId, mockPlayerId2);
            expect(service['processActionsForPlayer']).toHaveBeenCalledTimes(1);
        });
    });

    describe('processActionsForPlayer', () => {
        beforeEach(() => {
            // Spy on calculateAvailableActions
            jest.spyOn(service as any, 'calculateAvailableActions').mockReturnValue(mockDoorActions);
            // Spy on emitAvailableActions
            // eslint-disable-next-line @typescript-eslint/no-empty-function
            jest.spyOn(service as any, 'emitAvailableActions').mockImplementation(() => {});
        });

        it('should calculate and emit available actions for player', async () => {
            // Act
            await (service as any).processActionsForPlayer(mockChannelId, mockPlayerId1);

            // Assert
            expect(service['calculateAvailableActions']).toHaveBeenCalledWith(
                mockChannelId,
                expect.any(Object), // Player object
                expect.any(Array), // All players array
            );
            expect(service['emitAvailableActions']).toHaveBeenCalledWith(mockChannelId, mockPlayerId1, mockDoorActions);
        });

        it('should do nothing if session does not exist', async () => {
            // Arrange
            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValue(null);

            // Act
            await (service as any).processActionsForPlayer(mockChannelId, mockPlayerId1);

            // Assert
            expect(service['calculateAvailableActions']).not.toHaveBeenCalled();
            expect(service['emitAvailableActions']).not.toHaveBeenCalled();
        });

        it('should do nothing if player is not found', async () => {
            // Act
            await (service as any).processActionsForPlayer(mockChannelId, 'non-existent-player');

            // Assert
            expect(service['calculateAvailableActions']).not.toHaveBeenCalled();
            expect(service['emitAvailableActions']).not.toHaveBeenCalled();
        });

        it('should do nothing if player has abandoned', async () => {
            // Arrange
            const mockSessionWithAbandoned = createMockSession();
            mockSessionWithAbandoned.participants[0].hasAbandoned = true;
            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValue(mockSessionWithAbandoned);

            // Act
            await (service as any).processActionsForPlayer(mockChannelId, mockPlayerId1);

            // Assert
            expect(service['calculateAvailableActions']).not.toHaveBeenCalled();
            expect(service['emitAvailableActions']).not.toHaveBeenCalled();
        });
    });

    describe('calculateAvailableActions', () => {
        it('should combine attack and door actions', () => {
            // Arrange
            const session = createMockSession();
            const player = session.participants[0];
            const allPlayers = session.participants;

            // Spy on getAttackActions and getAdjacentPositions
            jest.spyOn(service as any, 'getAdjacentPositions').mockReturnValue([
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
                { row: 1, col: 0 },
                { row: 1, col: 2 },
                { row: 2, col: 0 },
                { row: 2, col: 1 },
                { row: 2, col: 2 },
            ]);

            jest.spyOn(service as any, 'getAttackActions').mockReturnValue([
                {
                    type: GameplayActionType.AttackPlayer,
                    targetPosition: { row: 2, col: 2 },
                },
            ]);

            // Act
            const result = (service as any).calculateAvailableActions(mockChannelId, player, allPlayers);

            // Assert
            expect(result.length).toBe(2); // 1 door action + 1 attack action
            expect(result).toContainEqual({
                type: GameplayActionType.ToggleDoor,
                targetPosition: { row: 1, col: 2 },
            });
            expect(result).toContainEqual({
                type: GameplayActionType.AttackPlayer,
                targetPosition: { row: 2, col: 2 },
            });
        });

        it('should return an empty array if session does not exist', () => {
            // Arrange
            (sessionOrchestratorMock.getSession as jest.Mock).mockReturnValue(null);
            const session = createMockSession();
            const player = session.participants[0];
            const allPlayers = session.participants;

            // Act
            const result = (service as any).calculateAvailableActions(mockChannelId, player, allPlayers);

            // Assert
            expect(result).toEqual([]);
        });
    });

    describe('getAdjacentPositions', () => {
        it('should return all 8 adjacent positions', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 1 };

            // Act
            const result = (service as any).getAdjacentPositions(position);

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(result.length).toBe(8);
            expect(result).toEqual(
                expect.arrayContaining([
                    { row: 0, col: 0 },
                    { row: 0, col: 1 },
                    { row: 0, col: 2 },
                    { row: 1, col: 0 },
                    /* center */ { row: 1, col: 2 },
                    { row: 2, col: 0 },
                    { row: 2, col: 1 },
                    { row: 2, col: 2 },
                ]),
            );
        });
    });

    describe('getAttackActions', () => {
        it('should return attack actions for adjacent players', () => {
            // Arrange
            const adjacentPositions = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
                { row: 1, col: 0 },
                /* center */ { row: 1, col: 2 },
                { row: 2, col: 0 },
                { row: 2, col: 1 },
                { row: 2, col: 2 },
            ];

            const session = createMockSession();
            const currentPlayer = session.participants[0];

            // Move player2 to an adjacent position
            session.participants[1].position = { row: 1, col: 2 };
            const allPlayers = session.participants;

            // Act
            const result = (service as any).getAttackActions(adjacentPositions, currentPlayer, allPlayers);

            // Assert
            expect(result.length).toBe(1);
            expect(result[0]).toEqual({
                type: GameplayActionType.AttackPlayer,
                targetPosition: { row: 1, col: 2 },
            });
        });

        it('should not return attack actions for non-adjacent players', () => {
            // Arrange
            const adjacentPositions = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
                { row: 1, col: 0 },
                /* center */ { row: 1, col: 2 },
                { row: 2, col: 0 },
                { row: 2, col: 1 }, // Deliberately remove the (2,2) position to make it non-adjacent
            ];

            const session = createMockSession();
            const currentPlayer = session.participants[0];

            // Player2 is not adjacent (at row: 2, col: 2)
            const allPlayers = session.participants;

            // Act
            const result = (service as any).getAttackActions(adjacentPositions, currentPlayer, allPlayers);

            // Assert
            expect(result.length).toBe(0);
        });

        it('should filter out abandoned players', () => {
            // Arrange
            const adjacentPositions = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
                { row: 1, col: 0 },
                /* center */ { row: 1, col: 2 },
                { row: 2, col: 0 },
                { row: 2, col: 1 },
                { row: 2, col: 2 },
            ];

            const session = createMockSession();
            const currentPlayer = session.participants[0];

            // Move player2 to an adjacent position but mark as abandoned
            session.participants[1].position = { row: 1, col: 2 };
            session.participants[1].hasAbandoned = true;
            const allPlayers = session.participants;

            // Act
            const result = (service as any).getAttackActions(adjacentPositions, currentPlayer, allPlayers);

            // Assert
            expect(result.length).toBe(0);
        });
    });

    describe('isPositionAdjacent', () => {
        it('should return true for adjacent positions', () => {
            // Arrange
            const position: GridCoordinate = { row: 1, col: 2 };
            const adjacentPositions = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
                { row: 1, col: 0 },
                /* center */ { row: 1, col: 2 },
                { row: 2, col: 0 },
                { row: 2, col: 1 },
                { row: 2, col: 2 },
            ];

            // Act
            const result = (service as any).isPositionAdjacent(position, adjacentPositions);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false for non-adjacent positions', () => {
            // Arrange
            const position: GridCoordinate = { row: 3, col: 3 };
            const adjacentPositions = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
                { row: 1, col: 0 },
                /* center */ { row: 1, col: 2 },
                { row: 2, col: 0 },
                { row: 2, col: 1 },
                { row: 2, col: 2 },
            ];

            // Act
            const result = (service as any).isPositionAdjacent(position, adjacentPositions);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('emitAvailableActions', () => {
        it('should emit an event with available actions', () => {
            // Arrange
            const actions: AvailableAction[] = [
                {
                    type: GameplayActionType.ToggleDoor,
                    targetPosition: { row: 1, col: 2 },
                },
            ];

            // Act
            (service as any).emitAvailableActions(mockChannelId, mockPlayerId1, actions);

            // Assert
            expect(eventBusMock.emit).toHaveBeenCalledWith(GameplayActionEventType.AvailableActionsUpdated, {
                channelId: mockChannelId,
                playerId: mockPlayerId1,
                actions,
            });
        });
    });

    // Admin/test smoke test
    describe('admin/test', () => {
        it('should track available actions for players', () => {
            // Act
            const hasActions = service.playerHasAvailableActions(mockChannelId, mockPlayerId1);
            const actions = service.getAvailableActionsForPlayer(mockChannelId, mockPlayerId1);

            // Assert
            expect(hasActions).toBeTruthy();
            expect(actions.length).toBeGreaterThan(0);
            // We expect to find actions including the door action
            expect(actions).toEqual(
                expect.arrayContaining([
                    {
                        type: GameplayActionType.ToggleDoor,
                        targetPosition: { row: 1, col: 2 },
                    },
                ]),
            );
        });
    });
});
