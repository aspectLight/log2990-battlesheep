/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';

import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardConfig } from '@app/interfaces/game/board.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { TerrainTileDto, WorldMapDto, WorldObjectDto } from '@common/dtos/game-event.dto';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { GameInitMapper } from './game-init.mapper';

fdescribe('GameInitMapper', () => {
    let service: GameInitMapper;

    const TEST_ROW_0 = 0;
    const TEST_COL_0 = 0;
    const TEST_ROW_1 = 1;
    const TEST_COL_1 = 1;

    const TEST_COORDINATE_0_0: GridCoordinateDto = { row: TEST_ROW_0, col: TEST_COL_0 };
    const TEST_COORDINATE_0_1: GridCoordinateDto = { row: TEST_ROW_0, col: TEST_COL_1 };
    const TEST_COORDINATE_1_0: GridCoordinateDto = { row: TEST_ROW_1, col: TEST_COL_0 };
    const TEST_COORDINATE_1_1: GridCoordinateDto = { row: TEST_ROW_1, col: TEST_COL_1 };

    const TEST_TERRAIN_TILES: TerrainTileDto[][] = [
        [
            { type: TileType.Grass, position: TEST_COORDINATE_0_0 },
            { type: TileType.Water, position: TEST_COORDINATE_0_1 },
        ],
        [
            { type: TileType.Wall, position: TEST_COORDINATE_1_0 },
            { type: TileType.Ice, position: TEST_COORDINATE_1_1 },
        ],
    ];

    const TEST_WORLD_OBJECTS: WorldObjectDto[] = [
        { type: ItemType.Flag, position: TEST_COORDINATE_0_0 },
        { type: ItemType.Potion, position: TEST_COORDINATE_1_1 },
    ];

    const TEST_WORLD_MAP: WorldMapDto = {
        size: GameSize.Small,
        terrain: TEST_TERRAIN_TILES,
        objects: TEST_WORLD_OBJECTS,
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [GameInitMapper],
        });
        service = TestBed.inject(GameInitMapper);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('mapToBoardConfig', () => {
        it('should map world map to board config with correct game mode and size', () => {
            const result: BoardConfig = service.mapToBoardConfig(TEST_WORLD_MAP);

            expect(result).toBeTruthy();
            expect(result.gameMode).toBe(GameMode.Classic);
            expect(result.gameSize).toBe(GameSize.Small);
        });

        it('should map terrain tiles correctly', () => {
            const result: BoardConfig = service.mapToBoardConfig(TEST_WORLD_MAP);

            expect(result.tiles).toBeDefined();
            const tiles = result.tiles || [];
            expect(tiles.length).toBe(2);
            expect(tiles[0].length).toBe(2);

            expect(tiles[0][0].type).toBe(TileType.Grass);
            expect(tiles[0][0].position).toEqual({ row: TEST_ROW_0, col: TEST_COL_0 });
            expect(tiles[0][1].type).toBe(TileType.Water);
            expect(tiles[0][1].position).toEqual({ row: TEST_ROW_0, col: TEST_COL_1 });

            expect(tiles[1][0].type).toBe(TileType.Wall);
            expect(tiles[1][0].position).toEqual({ row: TEST_ROW_1, col: TEST_COL_0 });
            expect(tiles[1][1].type).toBe(TileType.Ice);
            expect(tiles[1][1].position).toEqual({ row: TEST_ROW_1, col: TEST_COL_1 });
        });

        it('should map world objects correctly', () => {
            const result: BoardConfig = service.mapToBoardConfig(TEST_WORLD_MAP);

            expect(result.items).toBeDefined();
            const items = result.items || [];
            expect(items.length).toBe(2);

            expect(items[0].type).toBe(ItemType.Flag);
            expect(items[0].position).toEqual({ row: TEST_ROW_0, col: TEST_COL_0 });

            expect(items[1].type).toBe(ItemType.Potion);
            expect(items[1].position).toEqual({ row: TEST_ROW_1, col: TEST_COL_1 });
        });

        it('should handle empty terrain and objects arrays', () => {
            const emptyWorldMap: WorldMapDto = {
                size: GameSize.Medium,
                terrain: [],
                objects: [],
            };

            const result: BoardConfig = service.mapToBoardConfig(emptyWorldMap);

            expect(result).toBeTruthy();
            expect(result.gameMode).toBe(GameMode.Classic);
            expect(result.gameSize).toBe(GameSize.Medium);
            expect(result.tiles).toEqual([]);
            expect(result.items).toEqual([]);
        });
    });

    describe('mapTerrainToTiles (private)', () => {
        it('should map terrain tiles to canvas tiles', () => {
            const result: CanvasTile[][] = (service as any).mapTerrainToTiles(TEST_TERRAIN_TILES);

            expect(result.length).toBe(2);
            expect(result[0].length).toBe(2);

            expect(result[1][0].type).toBe(TileType.Wall);
            expect(result[1][0].position).toEqual({ row: TEST_ROW_1, col: TEST_COL_0 });
            expect(result[1][0].position).not.toBe(TEST_COORDINATE_1_0);
        });

        it('should create new position objects when mapping', () => {
            const result: CanvasTile[][] = (service as any).mapTerrainToTiles(TEST_TERRAIN_TILES);

            const sourcePosition = TEST_TERRAIN_TILES[0][0].position;
            const resultPosition = result[0][0].position;

            expect(resultPosition).not.toBe(sourcePosition);
            expect(resultPosition).toEqual({ row: sourcePosition.row, col: sourcePosition.col });
        });

        it('should handle empty terrain array', () => {
            const result: CanvasTile[][] = (service as any).mapTerrainToTiles([]);

            expect(result).toEqual([]);
        });

        it('should set doorState when tile type is Door', () => {
            // Arrange
            const doorTileWithState = {
                type: TileType.Door,
                position: { row: 0, col: 0 },
                doorState: DoorState.Closed,
            };
            const doorTileWithoutState = {
                type: TileType.Door,
                position: { row: 0, col: 1 },
            };
            const terrainWithDoors = [[doorTileWithState, doorTileWithoutState]];

            // Act
            const result: CanvasTile[][] = (service as any).mapTerrainToTiles(terrainWithDoors);

            // Assert
            expect(result[0][0].type).toBe(TileType.Door);
            expect(result[0][0].doorState).toBe(DoorState.Closed);

            expect(result[0][1].type).toBe(TileType.Door);
            expect(result[0][1].doorState).toBe(DoorState.Open); // Default value
        });
    });

    describe('mapObjectsToItems (private)', () => {
        it('should map world objects to canvas items', () => {
            const result: CanvasItem[] = (service as any).mapObjectsToItems(TEST_WORLD_OBJECTS);

            expect(result.length).toBe(2);

            expect(result[0].type).toBe(ItemType.Flag);
            expect(result[0].position).toEqual({ row: TEST_ROW_0, col: TEST_COL_0 });
            expect(result[1].type).toBe(ItemType.Potion);
            expect(result[1].position).toEqual({ row: TEST_ROW_1, col: TEST_COL_1 });
        });

        it('should create new position objects when mapping items', () => {
            const result: CanvasItem[] = (service as any).mapObjectsToItems(TEST_WORLD_OBJECTS);

            const sourcePosition = TEST_WORLD_OBJECTS[0].position;
            const resultPosition = result[0].position;

            expect(resultPosition).not.toBe(sourcePosition);
            expect(resultPosition).toEqual({ row: sourcePosition.row, col: sourcePosition.col });
        });

        it('should handle empty objects array', () => {
            const result: CanvasItem[] = (service as any).mapObjectsToItems([]);

            expect(result).toEqual([]);
        });
    });

    describe('mapGridCoordinateToPosition (private)', () => {
        it('should map grid coordinate to position', () => {
            const coordinate: GridCoordinateDto = { row: 3, col: 5 };

            const result: Position = (service as any).mapGridCoordinateToPosition(coordinate);

            expect(result).toBeTruthy();

            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(result.row).toBe(3);

            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(result.col).toBe(5);
        });

        it('should create a new object and not return the input object', () => {
            const coordinate: GridCoordinateDto = { row: 3, col: 5 };

            const result: Position = (service as any).mapGridCoordinateToPosition(coordinate);

            expect(result).not.toBe(coordinate);
            expect(result).toEqual({ row: 3, col: 5 });
        });
    });
});
