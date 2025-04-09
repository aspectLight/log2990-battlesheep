// import { TestBed } from '@angular/core/testing';
// import { CanvasItem, CanvasTile } from '@app/interfaces/canvas.interface';
// import { BoardState, Position } from '@app/interfaces/game.interface';
// import { GameMode } from '@common/enums/game-mode.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { ItemType } from '@common/enums/item.enum';
// import { DoorState, TileType } from '@common/enums/tile.enum';
// import { BoardStateService } from './board-state.service';
// import { BoardVerifierService } from './board-verifier.service';
// import { EditionBoardService } from './edition-board.service';

// describe('EditionBoardService', () => {
//     let service: EditionBoardService;
//     // Use 'any' to avoid type errors with spies
//     let boardStateMock: unknown;
//     let verifierServiceMock: jasmine.SpyObj<BoardVerifierService>;
//     let stateSpy: jasmine.Spy;

//     const mockPosition: Position = { row: 0, col: 0 };
//     const mockItem: CanvasItem = { position: mockPosition, type: ItemType.Potion };
//     const mockTile: CanvasTile = { position: mockPosition, type: TileType.Grass };
//     const DEFAULT_GRID_SIZE = 10;

//     const mockBoardState: BoardState = {
//         tiles: [[mockTile]],
//         items: [mockItem],
//         dirtyRegions: new Set<Position>(),
//     };

//     beforeEach(() => {
//         stateSpy = jasmine.createSpy('stateSet');

//         // Create mocks for BoardStateService
//         boardStateMock = jasmine.createSpyObj<BoardStateService>('BoardStateService', [
//             'getStateSnapshot',
//             'getConfigSnapshot',
//             'findItemAtPosition',
//             'getTileAt',
//             'markAllPositionsDirty',
//             'markTileDirty',
//             'markItemDirty',
//             'getGridSize',
//         ]);

//         // Add state and config properties with function implementation
//         boardStateMock.state = jasmine.createSpy('state').and.callFake(() => mockBoardState);
//         boardStateMock.config = jasmine.createSpy('config').and.callFake(() => ({
//             gameMode: GameMode.Classic,
//             gameSize: GameSize.Small,
//         }));

//         // Mock the state.set and config.set methods
//         boardStateMock.state.set = stateSpy;
//         boardStateMock.config.set = jasmine.createSpy('configSet');

//         // Set up mock method return values
//         boardStateMock.getStateSnapshot.and.returnValue(mockBoardState);
//         boardStateMock.getConfigSnapshot.and.returnValue({
//             gameMode: GameMode.Classic,
//             gameSize: GameSize.Small,
//         });
//         boardStateMock.getGridSize.and.returnValue(DEFAULT_GRID_SIZE);
//         boardStateMock.markTileDirty.and.returnValue(Promise.resolve());
//         boardStateMock.markItemDirty.and.returnValue(Promise.resolve());
//         boardStateMock.markAllPositionsDirty.and.returnValue(Promise.resolve());

//         // Create mock for BoardVerifierService
//         verifierServiceMock = jasmine.createSpyObj('BoardVerifierService', [
//             'verifyFlagRequirement',
//             'verifySpawnPointRequirements',
//             'verifyMinimumItemsRequirements',
//             'verifyDoorRequirements',
//             'verifySurfaceRequirements',
//             'verifyAccessibility',
//         ]);

//         // Set up verifier return values
//         Object.values(verifierServiceMock).forEach((spy) => {
//             if (spy && typeof spy.and === 'object') {
//                 spy.and.returnValue(true);
//             }
//         });

//         // Configure the testing module
//         TestBed.configureTestingModule({
//             providers: [
//                 EditionBoardService,
//                 { provide: BoardStateService, useValue: boardStateMock },
//                 { provide: BoardVerifierService, useValue: verifierServiceMock },
//             ],
//         });

//         // Create the service
//         service = TestBed.inject(EditionBoardService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should return game mode correctly', () => {
//         expect(service.gameMode()).toBe(GameMode.Classic);
//     });

