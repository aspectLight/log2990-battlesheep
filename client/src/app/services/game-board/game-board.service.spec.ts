/* eslint-disable max-lines */
import { provideZoneChangeDetection } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardState } from '@app/interfaces/game/board.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GameInitMapper } from '@app/services/game-init-mapper/game-init.mapper';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { ItemRendererService } from '@app/services/item-renderer/item-renderer.service';
import { WorldGridSocketService } from '@app/services/world-grid-socket/world-grid-socket.service';
import { BoardChangeOperation, BoardElement, BoardElementType, BoardUpdatedEventDto } from '@common/dtos/board-event.dto';
import { GameInitializationResponseDto, SessionParticipantDto, WorldMapDto } from '@common/dtos/game-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Subject } from 'rxjs';
import { GameBoardService } from './game-board.service';

fdescribe('GameBoardService', () => {
    let service: GameBoardService;
    let boardStateServiceMock: jasmine.SpyObj<BoardStateService>;
    let gameInitMapperMock: jasmine.SpyObj<GameInitMapper>;
    let gamePlayerServiceMock: jasmine.SpyObj<GamePlayerService>;
    let worldGridSocketMock: jasmine.SpyObj<WorldGridSocketService>;
    let itemRendererServiceMock: jasmine.SpyObj<any>;
    let boardUpdateSubject: Subject<BoardUpdatedEventDto>;
    let mockStateSignal: any;

    beforeEach(() => {
        boardUpdateSubject = new Subject<BoardUpdatedEventDto>();
        mockStateSignal = jasmine.createSpyObj('SignalObject', ['set']);

        boardStateServiceMock = jasmine.createSpyObj(
            'BoardStateService',
            ['reset', 'initialize', 'getStateSnapshot', 'markTileDirty', 'markItemDirty', 'removeItemAtPosition', 'ensureUniqueItemAtPosition'],
            {
                state: mockStateSignal,
            },
        );

        itemRendererServiceMock = jasmine.createSpyObj('ItemRendererService', ['forceBufferFlush']);
        gameInitMapperMock = jasmine.createSpyObj('GameInitMapper', ['mapToBoardConfig']);
        gamePlayerServiceMock = jasmine.createSpyObj('GamePlayerService', ['initializePlayers']);
        worldGridSocketMock = jasmine.createSpyObj('WorldGridSocketService', ['onBoardUpdated']);
        worldGridSocketMock.onBoardUpdated.and.returnValue(boardUpdateSubject.asObservable());

        TestBed.configureTestingModule({
            providers: [
                GameBoardService,
                { provide: BoardStateService, useValue: boardStateServiceMock },
                { provide: GameInitMapper, useValue: gameInitMapperMock },
                { provide: GamePlayerService, useValue: gamePlayerServiceMock },
                { provide: WorldGridSocketService, useValue: worldGridSocketMock },
                { provide: ItemRendererService, useValue: itemRendererServiceMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(GameBoardService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should subscribe to board updates on initialization', () => {
        expect(worldGridSocketMock.onBoardUpdated).toHaveBeenCalled();
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy$ subject', () => {
            // Arrange
            const destroySpy = spyOn<any>(service['destroy$'], 'next');
            const completeDestroySpy = spyOn<any>(service['destroy$'], 'complete');

            // Act
            service.ngOnDestroy();

            // Assert
            expect(destroySpy).toHaveBeenCalled();
            expect(completeDestroySpy).toHaveBeenCalled();
        });
    });

    describe('reset', () => {
        it('should call boardState.reset', () => {
            // Act
            service.reset();

            // Assert
            expect(boardStateServiceMock.reset).toHaveBeenCalled();
        });
    });

    describe('initializeFromGameInit', () => {
        it('should initialize board state and players from valid game init data', async () => {
            // Arrange
            const mockWorldMap: WorldMapDto = {
                size: 'MEDIUM' as any,
                terrain: [],
                objects: [],
            };
            const mockParticipants: SessionParticipantDto[] = [{} as SessionParticipantDto];
            const mockGameInit: GameInitializationResponseDto = {
                success: true,
                sessionId: 'test-session',
                liveSession: {
                    channelId: 'test-channel',
                    hostId: 'host-id',
                    config: {} as any,
                    state: {} as any,
                    participants: mockParticipants,
                    worldMap: mockWorldMap,
                },
            };
            const mockBoardConfig = { gameMode: 'ADVENTURE' as any, gameSize: 'MEDIUM' as any };
            gameInitMapperMock.mapToBoardConfig.and.returnValue(mockBoardConfig);
            boardStateServiceMock.initialize.and.resolveTo();

            // Act
            await service.initializeFromGameInit(mockGameInit);

            // Assert
            expect(gameInitMapperMock.mapToBoardConfig).toHaveBeenCalledWith(mockWorldMap);
            expect(boardStateServiceMock.initialize).toHaveBeenCalledWith(mockBoardConfig);
            expect(gamePlayerServiceMock.initializePlayers).toHaveBeenCalledWith(mockParticipants);
        });

        it('should throw error for invalid game init data', async () => {
            // Arrange
            const mockGameInit: GameInitializationResponseDto = {
                success: false,
                sessionId: 'test-session',
            };

            // Act & Assert
            await expectAsync(service.initializeFromGameInit(mockGameInit)).toBeRejected();
        });

        it('should initialize board without players if participants are missing', async () => {
            // Arrange
            const mockWorldMap: WorldMapDto = {
                size: 'MEDIUM' as any,
                terrain: [],
                objects: [],
            };
            const mockGameInit: GameInitializationResponseDto = {
                success: true,
                sessionId: 'test-session',
                liveSession: {
                    channelId: 'test-channel',
                    hostId: 'host-id',
                    config: {} as any,
                    state: {} as any,
                    participants: undefined as any,
                    worldMap: mockWorldMap,
                },
            };
            const mockBoardConfig = { gameMode: 'ADVENTURE' as any, gameSize: 'MEDIUM' as any };
            gameInitMapperMock.mapToBoardConfig.and.returnValue(mockBoardConfig);
            boardStateServiceMock.initialize.and.resolveTo();

            // Act
            await service.initializeFromGameInit(mockGameInit);

            // Assert
            expect(gameInitMapperMock.mapToBoardConfig).toHaveBeenCalledWith(mockWorldMap);
            expect(boardStateServiceMock.initialize).toHaveBeenCalledWith(mockBoardConfig);
            expect(gamePlayerServiceMock.initializePlayers).not.toHaveBeenCalled();
        });
    });

    describe('board update subscription', () => {
        it('should not process updates without position', fakeAsync(() => {
            // Arrange
            const invalidEvent: BoardUpdatedEventDto = {
                channelId: 'test',
                operationType: BoardChangeOperation.Added,
                targetElement: { position: undefined } as any,
                playerId: 'player1',
            };
            const applySpy = spyOn<any>(service, 'applyBoardUpdate');

            // Act
            boardUpdateSubject.next(invalidEvent);
            tick();

            // Assert
            expect(applySpy).not.toHaveBeenCalled();
        }));

        it('should process valid board updates', fakeAsync(() => {
            // Arrange
            const validEvent: BoardUpdatedEventDto = {
                channelId: 'test',
                operationType: BoardChangeOperation.Added,
                targetElement: {
                    position: { row: 1, col: 2 },
                    tileType: TileType.Grass,
                },
                playerId: 'player1',
            };
            const applySpy = spyOn<any>(service, 'applyBoardUpdate').and.resolveTo();

            // Act
            boardUpdateSubject.next(validEvent);
            tick();

            // Assert
            expect(applySpy).toHaveBeenCalledWith(BoardChangeOperation.Added, validEvent.targetElement, { row: 1, col: 2 });
        }));
    });

    describe('applyBoardUpdate', () => {
        it('should call applyTileUpdate for tile elements', async () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                tileType: TileType.Grass,
            };
            const mockBoardState: BoardState = {
                tiles: [],
                items: [],
                dirtyRegions: new Set(),
            };
            boardStateServiceMock.getStateSnapshot.and.returnValue(mockBoardState);
            const applyTileSpy = spyOn<any>(service, 'applyTileUpdate').and.resolveTo();
            const applyItemSpy = spyOn<any>(service, 'applyItemUpdate').and.resolveTo();

            // Act
            await (service as any).applyBoardUpdate(BoardChangeOperation.Added, element, position);

            // Assert
            expect(applyTileSpy).toHaveBeenCalledWith(BoardChangeOperation.Added, element, position);
            expect(applyItemSpy).not.toHaveBeenCalled();
        });

        it('should call applyItemUpdate for item elements', async () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                itemType: ItemType.Potion,
            };
            const mockBoardState: BoardState = {
                tiles: [],
                items: [],
                dirtyRegions: new Set(),
            };
            boardStateServiceMock.getStateSnapshot.and.returnValue(mockBoardState);
            const applyTileSpy = spyOn<any>(service, 'applyTileUpdate').and.resolveTo();
            const applyItemSpy = spyOn<any>(service, 'applyItemUpdate').and.resolveTo();

            // Act
            await (service as any).applyBoardUpdate(BoardChangeOperation.Added, element, position);

            // Assert
            expect(applyTileSpy).not.toHaveBeenCalled();
            expect(applyItemSpy).toHaveBeenCalledWith(BoardChangeOperation.Added, element, position);
        });
    });

    describe('determineElementType', () => {
        it('should return TILE for elements with tileType', () => {
            // Arrange
            const tileElement: BoardElement = {
                position: { row: 0, col: 0 },
                tileType: TileType.Grass,
            };

            // Act
            const result = (service as any).determineElementType(tileElement);

            // Assert
            expect(result).toBe(BoardElementType.Tile);
        });

        it('should return ITEM for elements without tileType', () => {
            // Arrange
            const itemElement: BoardElement = {
                position: { row: 0, col: 0 },
                itemType: ItemType.Potion,
            };

            // Act
            const result = (service as any).determineElementType(itemElement);

            // Assert
            expect(result).toBe(BoardElementType.Item);
        });
    });

    describe('applyTileUpdate', () => {
        it('should not update if element has no tileType', async () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
            };
            const prepareUpdatedTilesSpy = spyOn<any>(service, 'prepareUpdatedTiles');

            // Act
            await (service as any).applyTileUpdate(BoardChangeOperation.Added, element, position);

            // Assert
            expect(prepareUpdatedTilesSpy).not.toHaveBeenCalled();
        });

        it('should update tiles based on operation', async () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                tileType: TileType.Grass,
            };
            const mockBoardState: BoardState = {
                tiles: [[]] as any,
                items: [],
                dirtyRegions: new Set(),
            };
            const mockUpdatedTiles: CanvasTile[][] = [[]] as any;

            boardStateServiceMock.getStateSnapshot.and.returnValue(mockBoardState);
            spyOn<any>(service, 'prepareUpdatedTiles').and.returnValue(mockUpdatedTiles);
            spyOn<any>(service, 'updateTileBasedOnOperation');
            spyOn<any>(service, 'applyTileStateChange').and.resolveTo();

            // Act
            await (service as any).applyTileUpdate(BoardChangeOperation.Added, element, position);

            // Assert
            expect(boardStateServiceMock.getStateSnapshot).toHaveBeenCalled();
            expect((service as any).updateTileBasedOnOperation).toHaveBeenCalledWith(mockUpdatedTiles, BoardChangeOperation.Added, element, position);
            expect((service as any).applyTileStateChange).toHaveBeenCalledWith(mockBoardState, mockUpdatedTiles, position);
        });
    });

    describe('prepareUpdatedTiles', () => {
        it('should create row array if it does not exist', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const mockBoardState: BoardState = {
                tiles: [],
                items: [],
                dirtyRegions: new Set(),
            };

            // Act
            const result = (service as any).prepareUpdatedTiles(mockBoardState, position);

            // Assert
            // Create a sparse array with an empty array at position.row
            const expected = [];
            expected[1] = [];
            expect(result).toEqual(expected);
            expect(result).not.toBe(mockBoardState.tiles);
        });

        it('should copy existing row if it exists', () => {
            // Arrange
            const position: Position = { row: 0, col: 2 };
            const existingRow: CanvasTile[] = [
                { type: TileType.Grass, position: { row: 0, col: 0 } },
                { type: TileType.Water, position: { row: 0, col: 1 } },
            ];
            const mockBoardState: BoardState = {
                tiles: [existingRow],
                items: [],
                dirtyRegions: new Set(),
            };

            // Act
            const result = (service as any).prepareUpdatedTiles(mockBoardState, position);

            // Assert
            expect(result[0]).toEqual(existingRow);
            expect(result[0]).not.toBe(existingRow);
            expect(result).not.toBe(mockBoardState.tiles);
        });
    });

    describe('updateTileBasedOnOperation', () => {
        it('should add/update tile for Added operation', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                tileType: TileType.Grass,
            };
            const updatedTiles: CanvasTile[][] = [[], []];
            const createUpdatedTileSpy = spyOn<any>(service, 'createUpdatedTile').and.returnValue({
                type: TileType.Grass,
                position,
            });

            // Act
            (service as any).updateTileBasedOnOperation(updatedTiles, BoardChangeOperation.Added, element, position);

            // Assert
            expect(createUpdatedTileSpy).toHaveBeenCalledWith(element, position);
            expect(updatedTiles[1][2]).toEqual({ type: TileType.Grass, position });
        });

        it('should add/update tile for Changed operation', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                tileType: TileType.Water,
            };
            const updatedTiles: CanvasTile[][] = [[], []];
            const createUpdatedTileSpy = spyOn<any>(service, 'createUpdatedTile').and.returnValue({
                type: TileType.Water,
                position,
            });

            // Act
            (service as any).updateTileBasedOnOperation(updatedTiles, BoardChangeOperation.Changed, element, position);

            // Assert
            expect(createUpdatedTileSpy).toHaveBeenCalledWith(element, position);
            expect(updatedTiles[1][2]).toEqual({ type: TileType.Water, position });
        });

        it('should restore default tile for Removed operation', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                tileType: TileType.Water,
            };
            const updatedTiles: CanvasTile[][] = [[], []];
            const createDefaultTileSpy = spyOn<any>(service, 'createDefaultTile').and.returnValue({
                type: TileType.Grass,
                position,
            });

            // Act
            (service as any).updateTileBasedOnOperation(updatedTiles, BoardChangeOperation.Removed, element, position);

            // Assert
            expect(createDefaultTileSpy).toHaveBeenCalledWith(position);
            expect(updatedTiles[1][2]).toEqual({ type: TileType.Grass, position });
        });
    });

    describe('createUpdatedTile', () => {
        it('should create tile with doorState if provided', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                tileType: TileType.Door,
                doorState: DoorState.Closed,
            };

            // Act
            const result = (service as any).createUpdatedTile(element, position);

            // Assert
            expect(result).toEqual({
                type: TileType.Door,
                position: { row: 1, col: 2 },
                doorState: DoorState.Closed,
            });
        });

        it('should create tile without doorState if not provided', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                tileType: TileType.Grass,
            };

            // Act
            const result = (service as any).createUpdatedTile(element, position);

            // Assert
            expect(result).toEqual({
                type: TileType.Grass,
                position: { row: 1, col: 2 },
            });
        });
    });

    describe('createDefaultTile', () => {
        it('should create default grass tile', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };

            // Act
            const result = (service as any).createDefaultTile(position);

            // Assert
            expect(result).toEqual({
                type: TileType.Grass,
                position: { row: 1, col: 2 },
            });
        });
    });

    describe('applyTileStateChange', () => {
        it('should update board state and mark tile as dirty', async () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const currentState: BoardState = {
                tiles: [],
                items: [],
                dirtyRegions: new Set(),
            };
            const updatedTiles: CanvasTile[][] = [[]];

            // Act
            await (service as any).applyTileStateChange(currentState, updatedTiles, position);

            // Assert
            expect(boardStateServiceMock.state.set).toHaveBeenCalledWith({
                ...currentState,
                tiles: updatedTiles,
            });
            expect(boardStateServiceMock.markTileDirty).toHaveBeenCalledWith(position);
        });
    });

    describe('applyItemUpdate', () => {
        it('should remove item for Removed operation', async () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                itemType: ItemType.Potion,
            };
            const currentState: BoardState = {
                tiles: [],
                items: [],
                dirtyRegions: new Set(),
            };
            const updatedItems: CanvasItem[] = [];

            boardStateServiceMock.getStateSnapshot.and.returnValue(currentState);
            spyOn<any>(service, 'handleItemRemoval').and.returnValue(updatedItems);
            spyOn<any>(service, 'applyItemStateChange').and.resolveTo();

            // Act
            await (service as any).applyItemUpdate(BoardChangeOperation.Removed, element, position);

            // Assert
            expect(boardStateServiceMock.getStateSnapshot).toHaveBeenCalled();
            expect((service as any).handleItemRemoval).toHaveBeenCalledWith(currentState.items, position);
            expect((service as any).applyItemStateChange).toHaveBeenCalledWith(currentState, updatedItems, position);
        });

        it('should not update if element has no itemType for non-removal operations', async () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
            };
            spyOn<any>(service, 'getUpdatedItemsBasedOnOperation');

            // Act
            await (service as any).applyItemUpdate(BoardChangeOperation.Added, element, position);

            // Assert
            expect((service as any).getUpdatedItemsBasedOnOperation).not.toHaveBeenCalled();
        });

        it('should update items for non-removal operations with itemType', async () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                itemType: ItemType.Potion,
            };
            const currentState: BoardState = {
                tiles: [],
                items: [],
                dirtyRegions: new Set(),
            };
            const updatedItems: CanvasItem[] = [
                {
                    id: 'test-id',
                    type: ItemType.Potion,
                    position,
                },
            ];

            boardStateServiceMock.getStateSnapshot.and.returnValue(currentState);
            spyOn<any>(service, 'getUpdatedItemsBasedOnOperation').and.returnValue(updatedItems);
            spyOn<any>(service, 'applyItemStateChange').and.resolveTo();

            // Act
            await (service as any).applyItemUpdate(BoardChangeOperation.Added, element, position);

            // Assert
            expect(boardStateServiceMock.getStateSnapshot).toHaveBeenCalled();
            expect((service as any).getUpdatedItemsBasedOnOperation).toHaveBeenCalledWith(
                currentState.items,
                BoardChangeOperation.Added,
                element,
                position,
            );
            expect((service as any).applyItemStateChange).toHaveBeenCalledWith(currentState, updatedItems, position);
        });
    });

    describe('getUpdatedItemsBasedOnOperation', () => {
        it('should handle Added operation', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                itemType: ItemType.Potion,
            };
            const currentItems: CanvasItem[] = [];
            spyOn<any>(service, 'handleItemAddition').and.returnValue([
                {
                    id: 'test-id',
                    type: ItemType.Potion,
                    position,
                },
            ]);

            // Act
            const result = (service as any).getUpdatedItemsBasedOnOperation(currentItems, BoardChangeOperation.Added, element, position);

            // Assert
            expect((service as any).handleItemAddition).toHaveBeenCalledWith(currentItems, element, position);
            expect(result.length).toBe(1);
        });

        it('should handle Changed operation', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                itemType: ItemType.Potion,
            };
            const currentItems: CanvasItem[] = [];
            spyOn<any>(service, 'handleItemChange').and.returnValue([
                {
                    id: 'test-id',
                    type: ItemType.Potion,
                    position,
                },
            ]);

            // Act
            const result = (service as any).getUpdatedItemsBasedOnOperation(currentItems, BoardChangeOperation.Changed, element, position);

            // Assert
            expect((service as any).handleItemChange).toHaveBeenCalledWith(currentItems, element, position);
            expect(result.length).toBe(1);
        });

        it('should handle Removed operation', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
            };
            const currentItems: CanvasItem[] = [
                {
                    id: 'test-id',
                    type: ItemType.Potion,
                    position,
                },
            ];
            spyOn<any>(service, 'handleItemRemoval').and.returnValue([]);

            // Act
            const result = (service as any).getUpdatedItemsBasedOnOperation(currentItems, BoardChangeOperation.Removed, element, position);

            // Assert
            expect((service as any).handleItemRemoval).toHaveBeenCalledWith(currentItems, position);
            expect(result.length).toBe(0);
        });

        it('should return copy of current items for unknown operations', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
            };
            const currentItems: CanvasItem[] = [
                {
                    id: 'test-id',
                    type: ItemType.Potion,
                    position: { row: 0, col: 0 },
                },
            ];

            // Act
            const result = (service as any).getUpdatedItemsBasedOnOperation(currentItems, 'UNKNOWN_OPERATION' as any, element, position);

            // Assert
            expect(result).toEqual(currentItems);
            expect(result).not.toBe(currentItems);
        });
    });

    describe('handleItemAddition', () => {
        it('should add new item to items array', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                itemType: ItemType.Potion,
            };
            const currentItems: CanvasItem[] = [];
            const mockItem: CanvasItem = {
                id: 'test-id',
                type: ItemType.Potion,
                position,
            };
            spyOn<any>(service, 'createItemObject').and.returnValue(mockItem);

            // Act
            const result = (service as any).handleItemAddition(currentItems, element, position);

            // Assert
            expect(result.length).toBe(1);
            expect(result[0]).toBe(mockItem);
            expect(result).not.toBe(currentItems);
        });
    });

    describe('handleItemChange', () => {
        it('should update existing item', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                itemType: ItemType.Boat,
            };
            const currentItems: CanvasItem[] = [
                {
                    id: 'test-id',
                    type: ItemType.Potion,
                    position,
                },
            ];
            const mockItem: CanvasItem = {
                id: 'new-id',
                type: ItemType.Boat,
                position,
            };
            spyOn<any>(service, 'findItemIndex').and.returnValue(0);
            spyOn<any>(service, 'createItemObject').and.returnValue(mockItem);

            // Act
            const result = (service as any).handleItemChange(currentItems, element, position);

            // Assert
            expect(result.length).toBe(1);
            expect(result[0]).toBe(mockItem);
            expect(result).not.toBe(currentItems);
        });

        it('should add item if not found', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                itemType: ItemType.Potion,
            };
            const currentItems: CanvasItem[] = [];
            const mockAddedItems = [
                {
                    id: 'test-id',
                    type: ItemType.Potion,
                    position,
                },
            ];
            spyOn<any>(service, 'findItemIndex').and.returnValue(-1);
            spyOn<any>(service, 'handleItemAddition').and.returnValue(mockAddedItems);

            // Act
            (service as any).handleItemChange(currentItems, element, position);

            // Assert
            expect((service as any).handleItemAddition).toHaveBeenCalledWith(currentItems, element, position);
        });
    });

    describe('handleItemRemoval', () => {
        it('should filter out item at position', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const currentItems: CanvasItem[] = [
                {
                    id: 'item1',
                    type: ItemType.Potion,
                    position: { row: 0, col: 0 },
                },
                {
                    id: 'item2',
                    type: ItemType.Boat,
                    position,
                },
                {
                    id: 'item3',
                    type: ItemType.Potion,
                    position: { row: 3, col: 3 },
                },
            ];

            // Act
            const result = (service as any).handleItemRemoval(currentItems, position);

            // Assert
            expect(result.length).toBe(2);
            expect(result.find((item: CanvasItem) => item.id === 'item2')).toBeUndefined();
        });

        it('should return copy of array if no items match position', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const currentItems: CanvasItem[] = [
                {
                    id: 'item1',
                    type: ItemType.Potion,
                    position: { row: 0, col: 0 },
                },
            ];

            // Act
            const result = (service as any).handleItemRemoval(currentItems, position);

            // Assert
            expect(result.length).toBe(1);
            expect(result).not.toBe(currentItems);
        });
    });

    describe('findItemIndex', () => {
        it('should return index of item at position', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const currentItems: CanvasItem[] = [
                {
                    id: 'item1',
                    type: ItemType.Potion,
                    position: { row: 0, col: 0 },
                },
                {
                    id: 'item2',
                    type: ItemType.Boat,
                    position,
                },
            ];

            // Act
            const result = (service as any).findItemIndex(currentItems, position);

            // Assert
            expect(result).toBe(1);
        });

        it('should return -1 if item not found', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const currentItems: CanvasItem[] = [
                {
                    id: 'item1',
                    type: ItemType.Potion,
                    position: { row: 0, col: 0 },
                },
            ];

            // Act
            const result = (service as any).findItemIndex(currentItems, position);

            // Assert
            expect(result).toBe(-1);
        });
    });

    describe('createItemObject', () => {
        it('should create new item with UUID', () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const element: BoardElement = {
                position,
                itemType: ItemType.Potion,
            };

            // Act
            const result = (service as any).createItemObject(element, position);

            // Assert
            expect(result.type).toBe(ItemType.Potion);
            expect(result.position).toEqual(position);
            expect(result.position).not.toBe(position);
            expect(result.id).toBeDefined();
            expect(typeof result.id).toBe('string');
        });
    });

    describe('applyItemStateChange', () => {
        it('should update board state and mark item as dirty', async () => {
            // Arrange
            const position: Position = { row: 1, col: 2 };
            const currentState: BoardState = {
                tiles: [],
                items: [],
                dirtyRegions: new Set(),
            };
            const updatedItems: CanvasItem[] = [
                {
                    id: 'test-id',
                    type: ItemType.Potion,
                    position,
                },
            ];
            boardStateServiceMock.ensureUniqueItemAtPosition.and.resolveTo();
            itemRendererServiceMock.forceBufferFlush.and.resolveTo();

            // Act
            await (service as any).applyItemStateChange(currentState, updatedItems, position);

            // Assert
            expect(boardStateServiceMock.state.set).toHaveBeenCalledWith({
                ...currentState,
                items: updatedItems,
            });
            expect(boardStateServiceMock.markItemDirty).toHaveBeenCalledWith(position);
            expect(boardStateServiceMock.ensureUniqueItemAtPosition).toHaveBeenCalledWith(position);
            expect(itemRendererServiceMock.forceBufferFlush).toHaveBeenCalled();
        });
    });
});
