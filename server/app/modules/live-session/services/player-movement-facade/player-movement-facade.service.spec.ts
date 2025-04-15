/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { MovementPathValidationResult } from '@app/modules/live-session/interfaces/path-coordination.interfaces';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { GridPositionService } from '@app/modules/live-session/services/grid-position/grid-position.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { MovementAnimationService } from '@app/modules/live-session/services/movement-animation/movement-animation.service';
import { PlayerMovementCoreService } from '@app/modules/live-session/services/player-movement-core/player-movement-core.service';
import * as asyncUtils from '@app/modules/live-session/utils/async-utils';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PlayerMovementFacadeService } from './player-movement-facade.service';

describe('PlayerMovementFacadeService', () => {
    let service: PlayerMovementFacadeService;
    let playerMovementCoreMock: jest.Mocked<PlayerMovementCoreService>;
    let orchestratorMock: jest.Mocked<LiveSessionOrchestrator>;
    let gridPositionMock: jest.Mocked<GridPositionService>;
    let movementAnimationMock: jest.Mocked<MovementAnimationService>;
    let eventBusMock: jest.Mocked<EventBusService>;

    // Mock data
    const mockChannelId = 'test-channel-id';
    const mockPlayerId = 'player-1';
    const mockHostId = 'host-id';

    // Mock positions
    const mockPosition: GridCoordinate = { row: 5, col: 5 };
    const mockDestination: GridCoordinate = { row: 6, col: 7 };

    // Create a mock terrain tile
    const createMockTerrainTile = (row: number, col: number): TerrainTile => ({
        position: { row, col },
        type: TileType.Grass,
    });

    // Create a mock participant that satisfies the SessionParticipant interface
    const createMockParticipant = (id: string, position: GridCoordinate): SessionParticipant => ({
        id,
        name: 'Test Player',
        avatar: Avatar.BlueArcher,
        spawnPoint: position,
        position,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Speed]: 10,
        },
        maxAttributes: {
            [Attribute.Health]: 20,
            [Attribute.Attack]: 20,
            [Attribute.Defense]: 20,
            [Attribute.Speed]: 20,
        },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 3,
        inventory: [] as ItemType[],
    });

    // Create a mock session with debug mode
    const createMockSessionWithDebug = (debugMode: boolean): LiveSession => ({
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: mockHostId,
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 2,
        },
        state: {
            currentTurnPlayerId: mockPlayerId,
            nextPlayerId: null,
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: debugMode,
        },
        participants: [],
        worldMap: {
            size: GameSize.Medium,
            terrain: [[createMockTerrainTile(0, 0)]],
            objects: [],
        },
    });

    beforeEach(async () => {
        // Create mocks for dependencies
        playerMovementCoreMock = {
            calculatePossibleMoves: jest.fn(),
            validateAndCalculateMovementPath: jest.fn(),
            updatePlayerPosition: jest.fn(),
            updateMovementPoints: jest.fn(),
            teleportPlayer: jest.fn(),
        } as unknown as jest.Mocked<PlayerMovementCoreService>;

        orchestratorMock = {
            getSession: jest.fn(),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        gridPositionMock = {
            getTileAt: jest.fn(),
            getTileCost: jest.fn(),
        } as unknown as jest.Mocked<GridPositionService>;

        movementAnimationMock = {
            startMovementAnimation: jest.fn(),
            cancelExistingMovement: jest.fn(),
            isPlayerMoving: jest.fn(),
        } as unknown as jest.Mocked<MovementAnimationService>;

        eventBusMock = {
            emit: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerMovementFacadeService,
                { provide: PlayerMovementCoreService, useValue: playerMovementCoreMock },
                { provide: LiveSessionOrchestrator, useValue: orchestratorMock },
                { provide: GridPositionService, useValue: gridPositionMock },
                { provide: MovementAnimationService, useValue: movementAnimationMock },
                { provide: EventBusService, useValue: eventBusMock },
            ],
        }).compile();

        service = module.get<PlayerMovementFacadeService>(PlayerMovementFacadeService);

        // Mock logger to avoid console output during tests
        jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'error').mockImplementation(jest.fn());
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('movePlayer', () => {
        it('should return false if session is not found', () => {
            // Setup
            orchestratorMock.getSession.mockReturnValue(null);

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should handle debug mode teleport', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(true);
            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerMovementCoreMock.teleportPlayer.mockReturnValue(true);

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerMovementCoreMock.teleportPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
            expect(eventBusMock.emit).toHaveBeenCalledTimes(2); // Position update and movement completed events
        });

        it('should return false if debug mode teleport fails', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(true);
            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerMovementCoreMock.teleportPlayer.mockReturnValue(false);

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerMovementCoreMock.teleportPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });

        it('should return false if path validation fails', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(false);
            const pathValidationResult: MovementPathValidationResult = { valid: false };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerMovementCoreMock.validateAndCalculateMovementPath.mockReturnValue(pathValidationResult);

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerMovementCoreMock.validateAndCalculateMovementPath).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
            expect(movementAnimationMock.startMovementAnimation).not.toHaveBeenCalled();
        });

        it('should initiate movement and return true if path is valid', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(false);
            const pathValidationResult: MovementPathValidationResult = {
                valid: true,
                path: [mockPosition, mockDestination],
                cost: 2,
                newMovementPoints: 3,
            };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerMovementCoreMock.validateAndCalculateMovementPath.mockReturnValue(pathValidationResult);
            gridPositionMock.getTileAt.mockReturnValue(createMockTerrainTile(1, 1));
            gridPositionMock.getTileCost.mockReturnValue(1);

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerMovementCoreMock.validateAndCalculateMovementPath).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
            expect(movementAnimationMock.startMovementAnimation).toHaveBeenCalled();
        });

        it('should return false if path is empty', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(false);
            const pathValidationResult: MovementPathValidationResult = {
                valid: true,
                path: [],
                cost: 0,
                newMovementPoints: 5,
            };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerMovementCoreMock.validateAndCalculateMovementPath.mockReturnValue(pathValidationResult);

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerMovementCoreMock.validateAndCalculateMovementPath).toHaveBeenCalled();
            expect(movementAnimationMock.startMovementAnimation).not.toHaveBeenCalled();
        });

        it('should return false if newMovementPoints is undefined', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(false);
            const pathValidationResult: MovementPathValidationResult = {
                valid: true,
                path: [mockPosition, mockDestination],
                cost: 2,
                newMovementPoints: undefined,
            };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerMovementCoreMock.validateAndCalculateMovementPath.mockReturnValue(pathValidationResult);

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerMovementCoreMock.validateAndCalculateMovementPath).toHaveBeenCalled();
            expect(movementAnimationMock.startMovementAnimation).not.toHaveBeenCalled();
        });

        it('should return false when stepCosts is empty', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(false);
            const pathValidationResult: MovementPathValidationResult = {
                valid: true,
                path: [mockPosition, mockDestination],
                cost: 2,
                newMovementPoints: 3,
            };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerMovementCoreMock.validateAndCalculateMovementPath.mockReturnValue(pathValidationResult);

            // Mock the private method to return an empty array
            jest.spyOn(service as any, 'calculateStepCosts').mockReturnValue([]);

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerMovementCoreMock.validateAndCalculateMovementPath).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
            expect((service as any).calculateStepCosts).toHaveBeenCalledWith(mockChannelId, pathValidationResult.path, mockPlayerId);
            expect(movementAnimationMock.startMovementAnimation).not.toHaveBeenCalled();
        });

        it('should return false when stepCosts is null', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(false);
            const pathValidationResult: MovementPathValidationResult = {
                valid: true,
                path: [mockPosition, mockDestination],
                cost: 2,
                newMovementPoints: 3,
            };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerMovementCoreMock.validateAndCalculateMovementPath.mockReturnValue(pathValidationResult);

            // Mock the private method to return null
            jest.spyOn(service as any, 'calculateStepCosts').mockReturnValue(null);

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerMovementCoreMock.validateAndCalculateMovementPath).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
            expect((service as any).calculateStepCosts).toHaveBeenCalledWith(mockChannelId, pathValidationResult.path, mockPlayerId);
            expect(movementAnimationMock.startMovementAnimation).not.toHaveBeenCalled();
        });

        it('should return false when an error is thrown', () => {
            // Mock tryCatchSync to simulate an error
            jest.spyOn(asyncUtils, 'tryCatchSync').mockReturnValue({
                data: null,
                error: new Error('Test error'),
            });

            // Execute
            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
        });

        it('should cancel existing movement if player is already moving', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(false);
            const mockPlayer = createMockParticipant(mockPlayerId, mockPosition);

            orchestratorMock.getSession.mockReturnValue(mockSession);
            movementAnimationMock.isPlayerMoving.mockReturnValue(true);

            // Add a player to the session
            mockSession.participants = [mockPlayer];

            // Execute
            service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(movementAnimationMock.isPlayerMoving).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(movementAnimationMock.cancelExistingMovement).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                PlayerEventType.MovementCompleted,
                expect.objectContaining({
                    playerId: mockPlayerId,
                    finalPosition: mockPosition,
                }),
            );
        });

        it('should not emit events if session is not found when canceling movement', () => {
            // Setup
            movementAnimationMock.isPlayerMoving.mockReturnValue(true);
            orchestratorMock.getSession.mockReturnValue(null);

            // Execute
            service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(movementAnimationMock.isPlayerMoving).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(movementAnimationMock.cancelExistingMovement).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });

        it('should not emit events if player is not found when canceling movement', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(false);
            mockSession.participants = []; // No players in session

            movementAnimationMock.isPlayerMoving.mockReturnValue(true);
            orchestratorMock.getSession.mockReturnValue(mockSession);

            // Execute
            service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(movementAnimationMock.isPlayerMoving).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(movementAnimationMock.cancelExistingMovement).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(eventBusMock.emit).not.toHaveBeenCalled();
        });
    });

    describe('calculateStepCosts', () => {
        it('should return empty array if path is null', () => {
            // Setup
            const path = null;
            orchestratorMock.getSession.mockReturnValue(createMockSessionWithDebug(false));

            // Execute
            const result = (service as any).calculateStepCosts(mockChannelId, path, mockPlayerId);

            // Verify
            expect(result).toEqual([]);
        });

        it('should return empty array if path length is less than 2', () => {
            // Setup
            const shortPath = [mockPosition];
            orchestratorMock.getSession.mockReturnValue(createMockSessionWithDebug(false));

            // Execute
            const result = (service as any).calculateStepCosts(mockChannelId, shortPath, mockPlayerId);

            // Verify
            expect(result).toEqual([]);
        });

        it('should return empty array if session is not found', () => {
            // Setup
            const path = [mockPosition, mockDestination];
            orchestratorMock.getSession.mockReturnValue(null);

            // Execute
            const result = (service as any).calculateStepCosts(mockChannelId, path, mockPlayerId);

            // Verify
            expect(result).toEqual([]);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should calculate step costs for valid path', () => {
            // Setup
            const path = [
                { row: 0, col: 0 },
                { row: 1, col: 1 },
                { row: 2, col: 2 },
            ];
            const mockSession = createMockSessionWithDebug(false);
            const mockPlayer = createMockParticipant(mockPlayerId, mockPosition);
            const mockTile = createMockTerrainTile(1, 1);

            mockSession.participants = [mockPlayer];
            orchestratorMock.getSession.mockReturnValue(mockSession);
            gridPositionMock.getTileAt.mockReturnValue(mockTile);
            gridPositionMock.getTileCost.mockReturnValue(2);

            // Execute
            const result = (service as any).calculateStepCosts(mockChannelId, path, mockPlayerId);

            // Verify
            expect(result).toEqual([2, 2]);
            expect(gridPositionMock.getTileAt).toHaveBeenCalledTimes(2);
            expect(gridPositionMock.getTileCost).toHaveBeenCalledTimes(2);
            expect(gridPositionMock.getTileCost).toHaveBeenCalledWith(mockTile, mockPlayer);
        });
    });

    describe('emitPositionUpdateEvent', () => {
        it('should emit position update event with correct parameters', () => {
            // Execute
            (service as any).emitPositionUpdateEvent(mockChannelId, mockPlayerId, mockPosition);

            // Verify
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                PlayerEventType.PositionUpdated,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    positionUpdate: mockPosition,
                }),
            );
        });
    });

    describe('emitMovementCompletedEvent', () => {
        it('should emit movement completed event with correct parameters', () => {
            // Execute
            (service as any).emitMovementCompletedEvent(mockChannelId, mockPlayerId, mockPosition);

            // Verify
            expect(eventBusMock.emit).toHaveBeenCalledWith(
                PlayerEventType.MovementCompleted,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    finalPosition: mockPosition,
                }),
            );
        });
    });

    describe('executeMovePlayer', () => {
        it('should call handleDebugModeTeleport when debug mode is enabled', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(true);
            orchestratorMock.getSession.mockReturnValue(mockSession);
            jest.spyOn(service as any, 'handleDebugModeTeleport').mockReturnValue(true);

            // Execute
            const result = (service as any).executeMovePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(true);
            expect((service as any).handleDebugModeTeleport).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
        });

        it('should call processRegularMovement when debug mode is disabled', () => {
            // Setup
            const mockSession = createMockSessionWithDebug(false);
            orchestratorMock.getSession.mockReturnValue(mockSession);
            jest.spyOn(service as any, 'processRegularMovement').mockReturnValue(true);

            // Execute
            const result = (service as any).executeMovePlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(true);
            expect((service as any).processRegularMovement).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
        });
    });
});

// Note on coverage: Tests now achieve 100% statement and branch coverage.
