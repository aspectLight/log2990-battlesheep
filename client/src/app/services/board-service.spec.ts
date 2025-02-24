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
            { type: TileType.Door, position: { row: 1, col: 0 }, doorState: DoorState.Closed }
        ]] as CanvasTile[][],
        items: [
            { type: ItemType.SpawnPoint, position: { row: 0, col: 0 } },
            { type: ItemType.Bone, position: { row: 2, col: 2 } }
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

        it('should initialize with empty state when no tiles/items provided', () => {
            service.initialize(mockConfig);
            const state = service['state']();
            expect(state?.tiles).toEqual([]);
            expect(state?.items).toEqual([]);
        });

        it('should initialize with provided tiles and items', () => {
            const configWithData = {
                ...mockConfig,
                tiles: mockState.tiles,
                items: mockState.items
            };
            service.initialize(configWithData);
            expect(service.tiles()).toEqual(mockState.tiles);
            expect(service.items()).toEqual(mockState.items);
        });
    });

    describe('initialization state', () => {
        it('should return null validation state when not initialized', () => {
            expect(service.validationState()).toBeNull();
        });

        it('should return validation state when initialized', () => {
            service.initialize(mockConfig);
            expect(service.validationState()).not.toBeNull();
        });
    });

    describe('getStateSnapshot', () => {
        it('should throw error when state is not initialized', () => {
            expect(() => service['getStateSnapshot']()).toThrow(new Error('Board state not initialized'));
        });

        it('should return current state when initialized', () => {
            service.initialize(mockConfig);
            service['state'].set(mockState);
            expect(service['getStateSnapshot']()).toEqual(mockState);
        });
    });

    describe('position comparison and item movement', () => {
        beforeEach(() => {
            service.initialize(mockConfig);
            service['state'].set(mockState);
        });

        describe('isSamePosition', () => {
            it('should return true for same positions', () => {
                const pos1 = { row: 1, col: 1 };
                const pos2 = { row: 1, col: 1 };
                expect(service.isSamePosition(pos1, pos2)).toBe(true);
            });

            it('should return false for different positions', () => {
                const pos1 = { row: 1, col: 1 };
                const pos2 = { row: 1, col: 2 };
                expect(service.isSamePosition(pos1, pos2)).toBe(false);
            });
        });


        describe('findMovedItemPosition', () => {
            const currentItem = { type: ItemType.Bone, position: { row: 2, col: 2 } };

            it('should return target position if same type item exists there', () => {
                const sourcePos = { row: 2, col: 2 };
                const targetPos = { row: 0, col: 0 };
                service.addItemToBoard({ type: ItemType.Bone, position: targetPos });
                
                const result = service.findMovedItemPosition(currentItem, sourcePos, targetPos);
                expect(result).toEqual(targetPos);
            });

            it('should find nearby position with same type item', () => {
                const sourcePos = { row: 2, col: 2 };
                const targetPos = { row: 3, col: 3 };
                const nearbyPos = { row: 4, col: 4 };
                service.addItemToBoard({ type: ItemType.Bone, position: nearbyPos });

                const result = service.findMovedItemPosition(currentItem, sourcePos, targetPos);
                expect(result).toEqual(nearbyPos);
            });

            it('should return null if no valid position found', () => {
                const sourcePos = { row: 2, col: 2 };
                const targetPos = { row: 5, col: 5 };

                const result = service.findMovedItemPosition(currentItem, sourcePos, targetPos);
                expect(result).toBeNull();
            });
        });

        describe('moveItemWithValidation', () => {
            it('should move item to target position if valid', () => {
                const sourcePos = { row: 2, col: 2 };
                const targetPos = { row: 3, col: 3 };

                const result = service.moveItemWithValidation(sourcePos, targetPos);
                expect(result).toEqual(targetPos);
                expect(service.findItemAtPosition(targetPos)?.type).toBe(ItemType.Bone);
                expect(service.findItemAtPosition(sourcePos)).toBeNull();
            });

            it('should not move item to wall tile', () => {
                const sourcePos = { row: 2, col: 2 };
                const targetPos = { row: 0, col: 1 }; // Wall position from mockState

                const result = service.moveItemWithValidation(sourcePos, targetPos);
                expect(result).toBeNull();
                expect(service.findItemAtPosition(sourcePos)?.type).toBe(ItemType.Bone);
            });

            it('should not move item to door tile', () => {
                const sourcePos = { row: 2, col: 2 };
                const targetPos = { row: 1, col: 0 }; // Door position from mockState

                const result = service.moveItemWithValidation(sourcePos, targetPos);
                expect(result).toBeNull();
                expect(service.findItemAtPosition(sourcePos)?.type).toBe(ItemType.Bone);
            });

            it('should not move item to occupied position', () => {
                const sourcePos = { row: 2, col: 2 };
                const targetPos = { row: 0, col: 0 }; // SpawnPoint position from mockState

                const result = service.moveItemWithValidation(sourcePos, targetPos);
                expect(result).toBeNull();
                expect(service.findItemAtPosition(sourcePos)?.type).toBe(ItemType.Bone);
            });

            it('should return null when source position has no item', () => {
                const sourcePos = { row: 5, col: 5 };
                const targetPos = { row: 3, col: 3 };

                const result = service.moveItemWithValidation(sourcePos, targetPos);
                expect(result).toBeNull();
            });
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

        it('should call verifier service with correct parameters', () => {
            service.validationState();
            expect(verifierService.verifyFlagRequirement).toHaveBeenCalledWith(mockState.items, mockConfig.gameMode);
            expect(verifierService.verifySpawnPointRequirements).toHaveBeenCalledWith(mockState.items, mockConfig.gameSize);
            expect(verifierService.verifyMinimumItemsRequirements).toHaveBeenCalledWith(mockState.items, mockConfig.gameSize);
            expect(verifierService.verifyDoorRequirements).toHaveBeenCalledWith(mockState.tiles);
            expect(verifierService.verifySurfaceRequirements).toHaveBeenCalledWith(mockState.tiles);
            expect(verifierService.verifyAccessibility).toHaveBeenCalledWith(mockState.tiles);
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
            expect(service.isWithinGrid({ row: -1, col: 0 }, 8)).toBe(false);
            expect(service.isWithinGrid({ row: 0, col: -1 }, 8)).toBe(false);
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

        it('should notify observer when items change', () => {
            const observer = { 
                onItemsChanged: jasmine.createSpy('onItemsChanged'),
                update: jasmine.createSpy('update')
            };
            service['observer'] = observer;
            
            const newItem: CanvasItem = { type: ItemType.Bone, position: { row: 1, col: 1 } };
            service.addItemToBoard(newItem);
            
            expect(observer.onItemsChanged).toHaveBeenCalled();
        });
    });
    describe('changeTileAt', () => {
        beforeEach(() => {
            service.initialize(mockConfig);
            service['state'].set(mockState);
        });

        it('should change tile type at specified position', () => {
            const position = { row: 0, col: 0 };
            const newType = TileType.Wall;
            
            service.changeTileAt(position, newType);
            
            const updatedTile = service.getTileAt(position);
            expect(updatedTile.type).toBe(newType);
        });

        it('should mark area as dirty after changing tile', () => {
            const position = { row: 0, col: 0 };
            const spy = spyOn(service, 'markAreaDirty');
            
            service.changeTileAt(position, TileType.Wall);
            
            expect(spy).toHaveBeenCalledWith([position]);
        });

        it('should return validation result after changing tile', () => {
            const position = { row: 0, col: 0 };
            const result = service.changeTileAt(position, TileType.Wall);
            
            expect(result).toBe(service.isValid());
        });
    });

    describe('reset', () => {
        it('should reset the service state', () => {
            service.initialize(mockConfig);
            service.reset();
            expect(service['state']()).toBeNull();
            expect(service['config']()).toBeNull();
        });

        it('should clear observer on reset', () => {
            const observer = { 
                onItemsChanged: jasmine.createSpy('onItemsChanged'),
                update: jasmine.createSpy('update')
            };
            service['observer'] = observer;
            service.reset();
            expect(service['observer']).toBeUndefined();
        });
    });
});
