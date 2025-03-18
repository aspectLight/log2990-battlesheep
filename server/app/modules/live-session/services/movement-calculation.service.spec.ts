import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { GridPositionService } from '@app/modules/live-session/services/grid-position.service';
import { MovementCalculatorService } from '@app/modules/live-session/services/movement-calculator.service';
import { PathFinderService } from '@app/modules/live-session/services/path-finder-facade.service';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

describe('MovementCalculatorService', () => {
    let service: MovementCalculatorService;
    let gridPositionMock: jest.Mocked<GridPositionService>;
    let pathFinderMock: jest.Mocked<PathFinderService>;

    beforeEach(async () => {
        // Create path finder mock with the expected methods
        pathFinderMock = {
            findShortestPath: jest.fn().mockReturnValue([]),
            calculateMovementCost: jest.fn(),
        } as unknown as jest.Mocked<PathFinderService>;

        gridPositionMock = {
            isOutOfBounds: jest.fn(),
            isPositionBlocked: jest.fn(),
            getTileAt: jest.fn(),
            getTileCost: jest.fn(),
            isPositionOccupied: jest.fn(),
            getPositionKey: (pos: GridCoordinate): string => {
                return `${pos.row},${pos.col}`;
            },
            getDirections: (): { row: number; col: number }[] => {
                return [
                    { row: 0, col: 1 }, // right
                    { row: 1, col: 0 }, // down
                    { row: 0, col: -1 }, // left
                    { row: -1, col: 0 }, // up
                ];
            },
        } as unknown as jest.Mocked<GridPositionService>;

        // Configure the testing module
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MovementCalculatorService,
                {
                    provide: PathFinderService,
                    useValue: pathFinderMock,
                },
                {
                    provide: GridPositionService,
                    useValue: gridPositionMock,
                },
                {
                    provide: Logger,
                    useValue: {
                        log: jest.fn(),
                        error: jest.fn(),
                        warn: jest.fn(),
                        debug: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<MovementCalculatorService>(MovementCalculatorService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('calculatePossibleMoves', () => {
        it('should calculate possible moves', () => {
            // Setup mocks
            const mockTerrain = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                    { position: { row: 0, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                    { position: { row: 1, col: 2 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 2, col: 0 }, type: TileType.Grass },
                    { position: { row: 2, col: 1 }, type: TileType.Grass },
                    { position: { row: 2, col: 2 }, type: TileType.Grass },
                ],
            ];
            const mockObjects = [];
            const start = { row: 1, col: 1 };
            const movementOptions = { maxPoints: 3 };

            // Implement proper isOutOfBounds behavior
            gridPositionMock.isOutOfBounds.mockImplementation((pos) => {
                return pos.row < 0 || pos.row >= mockTerrain.length || pos.col < 0 || pos.col >= mockTerrain[0].length;
            });

            gridPositionMock.isPositionBlocked.mockReturnValue(false);
            gridPositionMock.getTileAt.mockImplementation((pos) => mockTerrain[pos.row][pos.col]);
            gridPositionMock.getTileCost.mockReturnValue(1);
            pathFinderMock.findShortestPath.mockReturnValue([start, { row: 1, col: 2 }]);

            // Act
            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, start, movementOptions);

            // Assert
            expect(result).toBeDefined();
            expect(Array.isArray(result)).toBe(true);
            expect(gridPositionMock.isOutOfBounds).toHaveBeenCalled();
            expect(gridPositionMock.isPositionBlocked).toHaveBeenCalled();
            expect(gridPositionMock.getTileCost).toHaveBeenCalled();
        });
    });

    describe('findPath', () => {
        it('should find a path between two points', () => {
            // Setup
            const mockTerrain = [
                [
                    { position: { row: 0, col: 0 }, type: TileType.Grass },
                    { position: { row: 0, col: 1 }, type: TileType.Grass },
                ],
                [
                    { position: { row: 1, col: 0 }, type: TileType.Grass },
                    { position: { row: 1, col: 1 }, type: TileType.Grass },
                ],
            ];
            const mockObjects = [];
            const start = { row: 0, col: 0 };
            const end = { row: 1, col: 1 };
            const mockPath = [start, { row: 0, col: 1 }, { row: 1, col: 1 }];

            pathFinderMock.findShortestPath.mockReturnValue(mockPath);
            gridPositionMock.getTileAt.mockImplementation((pos) => mockTerrain[pos.row][pos.col]);
            gridPositionMock.getTileCost.mockReturnValue(1);

            // Act
            const result = service.findPath({ terrain: mockTerrain, objects: mockObjects }, start, end);

            // Assert
            expect(result).toBeDefined();
            expect(result.path).toEqual(mockPath);
            expect(result.cost).toEqual(2); // 2 steps from start to end
            expect(pathFinderMock.findShortestPath).toHaveBeenCalledWith({
                terrain: mockTerrain,
                objects: mockObjects,
                start,
                destination: end,
                otherPlayers: undefined,
            });
        });
    });
});
