// /* eslint-disable @typescript-eslint/no-explicit-any */
// /* eslint-disable max-lines */
// import { signal, Signal } from '@angular/core';
// import { fakeAsync, TestBed, tick } from '@angular/core/testing';
// import { CanvasItem } from '@app/interfaces/canvas.interface';
// import { ContainerItem, Position } from '@app/interfaces/game.interface';
// import { BoardStateService } from '@app/services/board-state/board-state.service';

// import { ContainerService } from '@app/services/container/container.service';
// import { EditionBoardService } from '@app/services/edition-board/edition-board.service';
// import { GameMode } from '@common/enums/game-mode.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { ItemType } from '@common/enums/item.enum';
// import { TileType } from '@common/enums/tile.enum';
// import { BoardContainerMediator } from './board-container-mediator.service';

// const GRID_SIZE = 8;
// const MAX_DISTANCE = 2;
// const DEFAULT_STOCK = 2;
// const MOCK_ROW = 1;
// const MOCK_COL = 1;
// const VALID_ROW = 2;
// const VALID_COL = 2;

// describe('BoardContainerMediator', () => {
//     let mediator: BoardContainerMediator;
//     let boardServiceSpy: jasmine.SpyObj<EditionBoardService>;
//     let containerServiceSpy: jasmine.SpyObj<ContainerService>;
//     let boardStateServiceSpy: jasmine.SpyObj<BoardStateService>;

//     const mockPosition: Position = { row: MOCK_ROW, col: MOCK_COL };
//     const mockItem: CanvasItem = { type: ItemType.Bone, position: mockPosition };
//     const mockContainerItems: ContainerItem[] = [
//         { type: ItemType.Bone, stock: DEFAULT_STOCK },
//         { type: ItemType.SpawnPoint, stock: DEFAULT_STOCK },
//     ];

//     beforeEach(() => {
//         boardServiceSpy = jasmine.createSpyObj('EditionBoardService', ['addItemToBoard', 'removeItemAtPosition', 'isWithinGrid']);

//         containerServiceSpy = jasmine.createSpyObj('ContainerService', ['initialize', 'addItem', 'removeItem']);

//         // Create a mock signal for containerService.items
//         const itemsSignal = signal(mockContainerItems);
//         Object.defineProperty(containerServiceSpy, 'items', {
//             get: () => itemsSignal as Signal<ContainerItem[]>,
//         });

//         boardStateServiceSpy = jasmine.createSpyObj('BoardStateService', ['initialize', 'findItemAtPosition', 'getTileAt', 'gameSize']);

//         // Mock default behaviors
//         boardStateServiceSpy.gameSize.and.returnValue(GameSize.Small);
//         boardStateServiceSpy.initialize.and.returnValue(Promise.resolve());
//         boardServiceSpy.addItemToBoard.and.returnValue(Promise.resolve());
//         boardServiceSpy.removeItemAtPosition.and.returnValue(Promise.resolve(true));
//         boardServiceSpy.isWithinGrid.and.returnValue(true);

//         TestBed.configureTestingModule({
//             providers: [
//                 BoardContainerMediator,
//                 { provide: EditionBoardService, useValue: boardServiceSpy },
//                 { provide: ContainerService, useValue: containerServiceSpy },
//                 { provide: BoardStateService, useValue: boardStateServiceSpy },
//             ],
//         });

//         mediator = TestBed.inject(BoardContainerMediator);
//     });

//     it('should be created', () => {
//         expect(mediator).toBeTruthy();
//     });

//     describe('initialize', () => {
//         it('should initialize services with config', fakeAsync(() => {
//             const configs = [
//                 { gameMode: GameMode.Classic, gameSize: GameSize.Small, tiles: [], items: [] },
//                 { gameMode: GameMode.Classic, gameSize: GameSize.Small },
//             ];

//             configs.forEach((config) => {
//                 mediator.initialize(config);
//                 tick();

//                 expect(boardStateServiceSpy.initialize).toHaveBeenCalledWith({
//                     gameMode: config.gameMode,
//                     gameSize: config.gameSize,
//                     tiles: config.tiles,
//                     items: config.items,
//                 });
//                 expect(containerServiceSpy.initialize).toHaveBeenCalled();
//             });
//         }));
//     });

