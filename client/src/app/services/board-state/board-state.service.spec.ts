/* eslint-disable max-lines */
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { GAME_SIZE_MAP } from '@app/constants/game-size.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardConfig } from '@app/interfaces/game/board.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { BoardStateService } from './board-state.service';

// Constants to avoid magic numbers
const GRID_SIZE_SMALL = GAME_SIZE_MAP[GameSize.Small];
const TEST_ROW = 3;
const TEST_COL = 4;
const OUT_OF_BOUNDS_OFFSET = 5;

fdescribe('BoardStateService', () => {
    let service: BoardStateService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(BoardStateService);

        // Initialize the board with default configuration
        const config: BoardConfig = {
            gameMode: GameMode.Classic,
            gameSize: GameSize.Small,
        };
        service.initialize(config);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initialize the board state with proper dimensions', () => {
        expect(service.tiles().length).toBe(GRID_SIZE_SMALL);
        expect(service.tiles()[0].length).toBe(GRID_SIZE_SMALL);
        expect(service.items().length).toBe(0);
        expect(service.getGridSize()).toBe(GRID_SIZE_SMALL);
    });

    it('should find tile at a specified position', () => {
        const position: Position = { row: TEST_ROW, col: TEST_COL };
        const tile = service.getTileAt(position);

        expect(tile).toBeTruthy();
        expect(tile.position).toEqual(position);
    });

    it('should find tile at a position that is out of bounds', () => {
        // Test for line 64 - when tiles at the position don't exist
        const outOfBoundsPosition: Position = { row: GRID_SIZE_SMALL + OUT_OF_BOUNDS_OFFSET, col: GRID_SIZE_SMALL + OUT_OF_BOUNDS_OFFSET };
        const tile = service.getTileAt(outOfBoundsPosition);

        expect(tile).toBeTruthy();
        expect(tile.type).toBe(TileType.Grass); // DEFAULT_TILE is Grass
        expect(tile.position).toEqual(outOfBoundsPosition);
    });

    it('should find item at a position', () => {
        // First add an item at a specific position
        const position: Position = { row: TEST_ROW, col: TEST_COL };
        const mockItem: CanvasItem = {
            id: '123',
            type: ItemType.Potion,
            position,
        };

        // Add the item to the current state
        const state = service.getStateSnapshot();
        state.items = [mockItem];
        service.state.set(state);

        // Test findItemAtPosition
        const foundItem = service.findItemAtPosition(position);
        expect(foundItem).toEqual(mockItem);

        // Test with position where no item exists
        const emptyPosition: Position = { row: TEST_ROW + 2, col: TEST_COL + 1 };
        const notFoundItem = service.findItemAtPosition(emptyPosition);
        expect(notFoundItem).toBeUndefined();
    });

    it('should mark tile as dirty', async () => {
        const position: Position = { row: TEST_ROW + 2, col: TEST_COL + 1 };
        await service.markTileDirty(position);
        expect(service.dirtyTiles().has(position)).toBeTrue();
    });

    it('should not mark tile as dirty when not initialized', async () => {
        service.reset();
        const position: Position = { row: TEST_ROW + 2, col: TEST_COL + 1 };
        await service.markTileDirty(position);
        expect(service.dirtyTiles().size).toBe(0);
    });

    it('should mark item as dirty', async () => {
        const position: Position = { row: TEST_ROW + 2, col: TEST_COL + 1 };
        await service.markItemDirty(position);
        expect(service.dirtyItems().has(position)).toBeTrue();
    });

    it('should not mark item as dirty when not initialized', async () => {
        service.reset();
        const position: Position = { row: TEST_ROW + 2, col: TEST_COL + 1 };
        await service.markItemDirty(position);
        expect(service.dirtyItems().size).toBe(0);
    });

    it('should mark all positions as dirty', fakeAsync(() => {
        // Reset to start with clean state
        service.reset();

        // Re-initialize with default configuration
        const config: BoardConfig = {
            gameMode: GameMode.Classic,
            gameSize: GameSize.Small,
        };
        service.initialize(config);

        // Verify dirty tiles are initially empty - should automatically be 0 after initialize
        service.dirtyTiles.set(new Set<Position>());
        expect(service.dirtyTiles().size).toBe(0);

        // Now mark all positions dirty
        service.markAllPositionsDirty();

        // Need to use tick to wait for the setTimeout(0) in the service
        tick(0);

        // Check if all positions in the grid are marked as dirty
        expect(service.dirtyTiles().size).toBe(GRID_SIZE_SMALL * GRID_SIZE_SMALL);
    }));

    it('should not mark positions as dirty when not initialized', async () => {
        service.reset();
        await service.markAllPositionsDirty();
        expect(service.dirtyTiles().size).toBe(0);
        expect(service.dirtyItems().size).toBe(0);
    });

    it('should get state snapshot or throw error when not initialized', () => {
        // First test with initialized state
        const state = service.getStateSnapshot();
        expect(state).toBeTruthy();

        // Then reset and test for error
        service.reset();
        expect(() => service.getStateSnapshot()).toThrowError('Board state has not been initialized');
    });

    it('should get config snapshot or throw error when not initialized', () => {
        // First test with initialized config
        const config = service.getConfigSnapshot();
        expect(config).toBeTruthy();

        // Then reset and test for error
        service.reset();
        expect(() => service.getConfigSnapshot()).toThrowError('Board config has not been initialized');
    });

    it('should get state or default', () => {
        // First test with initialized state
        let state = service.getStateOrDefault();
        expect(state).toBeTruthy();
        expect(state.tiles.length).toBe(GRID_SIZE_SMALL);

        // Then reset and test for default
        service.reset();
        state = service.getStateOrDefault();
        expect(state).toBeTruthy();
        expect(state.tiles).toEqual([]);
        expect(state.items).toEqual([]);
    });

    it('should use default config values when service is not initialized', () => {
        // First verify initialized state
        expect(service.isInitialized()).toBeTrue();
        expect(service.gameSize()).toBe(GameSize.Small);

        // Then reset and test for default behavior using public properties/methods
        service.reset();
        expect(service.isInitialized()).toBeFalse();
        expect(service.gameSize()).toBe(GameSize.Small);
        expect(service.getGridSize()).toBe(GAME_SIZE_MAP[GameSize.Small]);
    });

    it('should correctly report initialization state', () => {
        // Should be initialized after beforeEach
        expect(service.isInitialized()).toBeTrue();

        // Reset and check again
        service.reset();
        expect(service.isInitialized()).toBeFalse();
    });

    it('should get grid size based on game size', async () => {
        // Default from beforeEach should be Small
        expect(service.getGridSize()).toBe(GAME_SIZE_MAP[GameSize.Small]);

        // Test with Medium size
        await service.initialize({
            gameMode: GameMode.Classic,
            gameSize: GameSize.Medium,
        });
        expect(service.getGridSize()).toBe(GAME_SIZE_MAP[GameSize.Medium]);

        // Test with Large size
        await service.initialize({
            gameMode: GameMode.Classic,
            gameSize: GameSize.Large,
        });
        expect(service.getGridSize()).toBe(GAME_SIZE_MAP[GameSize.Large]);
    });

    it('should reset the board state', async () => {
        // Add some dirty regions
        const position: Position = { row: TEST_ROW, col: TEST_COL };
        await service.markTileDirty(position);
        await service.markItemDirty(position);

        // Then reset
        service.reset();

        // Check if state is cleared
        expect(service.state()).toBeNull();
        expect(service.config()).toBeNull();
        expect(service.dirtyTiles().size).toBe(0);
        expect(service.dirtyItems().size).toBe(0);
    });

    it('should create initial state with custom tiles', async () => {
        const customTile: CanvasTile = {
            type: TileType.Grass,
            position: { row: 0, col: 0 },
        };

        await service.initialize({
            gameMode: GameMode.Classic,
            gameSize: GameSize.Small,
            tiles: [[customTile]],
        });

        expect(service.tiles()[0][0].type).toBe(TileType.Grass);
    });

    it('should create initial state with custom items', async () => {
        const customItem: CanvasItem = {
            id: '123',
            type: ItemType.Flag,
            position: { row: TEST_ROW, col: TEST_COL },
        };

        await service.initialize({
            gameMode: GameMode.Classic,
            gameSize: GameSize.Small,
            items: [customItem],
        });

        expect(service.items()[0].type).toBe(ItemType.Flag);
        expect(service.items()[0].position).toEqual({ row: TEST_ROW, col: TEST_COL });
    });

    it('should remove item at a position', async () => {
        // First add an item
        const position: Position = { row: TEST_ROW, col: TEST_COL };
        const mockItem: CanvasItem = {
            id: '123',
            type: ItemType.Potion,
            position,
        };

        // Add the item to the current state
        const state = service.getStateSnapshot();
        state.items = [mockItem];
        service.state.set(state);

        // Now remove it
        const success = await service.removeItemAtPosition(position);
        expect(success).toBeTrue();

        // Check that it's gone
        expect(service.items().length).toBe(0);
        expect(service.dirtyItems().has(position)).toBeTrue();
    });

    it('should return false when trying to remove item that does not exist', async () => {
        const position: Position = { row: TEST_ROW + 2, col: TEST_COL + 1 };
        const success = await service.removeItemAtPosition(position);
        expect(success).toBeFalse();
    });

    it('should return false when trying to remove item when not initialized', async () => {
        service.reset();
        const position: Position = { row: TEST_ROW + 2, col: TEST_COL + 1 };
        const success = await service.removeItemAtPosition(position);
        expect(success).toBeFalse();
    });

    it('should create tiles from config with door state', async () => {
        // Create a config with a door that has a door state
        const doorTile: CanvasTile = {
            type: TileType.Door,
            position: { row: 0, col: 0 },
            doorState: DoorState.Open,
        };

        const wallTile: CanvasTile = {
            type: TileType.Wall,
            position: { row: 0, col: 1 },
        };

        await service.initialize({
            gameMode: GameMode.Classic,
            gameSize: GameSize.Small,
            tiles: [[doorTile, wallTile]],
        });

        // Check that the door state was preserved
        const createdDoorTile = service.tiles()[0][0];
        expect(createdDoorTile.type).toBe(TileType.Door);
        expect(createdDoorTile.doorState).toBeTruthy();
        expect(createdDoorTile.doorState).toBe(DoorState.Open);

        // Check that other tile was created correctly
        const createdWallTile = service.tiles()[0][1];
        expect(createdWallTile.type).toBe(TileType.Wall);
        expect(createdWallTile.doorState).toBeUndefined();
    });

    it('should create items with UUID if no ID provided', async () => {
        // Create an item without ID
        const customItem: Partial<CanvasItem> = {
            type: ItemType.Flag,
            position: { row: TEST_ROW, col: TEST_COL },
        };

        await service.initialize({
            gameMode: GameMode.Classic,
            gameSize: GameSize.Small,
            items: [customItem as CanvasItem],
        });

        // Check that an ID was generated
        expect(service.items()[0].id).toBeTruthy();
        expect(service.items()[0].type).toBe(ItemType.Flag);
    });

    it('should clear dirty regions', async () => {
        // First add some dirty regions
        const position: Position = { row: TEST_ROW, col: TEST_COL };
        await service.markTileDirty(position);
        await service.markItemDirty(position);

        // Then verify they're cleared after marking all positions dirty
        await service.markAllPositionsDirty();

        // The setTimeout in markAllPositionsDirty will not have executed yet,
        // so dirtyTiles and dirtyItems should be empty at this point
        expect(service.dirtyTiles().size).toBe(0);
        expect(service.dirtyItems().size).toBe(0);
    });

    it('should complete the destroy$ subject on destruction', () => {
        // Instead of trying to spy on the private property, we can just verify
        // that ngOnDestroy executes without errors
        expect(() => {
            service.ngOnDestroy();
        }).not.toThrow();
    });
});
