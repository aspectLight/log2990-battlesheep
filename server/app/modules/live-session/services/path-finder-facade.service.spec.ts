import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { PathAnalyzerService } from '@app/modules/live-session/services/path-analyzer.service';
import { PathFinderService } from '@app/modules/live-session/services/path-finder-facade.service';
import { PathFindingAlgorithmService, ShortestPathParams } from '@app/modules/live-session/services/path-finding-algorithm.service';
import { TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';

describe('PathFinderService', () => {
    let service: PathFinderService;
    let pathAnalyzerMock: jest.Mocked<PathAnalyzerService>;
    let pathFinderMock: jest.Mocked<PathFindingAlgorithmService>;

    // Test constants
    const mockTerrain: TerrainTile[][] = [
        [
            { position: { row: 0, col: 0 }, type: TileType.Grass },
            { position: { row: 0, col: 1 }, type: TileType.Grass },
        ],
        [
            { position: { row: 1, col: 0 }, type: TileType.Grass },
            { position: { row: 1, col: 1 }, type: TileType.Grass },
        ],
    ];

    const mockStart: GridCoordinate = { row: 0, col: 0 };
    const mockDestination: GridCoordinate = { row: 1, col: 1 };
    const mockPath: GridCoordinate[] = [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 1 },
    ];

    beforeEach(async () => {
        // Create mocks
        pathAnalyzerMock = {
            calculateMovementCost: jest.fn(),
        } as unknown as jest.Mocked<PathAnalyzerService>;

        pathFinderMock = {
            findShortestPath: jest.fn(),
        } as unknown as jest.Mocked<PathFindingAlgorithmService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PathFinderService,
                {
                    provide: PathAnalyzerService,
                    useValue: pathAnalyzerMock,
                },
                {
                    provide: PathFindingAlgorithmService,
                    useValue: pathFinderMock,
                },
            ],
        }).compile();

        service = module.get<PathFinderService>(PathFinderService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('findShortestPath', () => {
        it('should call algorithm service and return the path', () => {
            // Mock the pathFinder to return a result with path and cost
            pathFinderMock.findShortestPath.mockReturnValue({
                path: mockPath,
                cost: 2,
            });

            // Create params for the method call
            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: [],
                start: mockStart,
                destination: mockDestination,
            };

            // Call the service method
            const result = service.findShortestPath(params);

            // Verify the mock was called with the correct parameters
            expect(pathFinderMock.findShortestPath).toHaveBeenCalledWith(params);

            // Verify the result is the path from the algorithm service
            expect(result).toEqual(mockPath);
        });
    });

    describe('calculateMovementCost', () => {
        it('should call analyzer service and return the cost', () => {
            // Mock the pathAnalyzer to return a cost
            pathAnalyzerMock.calculateMovementCost.mockReturnValue(1);

            // Call the service method
            const result = service.calculateMovementCost(mockStart, mockTerrain);

            // Verify the mock was called with the correct parameters
            expect(pathAnalyzerMock.calculateMovementCost).toHaveBeenCalledWith(mockStart, mockTerrain);

            // Verify the result is the cost from the analyzer service
            expect(result).toBe(1);
        });
    });
});