//     it('should return container items signal', () => {
//         expect(mediator.getContainerItems()()).toEqual(mockContainerItems);
//     });

//     describe('removeItem', () => {
//         it('should handle item removal scenarios', fakeAsync(() => {
//             // Scenario 1: Item exists and is successfully removed
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);
//             boardServiceSpy.removeItemAtPosition.and.returnValue(Promise.resolve(true));

//             mediator.removeItem(mockPosition);
//             tick();

//             expect(boardServiceSpy.removeItemAtPosition).toHaveBeenCalledWith(mockPosition);
//             expect(containerServiceSpy.addItem).toHaveBeenCalledWith(ItemType.Bone);

//             // Reset spies
//             boardServiceSpy.removeItemAtPosition.calls.reset();
//             containerServiceSpy.addItem.calls.reset();

//             // Scenario 2: No item at position
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);

//             mediator.removeItem(mockPosition);
//             tick();

//             expect(boardServiceSpy.removeItemAtPosition).not.toHaveBeenCalled();
//             expect(containerServiceSpy.addItem).not.toHaveBeenCalled();

//             // Reset spies
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);

//             // Scenario 3: Removal fails
//             boardServiceSpy.removeItemAtPosition.and.returnValue(Promise.resolve(false));

//             mediator.removeItem(mockPosition);
//             tick();

//             expect(boardServiceSpy.removeItemAtPosition).toHaveBeenCalledWith(mockPosition);
//             expect(containerServiceSpy.addItem).not.toHaveBeenCalled();
//         }));
//     });

//     describe('moveItem', () => {
//         const sourcePosition: Position = { row: MOCK_ROW, col: MOCK_COL };
//         const targetPosition: Position = { row: VALID_ROW, col: VALID_COL };
//         const validPosition: Position = { row: 3, col: 3 };

//         it('should handle valid item moves', fakeAsync(() => {
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);
//             boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Grass, position: targetPosition });
//             spyOn<any>(mediator, 'isValidPosition').and.returnValue(true);

//             mediator.moveItem(sourcePosition, targetPosition);
//             tick();

//             expect(boardServiceSpy.removeItemAtPosition).toHaveBeenCalledWith(sourcePosition);
//             expect(boardServiceSpy.addItemToBoard).toHaveBeenCalledWith({
//                 type: ItemType.Bone,
//                 position: targetPosition,
//             });
//         }));

//         it('should handle invalid move scenarios', fakeAsync(() => {
//             // Scenario 1: No item at source
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);

//             mediator.moveItem(sourcePosition, targetPosition);
//             tick();

//             expect(boardServiceSpy.removeItemAtPosition).not.toHaveBeenCalled();
//             expect(boardServiceSpy.addItemToBoard).not.toHaveBeenCalled();

//             // Reset spies
//             boardServiceSpy.removeItemAtPosition.calls.reset();
//             boardServiceSpy.addItemToBoard.calls.reset();

//             // Scenario 2: Invalid target with no valid alternatives
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);
//             boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Wall, position: targetPosition });
//             spyOn<any>(mediator, 'findNearestValidPosition').and.returnValue(null);

//             mediator.moveItem(sourcePosition, targetPosition);
//             tick();

//             expect(boardServiceSpy.removeItemAtPosition).not.toHaveBeenCalled();
//             expect(boardServiceSpy.addItemToBoard).not.toHaveBeenCalled();

//             // Reset spies
//             boardServiceSpy.removeItemAtPosition.calls.reset();
//             boardServiceSpy.addItemToBoard.calls.reset();

//             // Scenario 3: Invalid target with valid alternative
//             (mediator as any).findNearestValidPosition.and.returnValue(validPosition);
//             boardStateServiceSpy.getTileAt.withArgs(validPosition).and.returnValue({ type: TileType.Grass, position: validPosition });

//             mediator.moveItem(sourcePosition, targetPosition);
//             tick();

//             expect(boardServiceSpy.removeItemAtPosition).toHaveBeenCalledWith(sourcePosition);
//             expect(boardServiceSpy.addItemToBoard).toHaveBeenCalledWith({
//                 type: ItemType.Bone,
//                 position: validPosition,
//             });

