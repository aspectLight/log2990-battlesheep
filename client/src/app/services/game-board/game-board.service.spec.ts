/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { BoardConfig, Position } from '@app/interfaces/game.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GameInitMapper } from '@app/services/game-init-mapper/game-init.mapper';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { WorldGridSocketService } from '@app/services/world-grid-socket/world-grid-socket.service';
import { BoardChangeOperation, BoardElement, BoardElementType } from '@common/dtos/board-event.dto';
import { GameInitializationResponseDto, WorldMapDto } from '@common/dtos/game-event.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Subject } from 'rxjs';
import { GameBoardService } from './game-board.service';

describe('GameBoardService', () => {
    let service: GameBoardService;
    let boardStateSpy: jasmine.SpyObj<BoardStateService>;
    let gameInitMapperSpy: jasmine.SpyObj<GameInitMapper>;
    let gamePlayerServiceSpy: jasmine.SpyObj<GamePlayerService>;
    let worldGridSocketSpy: jasmine.SpyObj<WorldGridSocketService>;
    let boardUpdatesSubject: Subject<any>;
    let stateSpy: jasmine.Spy<any>;

    beforeEach(() => {
        stateSpy = jasmine.createSpy('set');
        stateSpy.and.callFake(() => {
            // eslint-disable-next-line @typescript-eslint/no-empty-function
        });

        boardStateSpy = jasmine.createSpyObj('BoardStateService', ['reset', 'initialize', 'getStateSnapshot', 'markTileDirty', 'markItemDirty'], {
            state: { set: stateSpy },
        });

        gameInitMapperSpy = jasmine.createSpyObj('GameInitMapper', ['mapToBoardConfig']);
        gamePlayerServiceSpy = jasmine.createSpyObj('GamePlayerService', ['initializePlayers']);

        boardUpdatesSubject = new Subject();
        worldGridSocketSpy = jasmine.createSpyObj('WorldGridSocketService', ['onBoardUpdated']);
        worldGridSocketSpy.onBoardUpdated.and.returnValue(boardUpdatesSubject);

        TestBed.configureTestingModule({
            providers: [
                GameBoardService,
                { provide: BoardStateService, useValue: boardStateSpy },
                { provide: GameInitMapper, useValue: gameInitMapperSpy },
                { provide: GamePlayerService, useValue: gamePlayerServiceSpy },
                { provide: WorldGridSocketService, useValue: worldGridSocketSpy },
            ],
        });

        service = TestBed.inject(GameBoardService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should setup board updates subscription on creation', () => {
        expect(worldGridSocketSpy.onBoardUpdated).toHaveBeenCalled();
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy subject', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const destroySpy = spyOn<any>(service['destroy$'], 'complete');
            service.ngOnDestroy();
            expect(destroySpy).toHaveBeenCalled();
        });
    });

    describe('reset', () => {
        it('should call boardState.reset', () => {
            service.reset();
            expect(boardStateSpy.reset).toHaveBeenCalled();
        });
    });

    describe('initializeFromGameInit', () => {
        it('should throw error for invalid game initialization data', async () => {
            const gameInit: GameInitializationResponseDto = {
                success: false,
                sessionId: '123',
                liveSession: undefined,
            };

            await expectAsync(service.initializeFromGameInit(gameInit)).toBeRejectedWithError('Invalid game initialization data');
        });

        it('should throw error when liveSession does not have worldMap', async () => {
            const gameInit: GameInitializationResponseDto = {
                success: true,
                sessionId: '123',
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                liveSession: {} as any,
            };

            await expectAsync(service.initializeFromGameInit(gameInit)).toBeRejectedWithError('Invalid game initialization data');
        });

        it('should initialize board state and player service', async () => {
            const mockBoardConfig: BoardConfig = {
                gameMode: GameMode.Classic,
                gameSize: GameSize.Small,
            };
            gameInitMapperSpy.mapToBoardConfig.and.returnValue(mockBoardConfig);

            const mockWorldMap: WorldMapDto = {
                size: GameSize.Small,
                terrain: [[]],
                objects: [],
            };

            const gameInit: GameInitializationResponseDto = {
                success: true,
                sessionId: '123',
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                liveSession: {
                    worldMap: mockWorldMap,
                    participants: [{}],
                } as any,
            };

            await service.initializeFromGameInit(gameInit);

            expect(gameInitMapperSpy.mapToBoardConfig).toHaveBeenCalledWith(mockWorldMap);
            expect(boardStateSpy.initialize).toHaveBeenCalledWith(mockBoardConfig);
            expect(gamePlayerServiceSpy.initializePlayers).toHaveBeenCalled();
        });

        it('should initialize board state without players when no participants', async () => {
            const mockBoardConfig: BoardConfig = {
                gameMode: GameMode.Classic,
                gameSize: GameSize.Small,
            };
            gameInitMapperSpy.mapToBoardConfig.and.returnValue(mockBoardConfig);

            const mockWorldMap: WorldMapDto = {
                size: GameSize.Small,
                terrain: [[]],
                objects: [],
            };

            const gameInit: GameInitializationResponseDto = {
                success: true,
                sessionId: '123',
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                liveSession: {
                    worldMap: mockWorldMap,
                    participants: undefined,
                } as any,
            };

            await service.initializeFromGameInit(gameInit);

            expect(gameInitMapperSpy.mapToBoardConfig).toHaveBeenCalledWith(mockWorldMap);
            expect(boardStateSpy.initialize).toHaveBeenCalledWith(mockBoardConfig);
            expect(gamePlayerServiceSpy.initializePlayers).not.toHaveBeenCalled();
        });
    });

    describe('setDoorState', () => {
        it('should return early if tile is not a door', async () => {
            const position: Position = { row: 1, col: 1 };

            // Prepare mock tiles with proper structure
            const mockTiles = [
                [{}, {}], // Row 0
                [{}, { type: TileType.Grass }], // Row 1
            ];

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const mockState: any = {
                tiles: mockTiles,
                items: [],
                dirtyRegions: new Set(),
            };
            boardStateSpy.getStateSnapshot.and.returnValue(mockState);

            await service.setDoorState(position, DoorState.Open);

            expect(boardStateSpy.state.set).not.toHaveBeenCalled();
            expect(boardStateSpy.markTileDirty).not.toHaveBeenCalled();
        });

        it('should update door state when tile is a door', async () => {
            const position: Position = { row: 1, col: 1 };
            const initialDoorState = DoorState.Closed;
            const targetDoorState = DoorState.Open;

            // Prepare mock tiles with proper structure
            const mockTiles = [
                [{}, {}], // Row 0
                [{}, { type: TileType.Door, doorState: initialDoorState }], // Row 1
            ];

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const mockState: any = {
                tiles: mockTiles,
                items: [],
                dirtyRegions: new Set(),
            };
            boardStateSpy.getStateSnapshot.and.returnValue(mockState);

            let capturedState: any = null;
            stateSpy.and.callFake((state: any) => {
                capturedState = state;
            });

            await service.setDoorState(position, targetDoorState);

            // We expect the state to be set with updated door state
            expect(boardStateSpy.state.set).toHaveBeenCalled();

            // Verify the doorState was updated
            expect(capturedState.tiles[1][1].doorState).toBe(targetDoorState);

            expect(boardStateSpy.markTileDirty).toHaveBeenCalledWith(position);
        });
    });

    describe('Board update handling', () => {
        it('should not apply update when no position provided', () => {
            boardUpdatesSubject.next({
                operationType: BoardChangeOperation.Added,
                targetElement: {
                    position: undefined,
                },
            });

            expect(boardStateSpy.state.set).not.toHaveBeenCalled();
        });

        it('should determine element type as Tile when tileType is defined', () => {
            const element: BoardElement = {
                position: { row: 1, col: 1 },
                tileType: TileType.Grass,
            };

            // Using spy to access private method
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const determineElementTypeSpy = spyOn<any>(service, 'determineElementType').and.callThrough();

            // Mock state
            boardStateSpy.getStateSnapshot.and.returnValue({
                tiles: [[]],
                items: [],
                dirtyRegions: new Set(),
            });

            // Trigger the method by emitting
            boardUpdatesSubject.next({
                operationType: BoardChangeOperation.Added,
                targetElement: element,
            });

            expect(determineElementTypeSpy).toHaveBeenCalledWith(element);
            expect(determineElementTypeSpy.calls.mostRecent().returnValue).toBe(BoardElementType.Tile);
        });

        it('should determine element type as Item when tileType is undefined', () => {
            // Using spy to access private method
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const determineElementTypeSpy = spyOn<any>(service, 'determineElementType').and.callThrough();

            const element: BoardElement = {
                position: { row: 1, col: 1 },
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                itemType: ItemType.Bone as any,
            };

            // Mock state
            boardStateSpy.getStateSnapshot.and.returnValue({
                tiles: [[]],
                items: [],
                dirtyRegions: new Set(),
            });

            // Trigger the method by emitting
            boardUpdatesSubject.next({
                operationType: BoardChangeOperation.Added,
                targetElement: element,
            });

            expect(determineElementTypeSpy).toHaveBeenCalledWith(element);
            expect(determineElementTypeSpy.calls.mostRecent().returnValue).toBe(BoardElementType.Item);
        });

        describe('applyTileUpdate', () => {
            beforeEach(() => {
                boardStateSpy.getStateSnapshot.and.returnValue({
                    tiles: [[]],
                    items: [],
                    dirtyRegions: new Set(),
                });
            });

            it('should return early if tileType is undefined', () => {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(service, 'applyTileUpdate').and.callThrough();

                const element: BoardElement = {
                    position: { row: 1, col: 1 },
                    tileType: undefined,
                };

                // Directly invoke private method
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (service as any).applyTileUpdate(BoardChangeOperation.Added, element, { row: 1, col: 1 });

                expect(boardStateSpy.state.set).not.toHaveBeenCalled();
            });

            it('should initialize row if it does not exist', async () => {
                const position = { row: 2, col: 1 };
                const element: BoardElement = {
                    position,
                    tileType: TileType.Grass,
                };

                // Expect getStateSnapshot to be called
                boardStateSpy.getStateSnapshot.and.returnValue({
                    tiles: [[]], // Only first row exists
                    items: [],
                    dirtyRegions: new Set(),
                });

                let capturedState: any = null;
                stateSpy.and.callFake((state: any) => {
                    capturedState = state;
                });

                // Emit to trigger update
                boardUpdatesSubject.next({
                    operationType: BoardChangeOperation.Added,
                    targetElement: element,
                });

                // The service should have created a new row
                expect(boardStateSpy.state.set).toHaveBeenCalled();
                expect(capturedState.tiles[2]).toBeDefined();
            });

            it('should handle Added operation', async () => {
                const position = { row: 0, col: 0 };
                const element: BoardElement = {
                    position,
                    tileType: TileType.Wall,
                };

                // Setup mock
                boardStateSpy.getStateSnapshot.and.returnValue({
                    tiles: [[]],
                    items: [],
                    dirtyRegions: new Set(),
                });

                let capturedState: any = null;
                stateSpy.and.callFake((state: any) => {
                    capturedState = state;
                });

                // Emit to trigger update
                boardUpdatesSubject.next({
                    operationType: BoardChangeOperation.Added,
                    targetElement: element,
                });

                // Verify the tile was added
                expect(boardStateSpy.state.set).toHaveBeenCalled();
                expect(capturedState.tiles[0][0].type).toBe(TileType.Wall);
                expect(boardStateSpy.markTileDirty).toHaveBeenCalledWith(position);
            });

            it('should handle Changed operation', async () => {
                const position = { row: 0, col: 0 };
                const element: BoardElement = {
                    position,
                    tileType: TileType.Water,
                };

                // Setup mock with existing tile
                boardStateSpy.getStateSnapshot.and.returnValue({
                    tiles: [[{ type: TileType.Grass, position }]],
                    items: [],
                    dirtyRegions: new Set(),
                });

                let capturedState: any = null;
                stateSpy.and.callFake((state: any) => {
                    capturedState = state;
                });

                // Emit to trigger update
                boardUpdatesSubject.next({
                    operationType: BoardChangeOperation.Changed,
                    targetElement: element,
                });

                // Verify the tile was changed
                expect(boardStateSpy.state.set).toHaveBeenCalled();
                expect(capturedState.tiles[0][0].type).toBe(TileType.Water);
                expect(boardStateSpy.markTileDirty).toHaveBeenCalledWith(position);
            });

            it('should handle Removed operation', async () => {
                const position = { row: 0, col: 0 };
                const element: BoardElement = {
                    position,
                    tileType: TileType.Wall,
                };

                // Setup mock with existing tile
                boardStateSpy.getStateSnapshot.and.returnValue({
                    tiles: [[{ type: TileType.Wall, position }]],
                    items: [],
                    dirtyRegions: new Set(),
                });

                let capturedState: any = null;
                stateSpy.and.callFake((state: any) => {
                    capturedState = state;
                });

                // Emit to trigger update
                boardUpdatesSubject.next({
                    operationType: BoardChangeOperation.Removed,
                    targetElement: element,
                });

                // Verify the tile was replaced with Grass
                expect(boardStateSpy.state.set).toHaveBeenCalled();
                expect(capturedState.tiles[0][0].type).toBe(TileType.Grass);
                expect(boardStateSpy.markTileDirty).toHaveBeenCalledWith(position);
            });
        });

        describe('applyItemUpdate', () => {
            const mockItems = [
                { type: ItemType.Flag, position: { row: 1, col: 1 } },
                { type: ItemType.Trap, position: { row: 2, col: 2 } },
            ];

            beforeEach(() => {
                boardStateSpy.getStateSnapshot.and.returnValue({
                    tiles: [[]],
                    items: [...mockItems],
                    dirtyRegions: new Set(),
                });
            });

            it('should return early if itemType is undefined', () => {
                const element: BoardElement = {
                    position: { row: 1, col: 1 },
                    itemType: undefined,
                };

                // Direct call to private method
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (service as any).applyItemUpdate(BoardChangeOperation.Added, element, { row: 1, col: 1 });

                expect(boardStateSpy.state.set).not.toHaveBeenCalled();
            });

            it('should handle Added operation', async () => {
                const position = { row: 0, col: 0 };
                const element: BoardElement = {
                    position,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    itemType: ItemType.Potion as any,
                };

                let capturedState: any = null;
                stateSpy.and.callFake((state: any) => {
                    capturedState = state;
                });

                // Emit to trigger update
                boardUpdatesSubject.next({
                    operationType: BoardChangeOperation.Added,
                    targetElement: element,
                });

                // Verify item was added
                expect(boardStateSpy.state.set).toHaveBeenCalled();
                expect(capturedState.items.length).toBe(mockItems.length + 1);

                // Find the new item (it should be the last one added)
                const newItem = capturedState.items.find((item: any) => item.position.row === position.row && item.position.col === position.col);
                expect(newItem.type).toBe(ItemType.Potion);
                expect(boardStateSpy.markItemDirty).toHaveBeenCalledWith(position);
            });

            it('should handle Changed operation for existing item', async () => {
                const position = { row: 1, col: 1 }; // Position of an existing item
                const element: BoardElement = {
                    position,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    itemType: ItemType.Potion as any,
                };

                let capturedState: any = null;
                stateSpy.and.callFake((state: any) => {
                    capturedState = state;
                });

                // Emit to trigger update
                boardUpdatesSubject.next({
                    operationType: BoardChangeOperation.Changed,
                    targetElement: element,
                });

                // Verify item was changed
                expect(boardStateSpy.state.set).toHaveBeenCalled();

                // Find the changed item
                const changedItem = capturedState.items.find((item: any) => item.position.row === position.row && item.position.col === position.col);
                expect(changedItem.type).toBe(ItemType.Potion);
                expect(boardStateSpy.markItemDirty).toHaveBeenCalledWith(position);
            });

            it('should handle Changed operation for non-existing item', async () => {
                const position = { row: 3, col: 3 }; // Position without existing item
                const element: BoardElement = {
                    position,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    itemType: ItemType.Potion as any,
                };

                let capturedState: any = null;
                stateSpy.and.callFake((state: any) => {
                    capturedState = state;
                });

                // Emit to trigger update
                boardUpdatesSubject.next({
                    operationType: BoardChangeOperation.Changed,
                    targetElement: element,
                });

                // Verify item was added
                expect(boardStateSpy.state.set).toHaveBeenCalled();
                expect(capturedState.items.length).toBe(mockItems.length + 1);

                // Find the new item
                const newItem = capturedState.items.find((item: any) => item.position.row === position.row && item.position.col === position.col);
                expect(newItem.type).toBe(ItemType.Potion);
                expect(boardStateSpy.markItemDirty).toHaveBeenCalledWith(position);
            });

            it('should handle Removed operation', async () => {
                const position = { row: 1, col: 1 }; // Position of existing item
                const element: BoardElement = {
                    position,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    itemType: ItemType.Flag as any,
                };

                let capturedState: any = null;
                stateSpy.and.callFake((state: any) => {
                    capturedState = state;
                });

                // Emit to trigger update
                boardUpdatesSubject.next({
                    operationType: BoardChangeOperation.Removed,
                    targetElement: element,
                });

                // Verify item was removed
                expect(boardStateSpy.state.set).toHaveBeenCalled();
                expect(capturedState.items.length).toBe(mockItems.length - 1);

                // Verify the item at that position is gone
                const shouldBeUndefined = capturedState.items.find(
                    (item: any) => item.position.row === position.row && item.position.col === position.col,
                );
                expect(shouldBeUndefined).toBeUndefined();
                expect(boardStateSpy.markItemDirty).toHaveBeenCalledWith(position);
            });
        });
    });
});
