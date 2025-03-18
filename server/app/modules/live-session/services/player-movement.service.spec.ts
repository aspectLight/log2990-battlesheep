import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Injectable, Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EventBusService } from './event-bus.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
import { MovementAnimationService } from './movement-animation.service';
import { MovementCalculatorService } from './movement-calculator.service';
import { PlayerManager } from './player-manager.service';
import { PlayerMovementCoreService } from './player-movement-core.service';
import { PlayerMovementFacadeService } from './player-movement-facade.service';

// Mock Logger implementation that matches NestJS Logger behavior
@Injectable()
class MockLogger {
    warn = jest.fn();
    log = jest.fn();
    error = jest.fn();
    debug = jest.fn();
    verbose = jest.fn();
    fatal = jest.fn();
}

describe('PlayerMovementFacadeService', () => {
    let service: PlayerMovementFacadeService;
    let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;
    let eventBus: jest.Mocked<EventBusService>;
    let movementAnimation: jest.Mocked<MovementAnimationService>;
    let playerMovementCore: jest.Mocked<PlayerMovementCoreService>;

    // Constants
    // No need for MOVEMENT_DELAY_MS as we're not testing timers anymore

    // Mock channel and player IDs
    const mockChannelId = 'channel-123';
    const mockPlayerId = 'player-123';

    // Mock positions
    const mockCurrentPosition: GridCoordinate = { row: 5, col: 5 };
    const mockDestination: GridCoordinate = { row: 6, col: 6 };
    const mockPath: GridCoordinate[] = [mockCurrentPosition, { row: 5, col: 6 }, mockDestination];

    // Mock session participant
    const mockPlayer: SessionParticipant = {
        id: mockPlayerId,
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        spawnPoint: { row: 0, col: 0 },
        position: mockCurrentPosition,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Health]: 100,
            [Attribute.Speed]: 5,
        },
        maxAttributes: {
            [Attribute.Attack]: 20,
            [Attribute.Defense]: 20,
            [Attribute.Health]: 200,
            [Attribute.Speed]: 10,
        },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 0,
    };

    // Mock session
    const mockSession: LiveSession = {
        roomId: mockChannelId,
        channelId: mockChannelId,
        hostId: 'host-123',
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 4,
        },
        participants: [mockPlayer],
        state: {
            turnTimeRemaining: 30,
            currentTurnPlayerId: mockPlayerId,
            nextPlayerId: null,
            activeParticipantCount: 1,
            debugModeEnabled: false,
        },
        worldMap: {
            size: GameSize.Medium,
            terrain: [],
            objects: [],
        },
    };

    beforeEach(async () => {
        // Create mocks
        const mockSessionOrchestrator = {
            getSession: jest.fn(),
            updateSession: jest.fn(),
        };

        const mockPlayerManager = {
            updatePosition: jest.fn(),
            getPlayer: jest.fn(),
            updateMovementPoints: jest.fn(),
        };

        const mockEventBus = {
            emit: jest.fn(),
        };

        const mockMovementCalculator = {
            calculatePossibleMoves: jest.fn(),
            findPath: jest.fn(),
        };

        const mockMovementAnimation = {
            startMovementAnimation: jest.fn(),
            cancelExistingMovement: jest.fn(),
            emitPositionUpdated: jest.fn(),
            emitMovementCompleted: jest.fn(),
        };

        const mockPlayerMovementCore = {
            calculatePossibleMovesForPlayer: jest.fn(),
            findRespawnPosition: jest.fn(),
            validateAndCalculateMovementPath: jest.fn(),
            updatePlayerPosition: jest.fn(),
            updateMovementPoints: jest.fn(),
            handlePlayerTurnTransition: jest.fn(),
        };

        // Mock the Logger class
        const mockLoggerInstance = new MockLogger();
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(mockLoggerInstance.warn);
        jest.spyOn(Logger.prototype, 'log').mockImplementation(mockLoggerInstance.log);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(mockLoggerInstance.error);
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(mockLoggerInstance.debug);
        jest.spyOn(Logger.prototype, 'verbose').mockImplementation(mockLoggerInstance.verbose);
        jest.spyOn(Logger.prototype, 'fatal').mockImplementation(mockLoggerInstance.fatal);

        // Create the test module with mocked dependencies
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerMovementFacadeService,
                {
                    provide: Logger,
                    useClass: MockLogger,
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: mockSessionOrchestrator,
                },
                {
                    provide: PlayerManager,
                    useValue: mockPlayerManager,
                },
                {
                    provide: EventBusService,
                    useValue: mockEventBus,
                },
                {
                    provide: MovementCalculatorService,
                    useValue: mockMovementCalculator,
                },
                {
                    provide: MovementAnimationService,
                    useValue: mockMovementAnimation,
                },
                {
                    provide: PlayerMovementCoreService,
                    useValue: mockPlayerMovementCore,
                },
            ],
        }).compile();

        // Get services from the test module
        service = module.get<PlayerMovementFacadeService>(PlayerMovementFacadeService);
        sessionOrchestrator = module.get(LiveSessionOrchestrator) as jest.Mocked<LiveSessionOrchestrator>;
        eventBus = module.get(EventBusService) as jest.Mocked<EventBusService>;
        movementAnimation = module.get(MovementAnimationService) as jest.Mocked<MovementAnimationService>;
        playerMovementCore = module.get(PlayerMovementCoreService) as jest.Mocked<PlayerMovementCoreService>;

        // Set up fake timers for testing
        jest.useFakeTimers();
        jest.spyOn(global, 'setTimeout');
    });

    afterEach(() => {
        jest.clearAllMocks();
        jest.clearAllTimers();
        jest.useRealTimers();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('calculatePossibleMovesForPlayer', () => {
        it('should delegate to the core service', () => {
            const expectedMoves: GridCoordinate[] = [
                { row: 4, col: 5 },
                { row: 5, col: 6 },
            ];

            playerMovementCore.calculatePossibleMovesForPlayer.mockReturnValue(expectedMoves);

            const result = service.calculatePossibleMovesForPlayer(mockChannelId, mockPlayerId);

            expect(result).toEqual(expectedMoves);
            expect(playerMovementCore.calculatePossibleMovesForPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
        });
    });

    describe('handleCombatRespawn', () => {
        it('should find valid respawn position and update player position', () => {
            const newPosition: GridCoordinate = { row: 0, col: 0 };

            playerMovementCore.findRespawnPosition.mockReturnValue({ success: true, newPosition });
            playerMovementCore.updatePlayerPosition.mockReturnValue(true);
            playerMovementCore.calculatePossibleMovesForPlayer.mockReturnValue([]);

            const allPlayers: SessionParticipant[] = [mockPlayer];
            const result = service.handleCombatRespawn(mockChannelId, mockPlayerId, allPlayers);

            expect(result).toEqual({ success: true, newPosition });
            expect(playerMovementCore.findRespawnPosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, allPlayers);
            expect(playerMovementCore.updatePlayerPosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, newPosition);
            expect(movementAnimation.emitPositionUpdated).toHaveBeenCalledWith(
                mockChannelId,
                mockPlayerId,
                newPosition,
                PositionUpdateType.CombatRespawn,
            );
            expect(movementAnimation.emitMovementCompleted).toHaveBeenCalled();
        });

        it('should return failure if respawn position cannot be found', () => {
            playerMovementCore.findRespawnPosition.mockReturnValue({ success: false });

            const result = service.handleCombatRespawn(mockChannelId, mockPlayerId, [mockPlayer]);

            expect(result).toEqual({ success: false });
        });

        it('should return failure if player position update fails', () => {
            const newPosition: GridCoordinate = { row: 0, col: 0 };

            playerMovementCore.findRespawnPosition.mockReturnValue({ success: true, newPosition });
            playerMovementCore.updatePlayerPosition.mockReturnValue(false);

            const result = service.handleCombatRespawn(mockChannelId, mockPlayerId, [mockPlayer]);

            expect(result).toEqual({ success: false });
        });
    });

    describe('movePlayer', () => {
        it('should process regular movement and return true when path exists', () => {
            // Define values to avoid magic numbers
            const mockMovementCost = 2;
            const mockRemainingMovementPoints = 3;

            sessionOrchestrator.getSession.mockReturnValue(mockSession);

            playerMovementCore.validateAndCalculateMovementPath.mockReturnValue({
                valid: true,
                path: mockPath,
                cost: mockMovementCost,
                newMovementPoints: mockRemainingMovementPoints,
            });

            playerMovementCore.updateMovementPoints.mockReturnValue(true);

            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            expect(result).toBe(true);
            expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerMovementCore.validateAndCalculateMovementPath).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
            expect(playerMovementCore.updateMovementPoints).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockRemainingMovementPoints);
            expect(movementAnimation.startMovementAnimation).toHaveBeenCalled();
            expect(eventBus.emit).toHaveBeenCalledWith(
                PlayerEventType.AttributeUpdated,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    attributeType: Attribute.Speed,
                    newValue: mockRemainingMovementPoints,
                }),
            );
        });

        it('should return false if session does not exist', () => {
            sessionOrchestrator.getSession.mockReturnValue(null);

            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            expect(result).toBe(false);
        });

        it('should return false if path validation fails', () => {
            sessionOrchestrator.getSession.mockReturnValue(mockSession);

            playerMovementCore.validateAndCalculateMovementPath.mockReturnValue({
                valid: false,
                path: undefined,
                cost: undefined,
                newMovementPoints: undefined,
            });

            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            expect(result).toBe(false);
        });

        it('should return false if movement points update fails', () => {
            // Define values to avoid magic numbers
            const mockMovementCost = 2;
            const mockRemainingMovementPoints = 3;

            sessionOrchestrator.getSession.mockReturnValue(mockSession);

            playerMovementCore.validateAndCalculateMovementPath.mockReturnValue({
                valid: true,
                path: mockPath,
                cost: mockMovementCost,
                newMovementPoints: mockRemainingMovementPoints,
            });

            playerMovementCore.updateMovementPoints.mockReturnValue(false);

            const result = service.movePlayer(mockChannelId, mockPlayerId, mockDestination);

            expect(result).toBe(false);
        });
    });
});
