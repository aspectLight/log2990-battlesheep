/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { BOARD_SIZES, SPAWN_POINTS_REQUIREMENTS_BY_SIZE } from '@app/constants/game-board-editor.constants';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { BoardVerifierService } from './board-verifier.service';

// Constants to avoid magic numbers
const GRID_SIZE_3X3 = 9;
const GRID_SIZE_2X2 = 4;
const SURFACE_TILES_5 = 5;
const SURFACE_TILES_4 = 4;
const SURFACE_TILES_3 = 3;
const SURFACE_TILES_6 = 6;

fdescribe('BoardVerifierService', () => {
    let service: BoardVerifierService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(BoardVerifierService);
    });

    it('should be created', () => expect(service).toBeTruthy());

    describe('Flag Requirements', () => {
        it('should verify flag requirements', () => {
            // Classic mode doesn't require flags
            expect(service.verifyFlagRequirement([], GameMode.Classic)).toBeTrue();

            // CaptureTheFlag mode requires exactly one flag
            const flagItem: CanvasItem = { position: { row: 0, col: 0 }, type: ItemType.Flag, id: '1' };
            expect(service.verifyFlagRequirement([flagItem], GameMode.CaptureTheFlag)).toBeTrue();
            expect(service.verifyFlagRequirement([], GameMode.CaptureTheFlag)).toBeFalse();
            expect(service.verifyFlagRequirement([flagItem, { ...flagItem, id: '2' }], GameMode.CaptureTheFlag)).toBeFalse();
        });
    });

    describe('Spawn Point Requirements', () => {
        it('should verify spawn point requirements for different map sizes', () => {
            // Test for each map size
            [GameSize.Small, GameSize.Medium, GameSize.Large].forEach((size) => {
                const requiredCount =
                    SPAWN_POINTS_REQUIREMENTS_BY_SIZE[size].find((item: { type: ItemType; stock: number }) => item.type === ItemType.SpawnPoint)
                        ?.stock || 0;

                // Create correct number of spawn points
                const correctItems = Array(requiredCount)
                    .fill(null)
                    .map((_, i) => ({
                        position: { row: i, col: i },
                        type: ItemType.SpawnPoint,
                        id: `${i}`,
                    }));
                expect(service.verifySpawnPointRequirements(correctItems, size)).toBeTrue();

                // Create one less spawn point
                const insufficientItems = Array(requiredCount - 1)
                    .fill(null)
                    .map((_, i) => ({
                        position: { row: i, col: i },
                        type: ItemType.SpawnPoint,
                        id: `${i}`,
                    }));
                expect(service.verifySpawnPointRequirements(insufficientItems, size)).toBeFalse();
            });

            // Handle invalid map size
            const invalidSize = -1 as unknown as GameSize;
            expect(service.verifySpawnPointRequirements([], invalidSize)).toBeTrue();
            expect(
                service.verifySpawnPointRequirements([{ position: { row: 0, col: 0 }, type: ItemType.SpawnPoint, id: '1' }], invalidSize),
            ).toBeFalse();
        });
    });

    describe('Minimum Items Requirements', () => {
        it('should verify minimum items requirements for different map sizes', () => {
            // Test for each map size
            [GameSize.Small, GameSize.Medium, GameSize.Large].forEach((size) => {
                const requiredItems = BOARD_SIZES[size].requiredItems;

                // Create correct number of items
                const correctItems = Array(requiredItems)
                    .fill(null)
                    .map((_, i) => ({
                        position: { row: i, col: i },
                        type: ItemType.Potion,
                        id: `${i}`,
                    }));
                expect(service.verifyMinimumItemsRequirements(correctItems, size)).toBeTrue();

                // Create one less item
                const insufficientItems = Array(requiredItems - 1)
                    .fill(null)
                    .map((_, i) => ({
                        position: { row: i, col: i },
                        type: ItemType.Potion,
                        id: `${i}`,
                    }));
                expect(service.verifyMinimumItemsRequirements(insufficientItems, size)).toBeFalse();
            });

            // Spawn points and flags don't count towards minimum
            const minItems = BOARD_SIZES[GameSize.Small].requiredItems;
            const items = [
                ...Array(minItems - 1)
                    .fill(null)
                    .map((_, i) => ({
                        position: { row: i, col: i },
                        type: ItemType.Potion,
                        id: `potion-${i}`,
                    })),
                { position: { row: minItems, col: minItems }, type: ItemType.SpawnPoint, id: 'spawn-1' },
                { position: { row: minItems + 1, col: minItems + 1 }, type: ItemType.Flag, id: 'flag-1' },
            ];
            expect(service.verifyMinimumItemsRequirements(items, GameSize.Small)).toBeFalse();

            // Handle invalid map size
            expect(service.verifyMinimumItemsRequirements([], 'invalid' as GameSize)).toBeFalse();
        });
    });

    describe('Door Requirements', () => {
        it('should verify door requirements', () => {
            // Create a 3x3 grid with different door configurations
            const createGrid = (setupFn: (tiles: CanvasTile[][]) => void): CanvasTile[][] => {
                const tileSize = 3;
                const tiles: CanvasTile[][] = Array(tileSize)
                    .fill(null)
                    .map((unused1, r) =>
                        Array(tileSize)
                            .fill(null)
                            .map((unused2, c) => ({
                                type: TileType.Grass,
                                position: { row: r, col: c },
                            })),
                    );
                setupFn(tiles);
                return tiles;
            };

            // Valid horizontal door
            const horizontalDoorGrid = createGrid((tiles) => {
                tiles[1][0].type = TileType.Wall;
                tiles[1][1].type = TileType.Door;
                tiles[1][1].doorState = DoorState.Closed;
                tiles[1][2].type = TileType.Wall;
            });
            expect(service.verifyDoorRequirements(horizontalDoorGrid)).toBeTrue();

            // Valid vertical door
            const verticalDoorGrid = createGrid((tiles) => {
                tiles[0][1].type = TileType.Wall;
                tiles[1][1].type = TileType.Door;
                tiles[1][1].doorState = DoorState.Closed;
                tiles[2][1].type = TileType.Wall;
            });
            expect(service.verifyDoorRequirements(verticalDoorGrid)).toBeTrue();

            // No doors
            const noDoorGrid = createGrid(() => {
                /* empty function */
            });
            expect(service.verifyDoorRequirements(noDoorGrid)).toBeTrue();

            // Invalid door (not between walls)
            const invalidDoorGrid = createGrid((tiles) => {
                tiles[1][1].type = TileType.Door;
                tiles[1][1].doorState = DoorState.Closed;
            });
            expect(service.verifyDoorRequirements(invalidDoorGrid)).toBeFalse();

            // Door at edge
            const edgeDoorGrid = createGrid((tiles) => {
                tiles[0][0].type = TileType.Door;
                tiles[0][0].doorState = DoorState.Closed;
            });
            expect(service.verifyDoorRequirements(edgeDoorGrid)).toBeFalse();

            // Door with only one adjacent wall
            const oneWallDoorGrid = createGrid((tiles) => {
                tiles[1][0].type = TileType.Wall;
                tiles[1][1].type = TileType.Door;
                tiles[1][1].doorState = DoorState.Closed;
            });
            expect(service.verifyDoorRequirements(oneWallDoorGrid)).toBeFalse();
        });
    });

    describe('Surface Requirements', () => {
        it('should verify surface requirements', () => {
            // Create a grid with different surface configurations
            const createFixedGrid = (surfaceCount: number, totalSize: number): CanvasTile[][] => {
                // Make a grid where we know exactly how many surface tiles exist
                const size = Math.floor(Math.sqrt(totalSize));
                const tiles: CanvasTile[][] = Array(size)
                    .fill(null)
                    .map((unused, r) =>
                        Array(size)
                            .fill(null)
                            .map((unused2, c) => ({
                                // All tiles are non-surface by default
                                type: TileType.Wall,
                                position: { row: r, col: c },
                            })),
                    );

                // Set exactly the required number of tiles to surface type
                let count = 0;
                for (let r = 0; r < size && count < surfaceCount; r++) {
                    for (let c = 0; c < size && count < surfaceCount; c++) {
                        tiles[r][c].type = TileType.Grass;
                        count++;
                    }
                }

                return tiles;
            };

            // Test case 1: More than half of tiles are surface (pass)
            // For a 3x3 grid (9 tiles), 5 surface tiles is > 50%
            const grid5of9 = createFixedGrid(SURFACE_TILES_5, GRID_SIZE_3X3);
            expect(grid5of9.length * grid5of9[0].length).toBe(GRID_SIZE_3X3);
            const result1 = service.verifySurfaceRequirements(grid5of9);
            expect(result1).toBeTrue();

            // Test case 2: Exactly half the tiles are surface (fail)
            // For a 2x2 grid (4 tiles), 2 surface tiles is exactly 50%
            const grid2of4 = createFixedGrid(2, GRID_SIZE_2X2);
            expect(grid2of4.length * grid2of4[0].length).toBe(GRID_SIZE_2X2);
            const result2 = service.verifySurfaceRequirements(grid2of4);
            expect(result2).toBeFalse();

            // Test case 3: Less than half the tiles are surface (fail)
            // For a 3x3 grid (9 tiles), 4 surface tiles is < 50%
            const grid4of9 = createFixedGrid(SURFACE_TILES_4, GRID_SIZE_3X3);
            expect(grid4of9.length * grid4of9[0].length).toBe(GRID_SIZE_3X3);
            const result3 = service.verifySurfaceRequirements(grid4of9);
            expect(result3).toBeFalse();

            // Test case 4: Mixed tile types
            const mixedGrid = createFixedGrid(0, GRID_SIZE_3X3); // Start with all walls

            // Specifically add known surface and non-surface tiles
            // Add surface tiles (3 total)
            mixedGrid[0][0].type = TileType.Grass; // Surface
            mixedGrid[0][1].type = TileType.Ice; // Surface
            mixedGrid[0][2].type = TileType.Door; // Surface
            mixedGrid[0][2].doorState = DoorState.Closed;

            // Add non-surface tiles (6 total - already set as Wall)
            mixedGrid[1][0].type = TileType.Wall; // Non-surface
            mixedGrid[1][1].type = TileType.Wall; // Non-surface

            // 3 surface tiles out of 9 total (3/9 = 33.3% < 50%)
            const totalCount = mixedGrid.length * mixedGrid[0].length;
            expect(SURFACE_TILES_3).toBeLessThan(totalCount / 2);
            const result4 = service.verifySurfaceRequirements(mixedGrid);
            expect(result4).toBeFalse();

            // Add more surface tiles to pass
            mixedGrid[1][2].type = TileType.Grass; // Surface
            mixedGrid[2][0].type = TileType.Grass; // Surface
            mixedGrid[2][1].type = TileType.Grass; // Surface

            // Now 6 surface tiles out of 9 (6/9 = 66.7% > 50%)
            expect(SURFACE_TILES_6).toBeGreaterThan(totalCount / 2);
            const result5 = service.verifySurfaceRequirements(mixedGrid);
            expect(result5).toBeTrue();
        });
    });

    describe('Accessibility', () => {
        it('should verify accessibility', () => {
            // Create a grid with different accessibility configurations
            const createGrid = (setupFn: (tiles: CanvasTile[][]) => void): CanvasTile[][] => {
                const tileSize = 3;
                const tiles: CanvasTile[][] = Array(tileSize)
                    .fill(null)
                    .map((unused1, r) =>
                        Array(tileSize)
                            .fill(null)
                            .map((unused2, c) => ({
                                type: TileType.Grass, // Accessible by default
                                position: { row: r, col: c },
                            })),
                    );
                setupFn(tiles);
                return tiles;
            };

            // All tiles accessible
            const allAccessibleGrid = createGrid(() => {
                /* empty function */
            });
            expect(service.verifyAccessibility(allAccessibleGrid)).toBeTrue();

            // Split accessibility with wall
            const splitGrid = createGrid((tiles) => {
                // Create a wall separating the grid
                tiles[0][1].type = TileType.Wall;
                tiles[1][1].type = TileType.Wall;
                tiles[2][1].type = TileType.Wall;
            });
            expect(service.verifyAccessibility(splitGrid)).toBeFalse();

            // Split with door (closed, inaccessible)
            const splitWithClosedDoorGrid = createGrid((tiles) => {
                // Create a wall with a closed door
                tiles[0][1].type = TileType.Wall;
                tiles[1][1].type = TileType.Door;
                tiles[1][1].doorState = DoorState.Closed;
                tiles[2][1].type = TileType.Wall;
            });
            expect(service.verifyAccessibility(splitWithClosedDoorGrid)).toBeFalse();

            // Split with door (open, accessible)
            const splitWithOpenDoorGrid = createGrid((tiles) => {
                // Create a wall with an open door
                tiles[0][1].type = TileType.Wall;
                tiles[1][1].type = TileType.Door;
                tiles[1][1].doorState = DoorState.Open;
                tiles[2][1].type = TileType.Wall;
            });
            expect(service.verifyAccessibility(splitWithOpenDoorGrid)).toBeTrue();

            // All water (inaccessible)
            const allInaccessibleGrid = createGrid((tiles) => {
                for (const row of tiles) {
                    for (const tile of row) {
                        tile.type = TileType.Water;
                    }
                }
            });
            expect(service.verifyAccessibility(allInaccessibleGrid)).toBeTrue();

            // Mixed accessibility with isolated region
            const mixedGrid = createGrid((tiles) => {
                // Create a water pond in the middle
                tiles[1][1].type = TileType.Water;
                // Create an isolated grass tile in the corner
                tiles[0][0].type = TileType.Grass;
                // Create walls to isolate the corner
                tiles[0][1].type = TileType.Wall;
                tiles[1][0].type = TileType.Wall;
            });
            expect(service.verifyAccessibility(mixedGrid)).toBeFalse();
        });
    });
});