//             // Reset spies
//             boardServiceSpy.removeItemAtPosition.calls.reset();
//             boardServiceSpy.addItemToBoard.calls.reset();

//             // Scenario 4: Valid target but removal fails
//             spyOn<any>(mediator, 'isValidPosition').and.returnValue(true);
//             boardServiceSpy.removeItemAtPosition.and.returnValue(Promise.resolve(false));

//             mediator.moveItem(sourcePosition, targetPosition);
//             tick();

//             expect(boardServiceSpy.removeItemAtPosition).toHaveBeenCalledWith(sourcePosition);
//             expect(boardServiceSpy.addItemToBoard).not.toHaveBeenCalled();
//         }));
//     });

//     describe('dropItem', () => {
//         it('should handle item drop scenarios', fakeAsync(() => {
//             const position: Position = { row: MOCK_ROW, col: MOCK_COL };

//             // Scenario 1: Valid drop
//             boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Grass, position });
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);

//             mediator.dropItem(ItemType.Bone, position);
//             tick();

//             expect(boardServiceSpy.addItemToBoard).toHaveBeenCalledWith({
//                 type: ItemType.Bone,
//                 position,
//             });
//             expect(containerServiceSpy.removeItem).toHaveBeenCalledWith(ItemType.Bone);

//             // Reset spies
//             boardServiceSpy.addItemToBoard.calls.reset();
//             containerServiceSpy.removeItem.calls.reset();

//             // Test invalid scenarios with different tile types and existing items
//             const invalidScenarios = [
//                 { tileType: TileType.Wall, hasItem: false },
//                 { tileType: TileType.Door, hasItem: false },
//                 { tileType: TileType.Grass, hasItem: true },
//             ];

//             invalidScenarios.forEach((scenario) => {
//                 boardStateServiceSpy.getTileAt.and.returnValue({ type: scenario.tileType, position });
//                 boardStateServiceSpy.findItemAtPosition.and.returnValue(scenario.hasItem ? mockItem : undefined);

//                 mediator.dropItem(ItemType.Bone, position);
//                 tick();

//                 expect(boardServiceSpy.addItemToBoard).not.toHaveBeenCalled();
//                 expect(containerServiceSpy.removeItem).not.toHaveBeenCalled();
//             });
//         }));
//     });

//     describe('private methods', () => {
//         describe('container configuration', () => {
//             it('should create container config with correct item stocks', () => {
//                 const configs = [
//                     {
//                         gameMode: GameMode.Classic,
//                         gameSize: GameSize.Small,
//                         items: [{ type: ItemType.Bone, position: { row: 0, col: 0 } }],
//                     },
//                     {
//                         gameMode: GameMode.CaptureTheFlag,
//                         gameSize: GameSize.Small,
//                         items: [],
//                     },
//                 ];

//                 configs.forEach((config) => {
//                     const result = (mediator as any).createContainerConfig(config);

//                     expect(result.items.length).toBeGreaterThan(0);

//                     // Check specific items based on game mode
//                     const boneItem = result.items.find((item: ContainerItem) => item.type === ItemType.Bone);
//                     expect(boneItem).toBeDefined();

//                     const flagItem = result.items.find((item: ContainerItem) => item.type === ItemType.Flag);
//                     if (config.gameMode === GameMode.CaptureTheFlag) {
//                         expect(flagItem).toBeDefined();
//                         expect(flagItem.stock).toBe(2);
//                     } else {
//                         if (flagItem) {
//                             expect(flagItem.stock).toBe(0);
//                         }
//                     }
//                 });
//             });

//             it('should count existing items correctly', () => {
//                 const boardConfig = {
//                     gameMode: GameMode.Classic,
//                     gameSize: GameSize.Small,
//                     items: [
//                         { type: ItemType.Bone, position: { row: 0, col: 0 } },
//                         { type: ItemType.Bone, position: { row: 0, col: 1 } },
//                         { type: ItemType.SpawnPoint, position: { row: 1, col: 0 } },
//                     ],
//                 };

//                 const result = (mediator as any).countExistingItems(boardConfig);

//                 expect(result.get(ItemType.Bone)).toBe(2);
//                 expect(result.get(ItemType.SpawnPoint)).toBe(1);
//                 expect(result.get(ItemType.Trap)).toBe(0);