//     it('should add item to board', async () => {
//         const newItem: CanvasItem = { position: { row: 1, col: 1 }, type: ItemType.Trap };
//         await service.addItemToBoard(newItem);

//         // Check state was updated with new item
//         const expectedState = {
//             ...mockBoardState,
//             items: [...mockBoardState.items, newItem],
//         };

//         expect(stateSpy).toHaveBeenCalledWith(expectedState);
//         expect(boardStateMock.markItemDirty).toHaveBeenCalledWith(newItem.position);
//     });

//     it('should remove item at position', async () => {
//         // Test successful removal
//         const result = await service.removeItemAtPosition(mockPosition);
//         expect(result).toBeTrue();
//         expect(stateSpy).toHaveBeenCalled();
//         expect(boardStateMock.markItemDirty).toHaveBeenCalledWith(mockPosition);

//         // Test when no item exists
//         boardStateMock.getStateSnapshot.and.returnValue({ ...mockBoardState, items: [] });
//         const noItemResult = await service.removeItemAtPosition(mockPosition);
//         expect(noItemResult).toBeFalse();
//     });

//     it('should move an item to a new position', async () => {
//         const newPosition: Position = { row: 2, col: 2 };
//         await service.moveItem(mockItem, newPosition);

//         const expectedItems = mockBoardState.items.map((i) => (i === mockItem ? { ...i, position: newPosition } : i));

//         const expectedState = {
//             ...mockBoardState,
//             items: expectedItems,
//         };

//         expect(stateSpy).toHaveBeenCalledWith(expectedState);
//         expect(boardStateMock.markItemDirty).toHaveBeenCalledWith(mockPosition);
//         expect(boardStateMock.markItemDirty).toHaveBeenCalledWith(newPosition);
//     });

//     it('should change tile type at position', async () => {
//         const newTileType = TileType.Ice;
//         const result = await service.changeTileAt(mockPosition, newTileType);

//         // Verify state update
//         expect(stateSpy).toHaveBeenCalled();
//         expect(boardStateMock.markTileDirty).toHaveBeenCalledWith(mockPosition);
//         expect(result).toBeTrue(); // Assuming isValid returns true
//     });

//     it('should toggle tile state for doors', async () => {
//         // Set up a door tile
//         const doorTile: CanvasTile = {
//             position: mockPosition,
//             type: TileType.Door,
//             doorState: DoorState.Closed,
//         };

//         boardStateMock.getStateSnapshot.and.returnValue({
//             ...mockBoardState,
//             tiles: [[doorTile]],
//         });

//         const result = await service.toggleTileState(mockPosition);
//         expect(result).toBeTrue();

//         // Verify the door state was toggled
//         const newState = stateSpy.calls.mostRecent().args[0];
//         expect(newState.tiles[0][0].doorState).toBe(DoorState.Open);
//     });

//     it('should return false when toggling tile state for a non-door tile', async () => {
//         // Set up a non-door tile, e.g. Grass
//         const nonDoorTile: CanvasTile = {
//             position: mockPosition,
//             type: TileType.Grass,
//         };

//         boardStateMock.getStateSnapshot.and.returnValue({
//             ...mockBoardState,
//             tiles: [[nonDoorTile]],
//         });

//         const result = await service.toggleTileState(mockPosition);
//         expect(result).toBeFalse();
//     });

//     it('should check if positions are the same', () => {
//         const pos1 = { row: 1, col: 1 };
//         const pos2 = { row: 1, col: 1 };
//         const pos3 = { row: 2, col: 1 };

//         expect(service.isSamePosition(pos1, pos2)).toBeTrue();
//         expect(service.isSamePosition(pos1, pos3)).toBeFalse();
//     });

//     it('should check if position is within grid', () => {
//         const gridSize = DEFAULT_GRID_SIZE;
//         expect(service.isWithinGrid({ row: 5, col: 5 }, gridSize)).toBeTrue();
//         expect(service.isWithinGrid({ row: -1, col: 5 }, gridSize)).toBeFalse();
//         expect(service.isWithinGrid({ row: gridSize, col: 5 }, gridSize)).toBeFalse();
//     });

