import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PathAnalyzerService } from './path-analyzer.service';
import { PathFindingAlgorithmService, ShortestPathParams } from './path-finding-algorithm.service';

// Constants
const GRID_SIZE = 3;
const EXPECTED_PATH_COST = 5;
const EXPECTED_CALCULATION_CALLS = 4;
const CENTER_POSITION_COST = 2;

// Helper function to create terrain array
const createTerrainArray = (): TerrainTile[][] => {
    const terrain: TerrainTile[][] = [];

    for (let row = 0; row < GRID_SIZE; row++) {
        terrain[row] = [];
        for (let col = 0; col < GRID_SIZE; col++) {
            terrain[row][col] = {
                position: { row, col },
                type: TileType.Grass,
            };
        }
    }

    return terrain;
};

describe('PathFindingAlgorithmService', () => {
    let service: PathFindingAlgorithmService;
    let pathAnalyzerMock: jest.Mocked<PathAnalyzerService>;
    let loggerSpy: jest.SpyInstance;

    // Test constants
    const mockTerrain: TerrainTile[][] = [
        [
            { position: { row: 0, col: 0 }, type: TileType.Grass },
            { position: { row: 0, col: 1 }, type: TileType.Grass },
            { position: { row: 0, col: 2 }, type: TileType.Grass },
        ],
        [
            { position: { row: 1, col: 0 }, type: TileType.Grass },
            { position: { row: 1, col: 1 }, type: TileType.Wall },
            { position: { row: 1, col: 2 }, type: TileType.Grass },
        ],
        [
            { position: { row: 2, col: 0 }, type: TileType.Grass },
            { position: { row: 2, col: 1 }, type: TileType.Grass },
            { position: { row: 2, col: 2 }, type: TileType.Grass },
        ],
    ];

    const mockObjects: WorldObject[] = [];
    const startPos: GridCoordinate = { row: 0, col: 0 };
    const endPos: GridCoordinate = { row: 2, col: 2 };

    // Helper to create mock player
    const createMockPlayer = (id: string, position: GridCoordinate): SessionParticipant => ({
        id,
        name: `Player ${id}`,
        avatar: Avatar.BlueWarrior,
        spawnPoint: { ...position },
        position,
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
        actionsPerRound: 1,
    });

    beforeEach(async () => {
        // Create mocks
        pathAnalyzerMock = {
            isSamePosition: jest.fn(),
            isPositionOccupiedByPlayer: jest.fn(),
            createObjectMap: jest.fn(),
            getPositionKey: jest.fn().mockImplementation((pos) => `${pos.row},${pos.col}`),
            calculateMovementCost: jest.fn().mockReturnValue(1),
            isValidPositionForPath: jest.fn().mockReturnValue(true),
            getTileCost: jest.fn().mockReturnValue(1),
        } as unknown as jest.Mocked<PathAnalyzerService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PathFindingAlgorithmService,
                {
                    provide: PathAnalyzerService,
                    useValue: pathAnalyzerMock,
                },
            ],
        }).compile();

        service = module.get<PathFindingAlgorithmService>(PathFindingAlgorithmService);

        // Mock logger to avoid console output during tests
        loggerSpy = jest.spyOn(Logger.prototype, 'debug').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(jest.fn());
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('findShortestPath', () => {
        it('should return single point path if start and end are the same', () => {
            // Mock start and end being the same position
            pathAnalyzerMock.isSamePosition.mockReturnValue(true);

            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: startPos,
                destination: startPos,
            };

            const result = service.findShortestPath(params);

            expect(result).toEqual({ path: [startPos], cost: 0 });
            expect(pathAnalyzerMock.isSamePosition).toHaveBeenCalledWith(startPos, startPos);
        });

        it('should return empty path if destination is occupied by a player', () => {
            pathAnalyzerMock.isSamePosition.mockReturnValue(false);
            pathAnalyzerMock.isPositionOccupiedByPlayer.mockReturnValue(true);

            const mockPlayer = createMockPlayer('player-1', endPos);
            const otherPlayers = [mockPlayer];

            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: startPos,
                destination: endPos,
                otherPlayers,
            };

            const result = service.findShortestPath(params);

            expect(result).toEqual({ path: [], cost: Infinity });
            expect(pathAnalyzerMock.isPositionOccupiedByPlayer).toHaveBeenCalledWith(endPos, params.otherPlayers);
            expect(loggerSpy).toHaveBeenCalled();
        });

        it('should successfully find a path when one exists', () => {
            // Mock all the necessary behaviors
            pathAnalyzerMock.isSamePosition
                .mockReturnValueOnce(false) // Initial check
                .mockReturnValueOnce(false) // First neighbor check
                .mockReturnValueOnce(true); // Final destination check

            pathAnalyzerMock.isPositionOccupiedByPlayer.mockReturnValue(false);

            // Setup for path reconstruction
            pathAnalyzerMock.getPositionKey.mockImplementation((pos) => `${pos.row},${pos.col}`);

            // Setup the mock to make Dijkstra's algorithm work
            pathAnalyzerMock.isValidPositionForPath.mockReturnValue(true);

            // Explicitly ensure calculateMovementCost returns a positive value for this test
            pathAnalyzerMock.calculateMovementCost.mockReturnValue(1);
            pathAnalyzerMock.getTileCost.mockReturnValue(1);

            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: startPos,
                destination: endPos,
            };

            // We can't directly mock the private method, but we can test the full path functionality
            const result = service.findShortestPath(params);

            // Expect a valid result with a path (don't assert on cost)
            expect(result.path.length).toBeGreaterThan(0);
            expect(result.cost).not.toBe(Infinity); // Just check it's not infinity
            expect(pathAnalyzerMock.isValidPositionForPath).toHaveBeenCalled();
        });

        it('should return empty path when no valid path can be found', () => {
            pathAnalyzerMock.isSamePosition.mockReturnValue(false);
            pathAnalyzerMock.isPositionOccupiedByPlayer.mockReturnValue(false);

            // Make it impossible to find a path by blocking all valid positions
            pathAnalyzerMock.isValidPositionForPath.mockReturnValue(false);

            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: startPos,
                destination: endPos,
            };

            const result = service.findShortestPath(params);

            expect(result).toEqual({ path: [], cost: Infinity });
        });
    });

    describe('calculatePathCost (private method)', () => {
        it('should correctly calculate the cost of a path', () => {
            // Create a simple path
            const path = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 1, col: 1 },
                { row: 2, col: 1 },
                { row: 2, col: 2 },
            ];

            // Create terrain using helper function
            const terrain = createTerrainArray();

            // Make the mock return specific values for different positions
            pathAnalyzerMock.calculateMovementCost.mockImplementation((position) => {
                if (position.row === 1 && position.col === 1) {
                    return CENTER_POSITION_COST; // Higher cost for center position
                }
                return 1;
            });

            // Access the private method using function call with binding
            const calculatePathCost = (service as unknown)['calculatePathCost'].bind(service);
            const result = calculatePathCost(path, terrain);

            // Since we start at index 1 (second element), we should have:
            // (0,1) = 1 + (1,1) = 2 + (2,1) = 1 + (2,2) = 1 = 5
            expect(result).toBe(EXPECTED_PATH_COST);
            expect(pathAnalyzerMock.calculateMovementCost).toHaveBeenCalledTimes(EXPECTED_CALCULATION_CALLS);
        });
    });
});
