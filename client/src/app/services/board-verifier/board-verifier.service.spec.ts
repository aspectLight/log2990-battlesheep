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
            const createGrid = (surfaceTileCount: number, totalTiles: number): CanvasTile[][] => {
                const size = Math.ceil(Math.sqrt(totalTiles));
                const tiles: CanvasTile[][] = Array(size)
                    .fill(null)
                    .map((unused, r) =>
                        Array(size)
                            .fill(null)
                            .map((unused2, c) => ({
                                type: TileType.Water, // Non-surface by default
                                position: { row: r, col: c },
                            })),
                    );

                // Set some tiles to surface types
                let count = 0;
                for (const row of tiles) {
                    for (const tile of row) {
                        if (count < surfaceTileCount) {
                            tile.type = TileType.Grass; // Surface type
                            count++;
                        } else {
                            break;
                        }
                    }
                    if (count >= surfaceTileCount) break;
                }

                return tiles;
            };

            // Test constants
            const GRID_SIZE_9 = 9;
            const GRID_SIZE_8 = 8;
            const SURFACE_TILES_5 = 5;
            const SURFACE_TILES_4 = 4;

            // More than half surface tiles (pass)
            expect(service.verifySurfaceRequirements(createGrid(SURFACE_TILES_5, GRID_SIZE_9))).toBeTrue();

            // Exactly half surface tiles (fail)
            expect(service.verifySurfaceRequirements(createGrid(SURFACE_TILES_4, GRID_SIZE_8))).toBeFalse();

            // Less than half surface tiles (fail)
            expect(service.verifySurfaceRequirements(createGrid(SURFACE_TILES_4, GRID_SIZE_9))).toBeFalse();

            // Test with different tile types
            const mixedGrid = createGrid(0, GRID_SIZE_9);
            // Set some tiles to different types
            mixedGrid[0][0].type = TileType.Grass; // Surface
            mixedGrid[0][1].type = TileType.Ice; // Surface
            mixedGrid[0][2].type = TileType.Door; // Surface
            mixedGrid[0][2].doorState = DoorState.Closed;
            mixedGrid[1][0].type = TileType.Wall; // Non-surface
            mixedGrid[1][1].type = TileType.Water; // Non-surface

            // 3 surface tiles out of 9 (fail)
            expect(service.verifySurfaceRequirements(mixedGrid)).toBeFalse();

            // Change more tiles to surface types to pass
            mixedGrid[1][2].type = TileType.Grass;
            mixedGrid[2][0].type = TileType.Grass;
            mixedGrid[2][1].type = TileType.Grass;
            // 6 surface tiles out of 9 (pass)
            expect(service.verifySurfaceRequirements(mixedGrid)).toBeTrue();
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