//     it('should find tiles by type', () => {
//         // Create mock tiles with different types
//         const mockTiles = [
//             [
//                 { position: { row: 0, col: 0 }, type: TileType.Wall },
//                 { position: { row: 0, col: 1 }, type: TileType.Grass },
//             ],
//             [
//                 { position: { row: 1, col: 0 }, type: TileType.Grass },
//                 { position: { row: 1, col: 1 }, type: TileType.Wall },
//             ],
//         ];

//         boardStateMock.getStateSnapshot.and.returnValue({
//             ...mockBoardState,
//             tiles: mockTiles,
//         });

//         boardStateMock.getGridSize.and.returnValue(2);

//         const wallPositions = service.findTilesByType(TileType.Wall);
//         expect(wallPositions).toEqual([
//             { row: 0, col: 0 },
//             { row: 1, col: 1 },
//         ]);
//     });

//     it('should clean up on destroy', () => {
//         service.ngOnDestroy();
//         expect(stateSpy).toHaveBeenCalledWith(null);
//         expect(boardStateMock.config.set).toHaveBeenCalledWith(null);
//     });

//     describe('moveItemWithValidation', () => {
//         let sourcePosition: Position;
//         let targetPosition: Position;
//         let testItem: CanvasItem;

//         beforeEach(() => {
//             sourcePosition = { row: 0, col: 0 };
//             targetPosition = { row: 1, col: 1 };
//             testItem = { position: sourcePosition, type: ItemType.Potion };

//             // Reset spies
//             boardStateMock.findItemAtPosition.calls.reset();
//         });

//         it('should return null when no item at source position', async () => {
//             // No item at source
//             boardStateMock.findItemAtPosition.and.returnValue(undefined);

//             const result = await service.moveItemWithValidation(sourcePosition, targetPosition);
//             expect(result).toBeNull();
//         });

//         it('should return null when target position is outside grid', async () => {
//             // Item exists at source
//             boardStateMock.findItemAtPosition.and.returnValue(testItem);

//             // But target is outside grid (getGridSize returns DEFAULT_GRID_SIZE = 10)
//             const outsidePosition: Position = { row: 15, col: 15 };

//             const result = await service.moveItemWithValidation(sourcePosition, outsidePosition);
//             expect(result).toBeNull();
//         });

//         it('should use findMovedItemPosition when target has an obstacle (wall)', async () => {
//             // Setup mocks for findItemAtPosition
//             boardStateMock.findItemAtPosition.and.callFake((pos: Position) => {
//                 if (pos.row === sourcePosition.row && pos.col === sourcePosition.col) {
//                     return testItem;
//                 }
//                 return undefined;
//             });

//             // Setup wall at target position
//             boardStateMock.getTileAt.and.returnValue({ type: TileType.Wall, position: targetPosition });

//             // Mock findMovedItemPosition to return an alternate position
//             const alternatePosition: Position = { row: 2, col: 2 };
//             spyOn(service, 'findMovedItemPosition').and.returnValue(alternatePosition);

//             const result = await service.moveItemWithValidation(sourcePosition, targetPosition);

//             // Should return the alternate position
//             expect(result).toEqual(alternatePosition);
//             expect(service.findMovedItemPosition).toHaveBeenCalledWith(testItem, sourcePosition, targetPosition);
//         });

//         it('should successfully move an item to a valid position', async () => {
//             // Setup source item
//             boardStateMock.findItemAtPosition.and.callFake((pos: Position) => {
//                 if (pos.row === sourcePosition.row && pos.col === sourcePosition.col) {
//                     return testItem;
//                 }
//                 return undefined;
//             });

//             // Setup target with valid tile and no existing item
//             boardStateMock.getTileAt.and.returnValue({ type: TileType.Grass, position: targetPosition });

