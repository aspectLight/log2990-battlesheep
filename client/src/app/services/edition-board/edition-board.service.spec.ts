/* eslint-disable max-lines */
/* import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardConfig, BoardState, BoardValidationState } from '@app/interfaces/game/board.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { BoardVerifierService } from '@app/services/board-verifier/board-verifier.service';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { EditionBoardService } from './edition-board.service';

fdescribe('EditionBoardService', () => {
    let service: EditionBoardService;
    let boardStateSpy: jasmine.SpyObj<BoardStateService>;
    let boardVerifierSpy: jasmine.SpyObj<BoardVerifierService>;

    // Test data
    const testItem: CanvasItem = { id: 'item1', type: ItemType.Potion, position: { row: 1, col: 1 } };

    // Constants
    const GRID_SIZE = 10;
    const SMALL_GRID_SIZE = 5;

    // Create mock tiles function
    function createMockTiles(size: number): CanvasTile[][] {
        const tiles: CanvasTile[][] = [];
        for (let i = 0; i < size; i++) {
            tiles[i] = [];
            for (let j = 0; j < size; j++) {
                tiles[i][j] = { type: TileType.Grass, position: { row: i, col: j } };
            }
        }
        // Add a door for testing door-related functions
        if (tiles.length > 2) {
            tiles[2][2] = { type: TileType.Door, doorState: DoorState.Closed, position: { row: 2, col: 2 } };
        }
        return tiles;
    }

    // Mock state signals
    const mockBoardState = {
        tiles: createMockTiles(GRID_SIZE),
        items: [testItem],
        dirtyRegions: new Set<Position>(),
    };

    const mockBoardConfig = {
        gameMode: GameMode.Classic,
        gameSize: GameSize.Small,
        tiles: createMockTiles(GRID_SIZE),
        items: [testItem],
    };

    const mockCTFConfig = {
        gameMode: GameMode.CaptureTheFlag,
        gameSize: GameSize.Small,
        tiles: createMockTiles(GRID_SIZE),
        items: [testItem],
    };

    const mockDirtyTiles = signal<Set<Position>>(new Set<Position>());
    const mockDirtyItems = signal<Set<Position>>(new Set<Position>());

    // We need separate signals to properly mock isInitialized
    const mockStateSignal = signal<BoardState | null>(mockBoardState);
    const mockConfigSignal = signal<BoardConfig | null>(mockBoardConfig);

    beforeEach(() => {
        boardStateSpy = jasmine.createSpyObj(
            'BoardStateService',
            [
                'getStateSnapshot',
                'getConfigSnapshot',
                'markItemDirty',
                'markTileDirty',
                'findItemAtPosition',
                'getGridSize',
                'getTileAt',
                'markAllPositionsDirty',
            ],
            {
                state: mockStateSignal,
                config: mockConfigSignal,
                dirtyTiles: mockDirtyTiles,
                dirtyItems: mockDirtyItems,
            },
        );

        boardVerifierSpy = jasmine.createSpyObj('BoardVerifierService', [
            'verifyFlagRequirement',
            'verifySpawnPointRequirements',
            'verifyMinimumItemsRequirements',
            'verifyDoorRequirements',
            'verifySurfaceRequirements',
            'verifyAccessibility',
        ]);

        // Setup default spy responses
        boardStateSpy.getStateSnapshot.and.returnValue(mockBoardState);
        boardStateSpy.getConfigSnapshot.and.returnValue(mockBoardConfig);
        boardStateSpy.markItemDirty.and.returnValue(Promise.resolve());
        boardStateSpy.markTileDirty.and.returnValue(Promise.resolve());
        boardStateSpy.getGridSize.and.returnValue(GRID_SIZE);
        boardStateSpy.findItemAtPosition.and.callFake((position: Position) => {
            const items = mockBoardState.items;
            return items.find((item) => item.position.row === position.row && item.position.col === position.col) as CanvasItem | undefined;
        });
        boardStateSpy.getTileAt.and.callFake((position: Position) => {
            const tiles = mockBoardState.tiles;
            if (tiles[position.row] && tiles[position.row][position.col]) {
                return tiles[position.row][position.col];
            }
            return { type: TileType.Grass, position };
        });

        // Setup validation to pass by default
        boardVerifierSpy.verifyFlagRequirement.and.returnValue(true);
        boardVerifierSpy.verifySpawnPointRequirements.and.returnValue(true);
        boardVerifierSpy.verifyMinimumItemsRequirements.and.returnValue(true);
        boardVerifierSpy.verifyDoorRequirements.and.returnValue(true);
        boardVerifierSpy.verifySurfaceRequirements.and.returnValue(true);
        boardVerifierSpy.verifyAccessibility.and.returnValue(true);

        TestBed.configureTestingModule({
            providers: [
                EditionBoardService,
                { provide: BoardStateService, useValue: boardStateSpy },
                { provide: BoardVerifierService, useValue: boardVerifierSpy },
            ],
        });

        service = TestBed.inject(EditionBoardService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('gameMode', () => {
        it('should return the game mode from config', () => {
            // Set up mock config with CTF game mode
            boardStateSpy.getConfigSnapshot.and.returnValue(mockCTFConfig);

            // Update the signal value since isInitialized checks it
            mockConfigSignal.set(mockCTFConfig);

            expect(service.gameMode()).toBe(GameMode.CaptureTheFlag);
        });
    });

    describe('validationState', () => {
        it('should return null when not initialized', () => {
            // Set signal values to null for isInitialized check
            mockStateSignal.set(null);
            expect(service.validationState()).toBeNull();
        });

        it('should return validation state from verifier service', () => {
            boardVerifierSpy.verifyFlagRequirement.and.returnValue(true);
            boardVerifierSpy.verifySpawnPointRequirements.and.returnValue(false);

            const validationState = service.validationState() as BoardValidationState;

            // Check that the validation state uses correct property names
            expect(validationState.flagRequirement).toBeTrue();
            expect(validationState.minimumItemsRequirements).toBeTrue();
            expect(validationState.spawnPointRequirements).toBeFalse();
            expect(boardVerifierSpy.verifyFlagRequirement).toHaveBeenCalled();
            expect(boardVerifierSpy.verifySpawnPointRequirements).toHaveBeenCalled();
        });
    });

    describe('isValid', () => {
        it('should return false when not initialized', () => {
            // Set signal values to null for isInitialized check
            mockStateSignal.set(null);
            expect(service.isValid()).toBeFalse();
        });

        it('should return true when all validations pass', () => {
            expect(service.isValid()).toBeTrue();
        });

        it('should return false when any validation fails', () => {
            boardVerifierSpy.verifySpawnPointRequirements.and.returnValue(false);
            expect(service.isValid()).toBeFalse();
        });
    });

    describe('addItemToBoard', () => {
        it('should add item to board state and mark position as dirty', async () => {
            const newItem: CanvasItem = { id: 'new-item', type: ItemType.Flag, position: { row: 2, col: 2 } };

            await service.addItemToBoard(newItem);

            // Verify state is updated with new item appended
            const newState = mockBoardState;
            expect(newState.items.some((item) => item.id === newItem.id)).toBeTrue();

            // Verify position is marked dirty
            expect(boardStateSpy.markItemDirty).toHaveBeenCalledWith(newItem.position);
        });
    });

    describe('moveItem', () => {
        it('should update item position and mark both old and new positions as dirty', async () => {
            const oldPosition = { ...testItem.position };
            const newPosition = { row: 3, col: 3 };

            await service.moveItem(testItem, newPosition);

            // Verify state is updated with new position
            const updatedItem = mockBoardState.items.find((item) => item.id === testItem.id);
            expect(updatedItem?.position).toEqual(newPosition);

            // Verify both positions are marked dirty
            expect(boardStateSpy.markItemDirty).toHaveBeenCalledWith(oldPosition);
            expect(boardStateSpy.markItemDirty).toHaveBeenCalledWith(newPosition);
        });
    });

    describe('removeItemAtPosition', () => {
        it('should remove item from board state and mark position as dirty', async () => {
            const result = await service.removeItemAtPosition(testItem.position);

            // Verify state is updated with item removed
            const newState = mockBoardState;
            expect(newState.items.some((item) => item.id === testItem.id)).toBeFalse();

            // Verify position is marked dirty and result is true
            expect(boardStateSpy.markItemDirty).toHaveBeenCalledWith(testItem.position);
            expect(result).toBeTrue();
        });

        it('should return false when no item is found at position', async () => {
            const nonExistentPosition = { row: 5, col: 5 };

            const result = await service.removeItemAtPosition(nonExistentPosition);

            // Verify result is false
            expect(result).toBeFalse();
            expect(boardStateSpy.markItemDirty).not.toHaveBeenCalledWith(nonExistentPosition);
        });
    });

    describe('changeTileAt', () => {
        beforeEach(() => {
            // Ensure we have a non-null state for these tests
            const currentState = mockBoardState;
            if (currentState) {
                boardStateSpy.getStateSnapshot.and.returnValue(currentState);
            }
        });

        it('should update tile type and mark position as dirty', async () => {
            const position = { row: 0, col: 0 };
            const newType = TileType.Wall;

            await service.changeTileAt(position, newType);

            // Verify position is marked dirty
            expect(boardStateSpy.markTileDirty).toHaveBeenCalledWith(position);
        });

        it('should add doorState when changing to a door', async () => {
            const position = { row: 0, col: 0 };

            await service.changeTileAt(position, TileType.Door);

            // Verify door state is added when changing to a door
            const updatedState = mockBoardState;
            if (updatedState) {
                const updatedTile = updatedState.tiles[position.row][position.col];
                expect(updatedTile.type).toBe(TileType.Door);
                expect(updatedTile.doorState).toBe(DoorState.Closed);
            }
        });
    });

    describe('toggleTileState', () => {
        beforeEach(() => {
            // Set up a tile with a door for testing
            const currentState = mockBoardState;
            if (currentState) {
                currentState.tiles[1][1] = { type: TileType.Door, doorState: DoorState.Closed, position: { row: 1, col: 1 } };
                boardStateSpy.getStateSnapshot.and.returnValue(currentState);
            }
        });

        it('should toggle door state and mark position as dirty', async () => {
            const position = { row: 1, col: 1 };

            await service.toggleTileState(position);

            // Verify state is updated correctly
            const updatedState = mockBoardState;
            if (updatedState) {
                const updatedTile = updatedState.tiles[position.row][position.col];
                expect(updatedTile.doorState).toBe(DoorState.Open);
            }

            // Verify position is marked dirty
            expect(boardStateSpy.markTileDirty).toHaveBeenCalledWith(position);
        });

        it('should return false for non-door tiles', async () => {
            const position = { row: 0, col: 0 };

            const result = await service.toggleTileState(position);

            expect(result).toBeFalse();
        });
    });

    describe('moveItemWithValidation', () => {
        const mockItem = { id: 'source-item', type: ItemType.Potion, position: { row: 1, col: 1 } };

        beforeEach(() => {
            // Setup findItemAtPosition
            boardStateSpy.findItemAtPosition.and.callFake((position: Position) => {
                if (position.row === 1 && position.col === 1) {
                    return mockItem as CanvasItem;
                }
                return undefined;
            });

            // Setup getTileAt to return grass by default (accessible)
            boardStateSpy.getTileAt.and.returnValue({ type: TileType.Grass, position: { row: 2, col: 2 } });

            // Set up spies for service methods we want to track
            spyOn(service, 'isWithinGrid').and.returnValue(true);
        });

        it('should return null if no item is found at source position', async () => {
            // Override findItemAtPosition to always return undefined
            boardStateSpy.findItemAtPosition.and.returnValue(undefined);

            const result = await service.moveItemWithValidation({ row: 1, col: 1 }, { row: 2, col: 2 });

            expect(result).toBeNull();
        });

        it('should return null if target position is outside grid', async () => {
            // Override isWithinGrid to return false
            (service.isWithinGrid as jasmine.Spy).and.returnValue(false);

            const result = await service.moveItemWithValidation({ row: 1, col: 1 }, { row: -1, col: -1 });

            expect(result).toBeNull();
        });

        it('should handle wall/door tile blocks by finding moved item position', async () => {
            // Setup getTileAt to return a wall (blocked)
            boardStateSpy.getTileAt.and.returnValue({ type: TileType.Wall, position: { row: 2, col: 2 } });

            // Setup findMovedItemPosition to return a specific position
            spyOn(service, 'findMovedItemPosition').and.returnValue({ row: 3, col: 3 });

            const result = await service.moveItemWithValidation({ row: 1, col: 1 }, { row: 2, col: 2 });

            expect(result).toEqual({ row: 3, col: 3 });
            expect(service.findMovedItemPosition).toHaveBeenCalled();
        });

        it('should return null if item cannot be removed', async () => {
            // Spy on removeItemAtPosition
            spyOn(service, 'removeItemAtPosition').and.returnValue(Promise.resolve(false));

            const result = await service.moveItemWithValidation({ row: 1, col: 1 }, { row: 2, col: 2 });

            expect(result).toBeNull();
            expect(service.removeItemAtPosition).toHaveBeenCalledWith({ row: 1, col: 1 });
        });

        it('should add item to new position and return target position', async () => {
            // Spy on removeItemAtPosition and addItemToBoard
            spyOn(service, 'removeItemAtPosition').and.returnValue(Promise.resolve(true));
            spyOn(service, 'addItemToBoard').and.returnValue(Promise.resolve());

            const result = await service.moveItemWithValidation({ row: 1, col: 1 }, { row: 2, col: 2 });

            expect(result).toEqual({ row: 2, col: 2 });
            expect(service.removeItemAtPosition).toHaveBeenCalledWith({ row: 1, col: 1 });
            expect(service.addItemToBoard).toHaveBeenCalled();
        });
    });

    describe('findMovedItemPosition', () => {
        it('should return target position if same item type is already there', () => {
            const sourcePosition = { row: 1, col: 1 };
            const targetPosition = { row: 2, col: 2 };
            const targetItem = { ...testItem, position: targetPosition };

            boardStateSpy.findItemAtPosition.and.callFake((pos) => {
                if (pos.row === targetPosition.row && pos.col === targetPosition.col) {
                    return targetItem;
                }
                return undefined;
            });

            const result = service.findMovedItemPosition(testItem, sourcePosition, targetPosition);

            expect(result).toEqual(targetPosition);
        });

        it('should find nearby item of same type within 2 cell radius', () => {
            const sourcePosition = { row: 1, col: 1 };
            const targetPosition = { row: 5, col: 5 };
            const nearbyPosition = { row: 4, col: 4 }; // Within 2 cells of target
            const nearbyItem = { ...testItem, position: nearbyPosition };

            boardStateSpy.findItemAtPosition.and.callFake((pos) => {
                if (pos.row === nearbyPosition.row && pos.col === nearbyPosition.col) {
                    return nearbyItem;
                }
                return undefined;
            });

            const result = service.findMovedItemPosition(testItem, sourcePosition, targetPosition);

            expect(result).toEqual(nearbyPosition);
        });

        it('should return null if no nearby items of same type are found', () => {
            const sourcePosition = { row: 1, col: 1 };
            const targetPosition = { row: 5, col: 5 };

            // No items found
            boardStateSpy.findItemAtPosition.and.returnValue(undefined);

            const result = service.findMovedItemPosition(testItem, sourcePosition, targetPosition);

            expect(result).toBeNull();
        });
    });

    describe('isSamePosition', () => {
        it('should return true for identical positions', () => {
            const pos1 = { row: 3, col: 4 };
            const pos2 = { row: 3, col: 4 };

            const result = service.isSamePosition(pos1, pos2);

            expect(result).toBeTrue();
        });

        it('should return false for different positions', () => {
            const pos1 = { row: 3, col: 4 };
            const pos2 = { row: 3, col: 5 };

            const result = service.isSamePosition(pos1, pos2);

            expect(result).toBeFalse();
        });
    });

    describe('isWithinGrid', () => {
        it('should return true for positions within grid', () => {
            const pos = { row: 3, col: 4 };
            const gridSize = GRID_SIZE;

            const result = service.isWithinGrid(pos, gridSize);

            expect(result).toBeTrue();
        });

        it('should return false for positions outside grid', () => {
            const invalidPositions = [
                { row: -1, col: 4 },
                { row: 10, col: 4 },
                { row: 3, col: -1 },
                { row: 3, col: 10 },
            ];
            const gridSize = GRID_SIZE;

            invalidPositions.forEach((pos) => {
                const result = service.isWithinGrid(pos, gridSize);
                expect(result).toBeFalse();
            });
        });
    });

    describe('findTilesByType', () => {
        it('should return empty array when not initialized', () => {
            // Set signal values to null for isInitialized check
            mockStateSignal.set(null);

            const result = service.findTilesByType(TileType.Door);
            expect(result).toEqual([]);
        });

        it('should return positions of tiles matching the specified type', () => {
            // Create tiles with a door at position 2,2
            const mockTiles = createMockTiles(SMALL_GRID_SIZE);

            // Update the mock state with our tiles
            const updatedState = {
                ...mockBoardState,
                tiles: mockTiles,
            };

            // Set the state for both snapshot and signal
            boardStateSpy.getStateSnapshot.and.returnValue(updatedState);
            mockStateSignal.set(updatedState);

            const doorPositions = service.findTilesByType(TileType.Door);
            expect(doorPositions.length).toBe(1);
            expect(doorPositions[0]).toEqual({ row: 2, col: 2 });
        });
    });

    describe('ngOnDestroy', () => {
        it('should reset board when destroyed', () => {
            // Create spies to check if state and config are reset
            spyOn(boardStateSpy.state, 'set');
            spyOn(boardStateSpy.config, 'set');

            service.ngOnDestroy();

            expect(boardStateSpy.state.set).toHaveBeenCalledWith(null);
            expect(boardStateSpy.config.set).toHaveBeenCalledWith(null);
        });
    });
});

*/