//                 // Test with undefined items
//                 const emptyConfig = { gameMode: GameMode.Classic, gameSize: GameSize.Small };
//                 const emptyResult = (mediator as any).countExistingItems(emptyConfig);

//                 Object.values(ItemType).forEach((type) => {
//                     expect(emptyResult.get(type as ItemType)).toBe(0);
//                 });
//             });

//             // Nouveaux tests pour countExistingItems
//             it('should handle null or invalid item types in countExistingItems', () => {
//                 const boardConfig = {
//                     gameMode: GameMode.Classic,
//                     gameSize: GameSize.Small,
//                     items: [
//                         { type: null as any as ItemType, position: { row: 0, col: 0 } },
//                         { type: undefined as any as ItemType, position: { row: 0, col: 1 } },
//                         { type: 'InvalidType' as any as ItemType, position: { row: 1, col: 0 } },
//                     ],
//                 };

//                 const result = (mediator as any).countExistingItems(boardConfig);

//                 // Vérifier que tous les types d'items valides sont initialisés à 0
//                 Object.values(ItemType).forEach((type) => {
//                     expect(result.get(type as ItemType)).toBe(0);
//                 });
//             });

//             it('should handle mixed valid and invalid items in countExistingItems', () => {
//                 const boardConfig = {
//                     gameMode: GameMode.Classic,
//                     gameSize: GameSize.Small,
//                     items: [
//                         { type: ItemType.Bone, position: { row: 0, col: 0 } },
//                         { type: null as any as ItemType, position: { row: 0, col: 1 } },
//                         { type: ItemType.SpawnPoint, position: { row: 1, col: 0 } },
//                     ],
//                 };

//                 const result = (mediator as any).countExistingItems(boardConfig);

//                 expect(result.get(ItemType.Bone)).toBe(1);
//                 expect(result.get(ItemType.SpawnPoint)).toBe(1);
//             });

//             it('should calculate available items correctly for different game modes', () => {
//                 const configs = [
//                     { gameMode: GameMode.Classic, gameSize: GameSize.Small },
//                     { gameMode: GameMode.CaptureTheFlag, gameSize: GameSize.Small },
//                 ];

//                 const itemCounts = new Map<ItemType, number>();
//                 Object.values(ItemType).forEach((type) => itemCounts.set(type as ItemType, 0));

//                 configs.forEach((config) => {
//                     const result = (mediator as any).calculateAvailableItems(config, itemCounts);

//                     if (config.gameMode === GameMode.CaptureTheFlag) {
//                         expect(result.some((item: ContainerItem) => item.type === ItemType.Flag)).toBeTrue();
//                     } else {
//                         expect(result.some((item: ContainerItem) => item.type === ItemType.Flag && item.stock > 0)).toBeFalse();
//                     }
//                 });
//             });

//             it('should calculate item stock correctly for different types', () => {
//                 const itemTypes = Object.values(ItemType);
//                 const configs = [
//                     { gameMode: GameMode.Classic, gameSize: GameSize.Small },
//                     { gameMode: GameMode.CaptureTheFlag, gameSize: GameSize.Small },
//                 ];

//                 configs.forEach((config) => {
//                     // Test with no existing items
//                     const emptyCounts = new Map<ItemType, number>();
//                     itemTypes.forEach((type) => emptyCounts.set(type as ItemType, 0));

//                     itemTypes.forEach((type) => {
//                         const stock = (mediator as any).getItemStock(type, emptyCounts, config);

//                         if (type === ItemType.Flag) {
//                             expect(stock).toBe(config.gameMode === GameMode.CaptureTheFlag ? 2 : 0);
//                         } else {
//                             expect(stock).toBeGreaterThan(0);
//                         }
//                     });

//                     // Test with existing items
//                     const fullCounts = new Map<ItemType, number>();
//                     const MAX_TEST_ITEM_COUNT = 3;
//                     itemTypes.forEach((type) => fullCounts.set(type as ItemType, MAX_TEST_ITEM_COUNT)); // More than max

//                     itemTypes.forEach((type) => {
//                         const stock = (mediator as any).getItemStock(type, fullCounts, config);
//                         expect(stock).toBe(0);
//                     });
//                 });
//             });