//             // Spy on the methods that will be called
//             const removeItemSpy = spyOn(service, 'removeItemAtPosition').and.returnValue(Promise.resolve(true));
//             const addItemSpy = spyOn(service, 'addItemToBoard').and.returnValue(Promise.resolve());

//             const result = await service.moveItemWithValidation(sourcePosition, targetPosition);

//             // Should return the target position
//             expect(result).toEqual(targetPosition);
//             expect(removeItemSpy).toHaveBeenCalledWith(sourcePosition);
//             expect(addItemSpy).toHaveBeenCalledWith({
//                 type: testItem.type,
//                 position: targetPosition,
//             });
//         });

//         it('should return null when item removal fails', async () => {
//             // Setup source item
//             boardStateMock.findItemAtPosition.and.callFake((pos: Position) => {
//                 if (pos.row === sourcePosition.row && pos.col === sourcePosition.col) {
//                     return testItem;
//                 }
//                 return undefined;
//             });

//             // Setup target with valid tile
//             boardStateMock.getTileAt.and.returnValue({ type: TileType.Grass, position: targetPosition });

//             // Make removeItemAtPosition fail
//             spyOn(service, 'removeItemAtPosition').and.returnValue(Promise.resolve(false));
//             const addItemSpy = spyOn(service, 'addItemToBoard');

//             const result = await service.moveItemWithValidation(sourcePosition, targetPosition);

//             // Should return null and not add a new item
//             expect(result).toBeNull();
//             expect(addItemSpy).not.toHaveBeenCalled();
//         });
//     });

//     describe('findMovedItemPosition', () => {
//         let sourcePosition: Position;
//         let targetPosition: Position;
//         let testItem: CanvasItem;

//         beforeEach(() => {
//             sourcePosition = { row: 0, col: 0 };
//             targetPosition = { row: 1, col: 1 };
//             testItem = { position: sourcePosition, type: ItemType.Potion };

//             // Reset spies
//             boardStateMock.findItemAtPosition.calls.reset();
//         });

//         it('should return target position if target has same item type', () => {
//             // Setup target with same item type
//             const targetItem = { position: targetPosition, type: testItem.type };
//             boardStateMock.findItemAtPosition.and.callFake((pos: Position) => {
//                 if (pos.row === targetPosition.row && pos.col === targetPosition.col) {
//                     return targetItem;
//                 }
//                 return undefined;
//             });

//             const result = service.findMovedItemPosition(testItem, sourcePosition, targetPosition);
//             expect(result).toEqual(targetPosition);
//         });

//         it('should search in a 5x5 grid around target for same item type', () => {
//             // No item at target
//             boardStateMock.findItemAtPosition.and.callFake((pos: Position) => {
//                 // No item at target
//                 if (pos.row === targetPosition.row && pos.col === targetPosition.col) {
//                     return undefined;
//                 }

//                 // But there's a matching item at position (3,3)
//                 const nearbyPosition = { row: 3, col: 3 };
//                 if (pos.row === nearbyPosition.row && pos.col === nearbyPosition.col) {
//                     return { position: nearbyPosition, type: testItem.type };
//                 }

//                 return undefined;
//             });

//             const result = service.findMovedItemPosition(testItem, sourcePosition, targetPosition);
//             expect(result).toEqual({ row: 3, col: 3 });
//         });

//         it('should return null if no suitable position found', () => {
//             // No items found anywhere
//             boardStateMock.findItemAtPosition.and.returnValue(undefined);

//             const result = service.findMovedItemPosition(testItem, sourcePosition, targetPosition);
//             expect(result).toBeNull();
//         });

//         it('should not return the source position when searching for nearby items', () => {
//             // Setup with only the source item
//             boardStateMock.findItemAtPosition.and.callFake((pos: Position) => {
//                 if (pos.row === sourcePosition.row && pos.col === sourcePosition.col) {
//                     return testItem;
//                 }
//                 return undefined;
//             });

//             const result = service.findMovedItemPosition(testItem, sourcePosition, targetPosition);
//             expect(result).toBeNull();
//         });
//     });
// });
