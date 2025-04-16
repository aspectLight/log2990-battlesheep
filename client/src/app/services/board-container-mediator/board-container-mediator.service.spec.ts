/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { signal, Signal } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasItem, ContainerItem } from '@app/interfaces/game/item.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { ContainerService } from '@app/services/container/container.service';
import { EditionBoardService } from '@app/services/edition-board/edition-board.service';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { BoardContainerMediator } from './board-container-mediator.service';

const DEFAULT_STOCK = 1;
const MOCK_ROW = 1;
const MOCK_COL = 1;

fdescribe('BoardContainerMediator', () => {
    let mediator: BoardContainerMediator;
    let boardServiceSpy: jasmine.SpyObj<EditionBoardService>;
    let containerServiceSpy: jasmine.SpyObj<ContainerService>;
    let boardStateServiceSpy: jasmine.SpyObj<BoardStateService>;

    const mockPosition: Position = { row: MOCK_ROW, col: MOCK_COL };
    const mockItem: CanvasItem = { id: '1', type: ItemType.Random, position: mockPosition };
    const mockContainerItems: ContainerItem[] = [
        { type: ItemType.Random, stock: DEFAULT_STOCK },
        { type: ItemType.SpawnPoint, stock: DEFAULT_STOCK },
    ];

    beforeEach(() => {
        boardServiceSpy = jasmine.createSpyObj('EditionBoardService', ['addItemToBoard', 'removeItemAtPosition', 'isWithinGrid']);

        containerServiceSpy = jasmine.createSpyObj('ContainerService', ['initialize', 'addItem', 'removeItem']);

        // Create a mock signal for containerService.items
        const itemsSignal = signal(mockContainerItems);
        Object.defineProperty(containerServiceSpy, 'items', {
            get: () => itemsSignal as Signal<ContainerItem[]>,
        });

        boardStateServiceSpy = jasmine.createSpyObj('BoardStateService', ['initialize', 'findItemAtPosition', 'getTileAt', 'gameSize']);

        // Mock default behaviors
        boardStateServiceSpy.gameSize.and.returnValue(GameSize.Small);
        boardStateServiceSpy.initialize.and.returnValue(Promise.resolve());
        boardServiceSpy.addItemToBoard.and.returnValue(Promise.resolve());
        boardServiceSpy.removeItemAtPosition.and.returnValue(Promise.resolve(true));
        boardServiceSpy.isWithinGrid.and.returnValue(true);

        TestBed.configureTestingModule({
            providers: [
                BoardContainerMediator,
                { provide: EditionBoardService, useValue: boardServiceSpy },
                { provide: ContainerService, useValue: containerServiceSpy },
                { provide: BoardStateService, useValue: boardStateServiceSpy },
            ],
        });

        mediator = TestBed.inject(BoardContainerMediator);
    });

    it('should be created', () => {
        expect(mediator).toBeTruthy();
    });

    describe('initialize', () => {
        it('should initialize services with config', fakeAsync(() => {
            const configs = [
                { gameMode: GameMode.Classic, gameSize: GameSize.Small, tiles: [], items: [] },
                { gameMode: GameMode.Classic, gameSize: GameSize.Small },
            ];

            configs.forEach((config) => {
                mediator.initialize(config);
                tick();

                expect(boardStateServiceSpy.initialize).toHaveBeenCalledWith({
                    gameMode: config.gameMode,
                    gameSize: config.gameSize,
                    tiles: config.tiles,
                    items: config.items,
                });
                expect(containerServiceSpy.initialize).toHaveBeenCalled();
            });
        }));
    });

    describe('removeItem', () => {
        it('should handle item removal scenarios', fakeAsync(() => {
            // Scenario 1: Item exists and is successfully removed
            boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);
            boardServiceSpy.removeItemAtPosition.and.returnValue(Promise.resolve(true));

            mediator.removeItem(mockPosition);
            tick();

            expect(boardServiceSpy.removeItemAtPosition).toHaveBeenCalledWith(mockPosition);
            expect(containerServiceSpy.addItem).toHaveBeenCalledWith(ItemType.Random);

            // Reset spies
            boardServiceSpy.removeItemAtPosition.calls.reset();
            containerServiceSpy.addItem.calls.reset();

            // Scenario 2: No item at position
            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);

            mediator.removeItem(mockPosition);
            tick();

            expect(boardServiceSpy.removeItemAtPosition).not.toHaveBeenCalled();
            expect(containerServiceSpy.addItem).not.toHaveBeenCalled();

            // Reset spies
            boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);

            // Scenario 3: Removal fails
            boardServiceSpy.removeItemAtPosition.and.returnValue(Promise.resolve(false));

            mediator.removeItem(mockPosition);
            tick();

            expect(boardServiceSpy.removeItemAtPosition).toHaveBeenCalledWith(mockPosition);
            expect(containerServiceSpy.addItem).not.toHaveBeenCalled();
        }));
    });

    describe('dropItem', () => {
        it('should handle item drop scenarios', fakeAsync(() => {
            const position: Position = { row: MOCK_ROW, col: MOCK_COL };

            // Scenario 1: Valid drop
            boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Grass, position });
            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);

            mediator.dropItem(ItemType.Random, position);
            tick();

            expect(boardServiceSpy.addItemToBoard).toHaveBeenCalledWith({
                id: jasmine.any(String),
                type: ItemType.Random,
                position,
            });
            expect(containerServiceSpy.removeItem).toHaveBeenCalledWith(ItemType.Random);

            // Reset spies
            boardServiceSpy.addItemToBoard.calls.reset();
            containerServiceSpy.removeItem.calls.reset();

            // Test invalid scenarios with different tile types and existing items
            const invalidScenarios = [
                { tileType: TileType.Wall, hasItem: false },
                { tileType: TileType.Door, hasItem: false },
                { tileType: TileType.Grass, hasItem: true },
            ];

            invalidScenarios.forEach((scenario) => {
                boardStateServiceSpy.getTileAt.and.returnValue({ type: scenario.tileType, position });
                boardStateServiceSpy.findItemAtPosition.and.returnValue(scenario.hasItem ? mockItem : undefined);

                mediator.dropItem(ItemType.Random, position);
                tick();

                expect(boardServiceSpy.addItemToBoard).not.toHaveBeenCalled();
                expect(containerServiceSpy.removeItem).not.toHaveBeenCalled();
            });
        }));
    });

    describe('private methods', () => {
        describe('container configuration', () => {
            it('should create container config with correct item stocks', () => {
                const configs = [
                    {
                        gameMode: GameMode.Classic,
                        gameSize: GameSize.Small,
                        items: [{ type: ItemType.Random, position: { row: 0, col: 0 } }],
                    },
                    {
                        gameMode: GameMode.CaptureTheFlag,
                        gameSize: GameSize.Small,
                        items: [],
                    },
                ];

                configs.forEach((config) => {
                    const result = (mediator as any).createContainerConfig(config);

                    expect(result.items.length).toBeGreaterThan(0);

                    // Check specific items based on game mode
                    const boneItem = result.items.find((item: ContainerItem) => item.type === ItemType.Random);
                    expect(boneItem).toBeDefined();

                    const flagItem = result.items.find((item: ContainerItem) => item.type === ItemType.Flag);
                    if (config.gameMode === GameMode.CaptureTheFlag) {
                        expect(flagItem).toBeDefined();
                        expect(flagItem.stock).toBe(1);
                    } else {
                        if (flagItem) {
                            expect(flagItem.stock).toBe(0);
                        }
                    }
                });
            });

            it('should count existing items correctly', () => {
                const boardConfig = {
                    gameMode: GameMode.Classic,
                    gameSize: GameSize.Small,
                    items: [
                        { type: ItemType.Random, position: { row: 0, col: 0 } },
                        { type: ItemType.Random, position: { row: 0, col: 1 } },
                        { type: ItemType.SpawnPoint, position: { row: 1, col: 0 } },
                    ],
                };

                const result = (mediator as any).countExistingItems(boardConfig);

                expect(result.get(ItemType.Random)).toBe(2);
                expect(result.get(ItemType.SpawnPoint)).toBe(1);
                expect(result.get(ItemType.Boat)).toBe(0);

                // Test with undefined items
                const emptyConfig = { gameMode: GameMode.Classic, gameSize: GameSize.Small };
                const emptyResult = (mediator as any).countExistingItems(emptyConfig);

                Object.values(ItemType).forEach((type) => {
                    expect(emptyResult.get(type as ItemType)).toBe(0);
                });
            });

            // Additional tests for countExistingItems
            it('should handle null or invalid item types in countExistingItems', () => {
                const boardConfig = {
                    gameMode: GameMode.Classic,
                    gameSize: GameSize.Small,
                    items: [
                        { type: null as any as ItemType, position: { row: 0, col: 0 } },
                        { type: undefined as any as ItemType, position: { row: 0, col: 1 } },
                        { type: 'InvalidType' as any as ItemType, position: { row: 1, col: 0 } },
                    ],
                };

                const result = (mediator as any).countExistingItems(boardConfig);

                // Verify that all valid item types are initialized to 0
                Object.values(ItemType).forEach((type) => {
                    expect(result.get(type as ItemType)).toBe(0);
                });
            });

            it('should handle mixed valid and invalid items in countExistingItems', () => {
                const boardConfig = {
                    gameMode: GameMode.Classic,
                    gameSize: GameSize.Small,
                    items: [
                        { type: ItemType.Random, position: { row: 0, col: 0 } },
                        { type: null as any as ItemType, position: { row: 0, col: 1 } },
                        { type: ItemType.SpawnPoint, position: { row: 1, col: 0 } },
                    ],
                };

                const result = (mediator as any).countExistingItems(boardConfig);

                expect(result.get(ItemType.Random)).toBe(1);
                expect(result.get(ItemType.SpawnPoint)).toBe(1);
            });

            it('should calculate available items correctly for different game modes', () => {
                const configs = [
                    { gameMode: GameMode.Classic, gameSize: GameSize.Small },
                    { gameMode: GameMode.CaptureTheFlag, gameSize: GameSize.Small },
                ];

                const itemCounts = new Map<ItemType, number>();
                Object.values(ItemType).forEach((type) => itemCounts.set(type as ItemType, 0));

                configs.forEach((config) => {
                    const result = (mediator as any).calculateAvailableItems(config, itemCounts);

                    if (config.gameMode === GameMode.CaptureTheFlag) {
                        expect(result.some((item: ContainerItem) => item.type === ItemType.Flag)).toBeTrue();
                    } else {
                        expect(result.some((item: ContainerItem) => item.type === ItemType.Flag && item.stock > 0)).toBeFalse();
                    }
                });
            });

            it('should calculate item stock correctly for different types', () => {
                const itemTypes = Object.values(ItemType);
                const configs = [
                    { gameMode: GameMode.Classic, gameSize: GameSize.Small },
                    { gameMode: GameMode.CaptureTheFlag, gameSize: GameSize.Small },
                ];

                configs.forEach((config) => {
                    // Test with no existing items
                    const emptyCounts = new Map<ItemType, number>();
                    itemTypes.forEach((type) => emptyCounts.set(type as ItemType, 0));

                    itemTypes.forEach((type) => {
                        const stock = (mediator as any).getItemStock(type, emptyCounts, config);

                        if (type === ItemType.Flag) {
                            expect(stock).toBe(config.gameMode === GameMode.CaptureTheFlag ? 1 : 0);
                        } else {
                            expect(stock).toBeGreaterThan(0);
                        }
                    });

                    // Test with existing items
                    const fullCounts = new Map<ItemType, number>();
                    const MAX_TEST_ITEM_COUNT = 3;
                    itemTypes.forEach((type) => fullCounts.set(type as ItemType, MAX_TEST_ITEM_COUNT)); // More than max

                    itemTypes.forEach((type) => {
                        const stock = (mediator as any).getItemStock(type, fullCounts, config);
                        expect(stock).toBe(0);
                    });
                });
            });

            // Additional tests for getItemStock focusing on SpawnPoint
            it('should calculate SpawnPoint stock correctly for different game sizes', () => {
                const gameSizes = [GameSize.Small, GameSize.Large];
                const itemCounts = new Map<ItemType, number>();
                const MAX_SPAWN_POINTS = 10;

                gameSizes.forEach((gameSize) => {
                    // Test with 0 existing SpawnPoints
                    itemCounts.set(ItemType.SpawnPoint, 0);
                    const boardConfig = { gameMode: GameMode.Classic, gameSize };

                    const result = (mediator as any).getItemStock(ItemType.SpawnPoint, itemCounts, boardConfig);

                    // Expected value depends on game size
                    if (gameSize === GameSize.Small) {
                        expect(result).toBe(2); // For Small, max is 2
                    } else {
                        expect(result).toBeGreaterThan(2); // For Large, max is greater than 2
                    }

                    // Test with 1 existing SpawnPoint
                    itemCounts.set(ItemType.SpawnPoint, 1);
                    const resultWithOne = (mediator as any).getItemStock(ItemType.SpawnPoint, itemCounts, boardConfig);

                    // Verify that stock is reduced by 1
                    expect(resultWithOne).toBe(result - 1);

                    // Test with maximum number of SpawnPoints
                    itemCounts.set(ItemType.SpawnPoint, MAX_SPAWN_POINTS); // More than the possible maximum
                    const resultWithMax = (mediator as any).getItemStock(ItemType.SpawnPoint, itemCounts, boardConfig);

                    // Stock should be 0
                    expect(resultWithMax).toBe(0);
                });
            });

            it('should handle undefined itemCounts for SpawnPoint in getItemStock', () => {
                const boardConfig = { gameMode: GameMode.Classic, gameSize: GameSize.Small };

                // Case where itemCounts is undefined or doesn't contain the type
                const result = (mediator as any).getItemStock(ItemType.SpawnPoint, new Map<ItemType, number>(), boardConfig);

                // For Small, max is 2
                expect(result).toBe(2);
            });
        });
    });
});
