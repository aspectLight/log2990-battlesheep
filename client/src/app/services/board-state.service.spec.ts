import { TestBed } from '@angular/core/testing';
import { DEFAULT_TILE } from '@app/constants/game-board-editor.constants';
import { CanvasItem, CanvasTile } from '@app/interfaces/canvas.interface';
import { BoardConfig, Position } from '@app/interfaces/game.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { BoardStateService } from './board-state.service';

// Define game size constants to avoid magic numbers
const GRID_SIZE_SMALL = 10;
const GRID_SIZE_MEDIUM = 15;
const GRID_SIZE_LARGE = 20;
const TOTAL_TILES_SMALL = GRID_SIZE_SMALL * GRID_SIZE_SMALL;

describe('BoardStateService', () => {
    let service: BoardStateService;
    let mockConfig: BoardConfig;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [BoardStateService],
        });
        service = TestBed.inject(BoardStateService);
        mockConfig = {
            gameMode: GameMode.Classic,
            gameSize: GameSize.Small,
        };
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('State Management', () => {
        describe('Initialization', () => {
            it('should properly initialize with default config', async () => {
                await service.initialize(mockConfig);
                const state = service.getStateSnapshot();
                expect(state).toBeTruthy();
                expect(state.tiles.length).toBe(GRID_SIZE_SMALL);
                expect(state.items.length).toBe(0);
                expect(service.dirtyTiles().size).toBe(TOTAL_TILES_SMALL);
            });

            it('should throw error when accessing state before initialization', () => {
                expect(() => service.getStateSnapshot()).toThrowError('Board state has not been initialized');
                expect(() => service.getConfigSnapshot()).toThrowError('Board config has not been initialized');
            });

            it('should initialize with custom tiles', async () => {
                const customTiles: CanvasTile[][] = [[{ type: TileType.Grass, position: { row: 0, col: 0 } }]];
                mockConfig.tiles = customTiles;
                await service.initialize(mockConfig);
                const state = service.getStateSnapshot();
                expect(state.tiles[0][0].type).toBe(TileType.Grass);
            });

            it('should initialize with custom items', async () => {
                const customItems: CanvasItem[] = [{ type: ItemType.Flag, position: { row: 0, col: 0 } }];
                mockConfig.items = customItems;
                await service.initialize(mockConfig);
                const state = service.getStateSnapshot();
                expect(state.items[0].type).toBe(ItemType.Flag);
            });

            it('should properly initialize empty items array when no items provided', async () => {
                await service.initialize(mockConfig);
                const state = service.getStateSnapshot();
                expect(state.items).toEqual([]);
            });
        });

        describe('Computed Properties', () => {
            beforeEach(async () => {
                await service.initialize(mockConfig);
            });

            it('should return tiles through computed property', () => {
                const tiles = service.tiles();
                expect(tiles).toBeTruthy();
                expect(tiles.length).toBe(GRID_SIZE_SMALL);
                expect(tiles[0][0].type).toBe(DEFAULT_TILE);
            });

            it('should return items through computed property', () => {
                const items = service.items();
                expect(items).toBeTruthy();
                expect(Array.isArray(items)).toBe(true);
            });

            it('should return gameSize through computed property', () => {
                const gameSize = service.gameSize();
                expect(gameSize).toBe(GameSize.Small);
            });

            it('should update computed properties when state changes', () => {
                // Test tiles update
                const customTiles: CanvasTile[][] = [[{ type: TileType.Ice, position: { row: 0, col: 0 } }]];
                const currentState = service.getStateSnapshot();
                currentState.tiles = customTiles;
                service.state.set(currentState);
                expect(service.tiles()[0][0].type).toBe(TileType.Ice);

                // Test items update
                const customItem: CanvasItem = { type: ItemType.Flag, position: { row: 0, col: 0 } };
                const updatedState = service.getStateSnapshot();
                updatedState.items = [customItem];
                service.state.set(updatedState);
                expect(service.items()[0].type).toBe(ItemType.Flag);

                // Test gameSize update
                const updatedConfig = service.getConfigSnapshot();
                updatedConfig.gameSize = GameSize.Medium;
                service.config.set(updatedConfig);
                expect(service.gameSize()).toBe(GameSize.Medium);
            });

            it('should throw error when accessing tiles with null state', () => {
                service.state.set(null);
                expect(() => service.tiles()).toThrowError('Board state has not been initialized');
            });

            it('should throw error when accessing items with null state', () => {
                service.state.set(null);
                expect(() => service.items()).toThrowError('Board state has not been initialized');
            });

            it('should throw error when accessing gameSize with null config', () => {
                service.config.set(null);
                expect(() => service.gameSize()).toThrowError('Board config has not been initialized');
            });
        });
    });

    describe('Board Operations', () => {
        beforeEach(async () => {
            await service.initialize(mockConfig);
        });

        describe('Tile Operations', () => {
            it('should get tile at specific position', () => {
                const tile = service.getTileAt({ row: 0, col: 0 });
                expect(tile).toBeTruthy();
                expect(tile.type).toBe(DEFAULT_TILE);
                expect(tile.position).toEqual({ row: 0, col: 0 });
            });

            it('should get default tile when position is out of bounds', () => {
                const outOfBoundsTile = service.getTileAt({ row: 100, col: 100 });
                expect(outOfBoundsTile).toBeTruthy();
                expect(outOfBoundsTile.type).toBe(DEFAULT_TILE);
                expect(outOfBoundsTile.position).toEqual({ row: 100, col: 100 });
            });

            it('should find item at position', () => {
                const mockItem: CanvasItem = { type: ItemType.Flag, position: { row: 1, col: 1 } };
                const state = service.getStateSnapshot();
                state.items.push(mockItem);
                service.state.set(state);

                const foundItem = service.findItemAtPosition({ row: 1, col: 1 });
                expect(foundItem).toEqual(mockItem);
            });

            it('should return undefined when no item at position', () => {
                const foundItem = service.findItemAtPosition({ row: 0, col: 0 });
                expect(foundItem).toBeUndefined();
            });
        });

        describe('Dirty Region Management', () => {
            it('should mark all positions as dirty', async () => {
                service.dirtyTiles.set(new Set());
                service.dirtyItems.set(new Set());
                await service.markAllPositionsDirty();
                expect(service.dirtyTiles().size).toBe(TOTAL_TILES_SMALL); // 10x10 grid for small game
            });

            it('should not mark positions as dirty when not initialized', async () => {
                service.reset();
                await service.markAllPositionsDirty();
                expect(service.dirtyTiles().size).toBe(0);
            });

            it('should mark tile position as dirty', async () => {
                service.dirtyTiles.set(new Set());
                const position: Position = { row: 0, col: 0 };
                await service.markTileDirty(position);
                expect(service.dirtyTiles().has(position)).toBe(true);
            });

            it('should not mark tile position as dirty when not initialized', async () => {
                service.reset();
                const position: Position = { row: 0, col: 0 };
                await service.markTileDirty(position);
                expect(service.dirtyTiles().size).toBe(0);
            });

            it('should mark item position as dirty', async () => {
                service.dirtyItems.set(new Set());
                const position: Position = { row: 0, col: 0 };
                await service.markItemDirty(position);
                expect(service.dirtyItems().has(position)).toBe(true);
            });

            it('should not mark item position as dirty when not initialized', async () => {
                service.reset();
                const position: Position = { row: 0, col: 0 };
                await service.markItemDirty(position);
                expect(service.dirtyItems().size).toBe(0);
            });
        });

        describe('Grid Size', () => {
            it('should return correct grid size for Small game', () => {
                expect(service.getGridSize()).toBe(GRID_SIZE_SMALL);
            });

            it('should return correct grid size when not initialized', () => {
                service.reset();
                expect(service.getGridSize()).toBe(GRID_SIZE_SMALL);
            });

            it('should return correct grid size for Medium game', async () => {
                mockConfig.gameSize = GameSize.Medium;
                await service.initialize(mockConfig);
                expect(service.getGridSize()).toBe(GRID_SIZE_MEDIUM);
            });

            it('should return correct grid size for Large game', async () => {
                mockConfig.gameSize = GameSize.Large;
                await service.initialize(mockConfig);
                expect(service.getGridSize()).toBe(GRID_SIZE_LARGE);
            });
        });

        describe('Protected Methods', () => {
            it('should create base state with empty arrays and set', () => {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const baseState = (service as any).createBaseState();
                expect(baseState.tiles).toEqual([]);
                expect(baseState.items).toEqual([]);
                expect(baseState.dirtyRegions instanceof Set).toBe(true);
            });

            it('should create tiles from config correctly', () => {
                const configTiles: CanvasTile[][] = [[{ type: TileType.Ice, position: { row: 0, col: 0 } }]];
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const tiles = (service as any).createTilesFromConfig(configTiles);
                expect(tiles[0][0].type).toBe(TileType.Ice);
                expect(tiles[0][0].position).toEqual({ row: 0, col: 0 });
            });

            it('should create items from config correctly', () => {
                const configItems: CanvasItem[] = [{ type: ItemType.Flag, position: { row: 0, col: 0 } }];
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const items = (service as any).createItems(configItems);
                expect(items[0].type).toBe(ItemType.Flag);
                expect(items[0].position).toEqual({ row: 0, col: 0 });
            });

            it('should return empty array when no items provided to createItems', () => {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const items = (service as any).createItems();
                expect(items).toEqual([]);
            });

            it('should create default tiles for a given game size', () => {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const tiles = (service as any).createDefaultTiles(GameSize.Small);
                expect(tiles.length).toBe(GRID_SIZE_SMALL);
                expect(tiles[0].length).toBe(GRID_SIZE_SMALL);
                expect(tiles[0][0].type).toBe(DEFAULT_TILE);
                expect(tiles[0][0].position).toEqual({ row: 0, col: 0 });
            });

            it('should create tiles based on config', () => {
                const customTiles: CanvasTile[][] = [[{ type: TileType.Ice, position: { row: 0, col: 0 } }]];
                mockConfig.tiles = customTiles;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const tiles = (service as any).createTiles(mockConfig);
                expect(tiles[0][0].type).toBe(TileType.Ice);
            });

            it('should create default tiles when no tiles in config', () => {
                mockConfig.tiles = undefined;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const tiles = (service as any).createTiles(mockConfig);
                expect(tiles.length).toBe(GRID_SIZE_SMALL);
                expect(tiles[0][0].type).toBe(DEFAULT_TILE);
            });

            it('should clear dirty regions', () => {
                service.dirtyTiles.set(new Set([{ row: 0, col: 0 }]));
                service.dirtyItems.set(new Set([{ row: 0, col: 0 }]));
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (service as any).clearDirtyRegions();
                expect(service.dirtyTiles().size).toBe(0);
                expect(service.dirtyItems().size).toBe(0);
            });
        });
    });

    describe('Initialized State', () => {
        it('should correctly report isInitialized when both state and config are set', async () => {
            expect(service.isInitialized()).toBe(false);
            await service.initialize(mockConfig);
            expect(service.isInitialized()).toBe(true);
        });

        it('should return false for isInitialized when state is null', async () => {
            await service.initialize(mockConfig);
            service.state.set(null);
            expect(service.isInitialized()).toBe(false);
        });

        it('should return false for isInitialized when config is null', async () => {
            await service.initialize(mockConfig);
            service.config.set(null);
            expect(service.isInitialized()).toBe(false);
        });
    });

    describe('Config Operations', () => {
        it('should get config or default', () => {
            const defaultConfig = service.getConfigOrDefault();
            expect(defaultConfig.gameSize).toBe(GameSize.Small);
            expect(defaultConfig.gameMode).toBe(GameMode.Classic);
        });

        it('should return actual config when initialized', async () => {
            mockConfig.gameSize = GameSize.Medium;
            await service.initialize(mockConfig);
            const config = service.getConfigOrDefault();
            expect(config.gameSize).toBe(GameSize.Medium);
        });
    });

    describe('State Operations', () => {
        it('should get state or default', () => {
            const defaultState = service.getStateOrDefault();
            expect(defaultState.tiles).toEqual([]);
            expect(defaultState.items).toEqual([]);
        });

        it('should return actual state when initialized', async () => {
            await service.initialize(mockConfig);
            const state = service.getStateOrDefault();
            expect(state.tiles.length).toBe(GRID_SIZE_SMALL);
        });

        it('should correctly reset state', async () => {
            await service.initialize(mockConfig);
            expect(service.isInitialized()).toBe(true);

            service.reset();
            expect(service.isInitialized()).toBe(false);
            expect(service.dirtyTiles().size).toBe(0);
            expect(service.dirtyItems().size).toBe(0);
        });
    });

    describe('OnDestroy', () => {
        it('should complete destroy$ subject on destruction', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const destroy$ = (service as any).destroy$;
            spyOn(destroy$, 'next');
            spyOn(destroy$, 'complete');

            service.ngOnDestroy();

            expect(destroy$.next).toHaveBeenCalled();
            expect(destroy$.complete).toHaveBeenCalled();
        });
    });
});
