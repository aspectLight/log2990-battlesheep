import { TestBed } from '@angular/core/testing';
import { GameMode } from '@app/shared/enums/game-mode.enum';
import { GameSize } from '@app/shared/enums/game-size.enum';
import { ItemType } from '@app/shared/enums/item.enum';
import { DoorState, TileType } from '@app/shared/enums/tile.enum';
import { BoardConfig, BoardState } from '@app/shared/interfaces/board.interface';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas.interface';
import { BoardService } from './board-service';
import { BoardVerifierService } from './board-verifier.service';

describe('BoardService', () => {
    let service: BoardService;
    let verifierService: jasmine.SpyObj<BoardVerifierService>;

    const mockConfig: BoardConfig = {
        gameMode: GameMode.Classic,
        gameSize: GameSize.Small,
        tiles: [],
        items: []
    };

    const mockState: BoardState = {
        tiles: [[
            { type: TileType.Grass, position: { row: 0, col: 0 } },
            { type: TileType.Wall, position: { row: 0, col: 1 } },
            { type: TileType.Door, position: { row: 1, col: 0 }, state: DoorState.Closed }
        ]] as CanvasTile[][],
        items: [
            { type: ItemType.SpawnPoint, position: { row: 0, col: 0 } }
        ] as CanvasItem[],
        dirtyRegions: new Set()
    };

    beforeEach(() => {
        verifierService = jasmine.createSpyObj('BoardVerifierService', [
            'verifyFlagRequirement',
            'verifySpawnPointRequirements',
            'verifyMinimumItemsRequirements',
            'verifyDoorRequirements',
            'verifySurfaceRequirements',
            'verifyAccessibility'
        ]);

        TestBed.configureTestingModule({
            providers: [
                BoardService,
                { provide: BoardVerifierService, useValue: verifierService }
            ]
        });

        service = TestBed.inject(BoardService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('initialize', () => {
        it('should initialize the board with config', () => {
            service.initialize(mockConfig);
            expect(service.gameMode()).toBe(GameMode.Classic);
            expect(service.gameSize()).toBe(GameSize.Small);
        });
    });

    describe('computed properties', () => {
        beforeEach(() => {
            service.initialize(mockConfig);
            service['state'].set(mockState);
        });

        it('should return tiles', () => {
            expect(service.tiles()).toEqual(mockState.tiles);
        });

        it('should return items', () => {
            expect(service.items()).toEqual(mockState.items);
        });

        it('should return gameMode', () => {
            expect(service.gameMode()).toBe(mockConfig.gameMode);
        });

        it('should return gameSize', () => {
            expect(service.gameSize()).toBe(mockConfig.gameSize);
        });
    });

    describe('validation', () => {
        beforeEach(() => {
            service.initialize(mockConfig);
            service['state'].set(mockState);

            verifierService.verifyFlagRequirement.and.returnValue(true);
            verifierService.verifySpawnPointRequirements.and.returnValue(true);
            verifierService.verifyMinimumItemsRequirements.and.returnValue(true);
            verifierService.verifyDoorRequirements.and.returnValue(true);
            verifierService.verifySurfaceRequirements.and.returnValue(true);
            verifierService.verifyAccessibility.and.returnValue(true);
        });

        it('should return null validation state when not initialized', () => {
            service.reset();
            expect(service.validationState()).toBeNull();
        });

        it('should validate all requirements', () => {
            const validationState = service.validationState();
            expect(validationState?.flagRequirement).toBe(true);
            expect(validationState?.spawnPointRequirements).toBe(true);
            expect(validationState?.minimumItemsRequirements).toBe(true);
            expect(validationState?.doorRequirements).toBe(true);
            expect(validationState?.surfaceRequirements).toBe(true);
            expect(validationState?.accessibility).toBe(true);
        });

        it('should return true when all validations pass', () => {
            expect(service.isValid()).toBe(true);
        });

        it('should return false when any validation fails', () => {
            verifierService.verifyFlagRequirement.and.returnValue(false);
            expect(service.isValid()).toBe(false);
        });
    });

    describe('board operations', () => {
        beforeEach(() => {
            service.initialize(mockConfig);
            service['state'].set(mockState);
        });

        it('should find item at position', () => {
            const item = service.findItemAtPosition({ row: 0, col: 0 });
            expect(item).toEqual({ type: ItemType.SpawnPoint, position: { row: 0, col: 0 } });
        });

        it('should return null when no item found at position', () => {
            const item = service.findItemAtPosition({ row: 1, col: 1 });
            expect(item).toBeNull();
        });

        it('should get tile at position', () => {
            const tile = service.getTileAt({ row: 0, col: 0 });
            expect(tile).toEqual({ type: TileType.Grass, position: { row: 0, col: 0 } });
        });

        it('should check if position is within grid', () => {
            expect(service.isWithinGrid({ row: 0, col: 0 }, 8)).toBe(true);
            expect(service.isWithinGrid({ row: 8, col: 8 }, 8)).toBe(false);
        });

        it('should add item to board', () => {
            const newItem: CanvasItem = { type: ItemType.Bone, position: { row: 1, col: 1 } };
            service.addItemToBoard(newItem);
            expect(service.findItemAtPosition(newItem.position)).toEqual(newItem);
        });

        it('should remove item from board', () => {
            const position = { row: 0, col: 0 };
            expect(service.removeItemAtPosition(position)).toBe(true);
            expect(service.findItemAtPosition(position)).toBeNull();
        });

        it('should return false when removing non-existent item', () => {
            expect(service.removeItemAtPosition({ row: 1, col: 1 })).toBe(false);
        });
    });

    describe('reset', () => {
        it('should reset the service state', () => {
            service.initialize(mockConfig);
            service.reset();
            expect(service['state']()).toBeNull();
            expect(service['config']()).toBeNull();
        });
    });
});