//             // Nouveaux tests pour getItemStock avec focus sur SpawnPoint
//             it('should calculate SpawnPoint stock correctly for different game sizes', () => {
//                 const gameSizes = [GameSize.Small, GameSize.Large];
//                 const itemCounts = new Map<ItemType, number>();
//                 const MAX_SPAWN_POINTS = 10;

//                 gameSizes.forEach((gameSize) => {
//                     // Test avec 0 SpawnPoint existant
//                     itemCounts.set(ItemType.SpawnPoint, 0);
//                     const boardConfig = { gameMode: GameMode.Classic, gameSize };

//                     const result = (mediator as any).getItemStock(ItemType.SpawnPoint, itemCounts, boardConfig);

//                     // La valeur attendue dépend de la taille du jeu
//                     if (gameSize === GameSize.Small) {
//                         expect(result).toBe(2); // Pour Small, max est 2
//                     } else {
//                         expect(result).toBeGreaterThan(2); // Pour Large, max est supérieur à 2
//                     }

//                     // Test avec 1 SpawnPoint existant
//                     itemCounts.set(ItemType.SpawnPoint, 1);
//                     const resultWithOne = (mediator as any).getItemStock(ItemType.SpawnPoint, itemCounts, boardConfig);

//                     // Vérifier que le stock est réduit de 1
//                     expect(resultWithOne).toBe(result - 1);

//                     // Test avec nombre maximum de SpawnPoints
//                     itemCounts.set(ItemType.SpawnPoint, MAX_SPAWN_POINTS); // Plus que le maximum possible
//                     const resultWithMax = (mediator as any).getItemStock(ItemType.SpawnPoint, itemCounts, boardConfig);

//                     // Le stock devrait être 0
//                     expect(resultWithMax).toBe(0);
//                 });
//             });

//             it('should handle undefined itemCounts for SpawnPoint in getItemStock', () => {
//                 const boardConfig = { gameMode: GameMode.Classic, gameSize: GameSize.Small };

//                 // Cas où itemCounts est undefined ou ne contient pas le type
//                 const result = (mediator as any).getItemStock(ItemType.SpawnPoint, new Map<ItemType, number>(), boardConfig);

//                 // Pour Small, max est 2
//                 expect(result).toBe(2);
//             });
//         });

//         describe('position validation', () => {
//             it('should validate positions correctly', () => {
//                 const position: Position = { row: MOCK_ROW, col: MOCK_COL };

//                 // Valid position
//                 boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Grass, position });
//                 boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);

//                 expect((mediator as any).isValidPosition(position)).toBeTrue();

//                 // Invalid scenarios
//                 const invalidScenarios = [
//                     { tileType: TileType.Wall, hasItem: false },
//                     { tileType: TileType.Door, hasItem: false },
//                     { tileType: TileType.Grass, hasItem: true },
//                 ];

//                 invalidScenarios.forEach((scenario) => {
//                     boardStateServiceSpy.getTileAt.and.returnValue({ type: scenario.tileType, position });
//                     boardStateServiceSpy.findItemAtPosition.and.returnValue(scenario.hasItem ? mockItem : undefined);

//                     expect((mediator as any).isValidPosition(position)).toBeFalse();
//                 });

//                 // Special case for ice tiles
//                 boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Ice, position });
//                 boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
//                 expect((mediator as any).isValidPosition(position)).toBeTrue();

//                 boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);
//                 expect((mediator as any).isValidPosition(position)).toBeFalse();
//             });

//             it('should find valid target positions', () => {
//                 const position: Position = { row: MOCK_ROW, col: MOCK_COL };

//                 // Direct valid position
//                 spyOn<any>(mediator, 'isValidPosition').and.returnValue(true);
//                 expect((mediator as any).findValidTargetPosition(position)).toEqual(position);

//                 // Need to find nearby position
//                 (mediator as any).isValidPosition.and.returnValue(false);
//                 const validPosition: Position = { row: VALID_ROW, col: VALID_COL };
//                 spyOn<any>(mediator, 'findNearestValidPosition').and.returnValue(validPosition);
//                 expect((mediator as any).findValidTargetPosition(position)).toEqual(validPosition);

//                 // No valid position found
//                 (mediator as any).findNearestValidPosition.and.returnValue(null);
//                 expect((mediator as any).findValidTargetPosition(position)).toBeNull();
//             });

//             it('should find nearest valid positions', () => {
//                 const position: Position = { row: MOCK_ROW, col: MOCK_COL };
//                 const validPosition: Position = { row: VALID_ROW, col: VALID_COL };

//                 spyOn<any>(mediator, 'findValidPositionInRange').and.returnValue(validPosition);
//                 expect((mediator as any).findNearestValidPosition(position)).toEqual(validPosition);

//                 (mediator as any).findValidPositionInRange.and.returnValue(null);
//                 expect((mediator as any).findNearestValidPosition(position)).toBeNull();
//             });

//             it('should find valid positions in range', () => {
//                 const position: Position = { row: MOCK_ROW, col: MOCK_COL };
//                 const validPosition: Position = { row: VALID_ROW, col: VALID_COL };

//                 spyOn<any>(mediator, 'findValidPositionAtDistance').and.callFake((pos: Position, distance: number) =>
//                     distance === 1 ? validPosition : null,
//                 );

//                 expect((mediator as any).findValidPositionInRange(position, MAX_DISTANCE, GRID_SIZE)).toEqual(validPosition);

//                 (mediator as any).findValidPositionAtDistance.and.returnValue(null);
//                 expect((mediator as any).findValidPositionInRange(position, MAX_DISTANCE, GRID_SIZE)).toBeNull();
//             });

//             it('should find valid positions at distance', () => {
//                 const position: Position = { row: MOCK_ROW, col: MOCK_COL };

//                 // Valid position found
//                 boardServiceSpy.isWithinGrid.and.returnValue(true);
//                 spyOn<any>(mediator, 'isValidPosition').and.callFake((pos: Position) => {
//                     return pos.row === MOCK_ROW && pos.col === MOCK_COL + 1;
//                 });

//                 const result = (mediator as any).findValidPositionAtDistance(position, 1, GRID_SIZE);
//                 expect(result).toEqual({ row: MOCK_ROW, col: MOCK_COL + 1 });

//                 // No valid position
//                 (mediator as any).isValidPosition.and.returnValue(false);
//                 expect((mediator as any).findValidPositionAtDistance(position, 1, GRID_SIZE)).toBeNull();

//                 // Outside grid
//                 boardServiceSpy.isWithinGrid.and.returnValue(false);
//                 expect((mediator as any).findValidPositionAtDistance(position, 1, GRID_SIZE)).toBeNull();
//             });
//         });

//         describe('performItemMove', () => {
//             it('should handle item move scenarios', fakeAsync(() => {
//                 const from: Position = { row: MOCK_ROW, col: MOCK_COL };
//                 const to: Position = { row: VALID_ROW, col: VALID_COL };

//                 // Successful move
//                 boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);
//                 boardServiceSpy.removeItemAtPosition.and.returnValue(Promise.resolve(true));

//                 (mediator as any).performItemMove(from, to);
//                 tick();

//                 expect(boardServiceSpy.removeItemAtPosition).toHaveBeenCalledWith(from);
//                 expect(boardServiceSpy.addItemToBoard).toHaveBeenCalledWith({
//                     type: ItemType.Bone,
//                     position: to,
//                 });

//                 // Reset spies
//                 boardServiceSpy.removeItemAtPosition.calls.reset();
//                 boardServiceSpy.addItemToBoard.calls.reset();

//                 // No item found
//                 boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);

//                 (mediator as any).performItemMove(from, to);
//                 tick();

//                 expect(boardServiceSpy.removeItemAtPosition).not.toHaveBeenCalled();
//                 expect(boardServiceSpy.addItemToBoard).not.toHaveBeenCalled();

//                 // Reset spies
//                 boardServiceSpy.removeItemAtPosition.calls.reset();
//                 boardServiceSpy.addItemToBoard.calls.reset();

//                 // Removal fails
//                 boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);
//                 boardServiceSpy.removeItemAtPosition.and.returnValue(Promise.resolve(false));

//                 (mediator as any).performItemMove(from, to);
//                 tick();

//                 expect(boardServiceSpy.removeItemAtPosition).toHaveBeenCalledWith(from);
//                 expect(boardServiceSpy.addItemToBoard).not.toHaveBeenCalled();
//             }));
//         });
//     });
// });
