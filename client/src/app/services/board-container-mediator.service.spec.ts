import { TestBed } from '@angular/core/testing';
import { GameMode } from '@app/shared/enums/game-mode.enum';
import { GameSize } from '@app/shared/enums/game-size.enum';
import { ItemType } from '@app/shared/enums/item.enum';
import { TileType } from '@app/shared/enums/tile.enum';
import { GameEditionConfig } from '@app/shared/interfaces/game-edition.interface';
import { Position } from '@app/shared/interfaces/position.interface';
import { BoardContainerMediator } from './board-container-mediator.service';
import { BoardService } from './board-service';
import { ContainerService } from './container.service';

const MAX_DISTANCE_TEST = 3;

// interface PrivateMethodAccess {
//     findValidPositionAtDistance(position: Position, distance: number, gridSize: number): Position | null;
//     findValidPositionInRange(position: Position, maxDistance: number, gridSize: number): Position | null;
// }

describe('BoardContainerMediator', () => {
    let mediator: BoardContainerMediator;
    let boardService: jasmine.SpyObj<BoardService>;
    let containerService: jasmine.SpyObj<ContainerService>;

    beforeEach(() => {
        const boardServiceSpy = jasmine.createSpyObj('BoardService', [
            'initialize',
            'reset',
            'findItemAtPosition',
            'removeItemAtPosition',
            'getTileAt',
            'addItemToBoard',
            'isWithinGrid',
            'gameSize',
        ]);
        const containerServiceSpy = jasmine.createSpyObj('ContainerService', ['initialize', 'reset', 'addItem', 'removeItem'], {
            items: { signal: true },
        });

        TestBed.configureTestingModule({
            providers: [
                BoardContainerMediator,
                { provide: BoardService, useValue: boardServiceSpy },
                { provide: ContainerService, useValue: containerServiceSpy },
            ],
        });

        mediator = TestBed.inject(BoardContainerMediator);
        boardService = TestBed.inject(BoardService) as jasmine.SpyObj<BoardService>;
        containerService = TestBed.inject(ContainerService) as jasmine.SpyObj<ContainerService>;
    });

    it('should be created', () => {
        expect(mediator).toBeTruthy();
    });

    describe('initialize', () => {
        it('should initialize board and container services with the provided config', () => {
            const config: GameEditionConfig = {
                gameMode: GameMode.CaptureTheFlag,
                gameSize: GameSize.Medium,
                tiles: [],
                items: [],
            };

            mediator.initialize(config);

            expect(boardService.initialize).toHaveBeenCalledWith(jasmine.any(Object));
            expect(containerService.initialize).toHaveBeenCalledWith(jasmine.any(Object));
        });

        it('should handle items in config when calculating container items', () => {
            const config: GameEditionConfig = {
                gameMode: GameMode.CaptureTheFlag,
                gameSize: GameSize.Medium,
                tiles: [],
                items: [
                    { type: ItemType.Bone, position: { row: 0, col: 0 } },
                    { type: ItemType.Bone, position: { row: 1, col: 1 } },
                ],
            };

            mediator.initialize(config);

            expect(boardService.initialize).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    items: config.items,
                }),
            );
            expect(containerService.initialize).toHaveBeenCalledWith(jasmine.any(Object));
        });
    });

    describe('moveItem', () => {
        it('should move item to target position if valid', () => {
            const sourcePosition: Position = { row: 1, col: 1 };
            const targetPosition: Position = { row: 2, col: 2 };
            const item = { type: ItemType.Bone, position: sourcePosition };
            const tile = { type: TileType.Grass, position: targetPosition };

            boardService.findItemAtPosition.and.returnValue(item);
            boardService.getTileAt.and.returnValue(tile);
            boardService.findItemAtPosition.withArgs(targetPosition).and.returnValue(undefined);
            boardService.removeItemAtPosition.and.returnValue(true);

            mediator.moveItem(sourcePosition, targetPosition);

            expect(boardService.removeItemAtPosition).toHaveBeenCalledWith(sourcePosition);
            expect(boardService.addItemToBoard).toHaveBeenCalledWith({ type: item.type, position: targetPosition });
        });

        it('should not move item if source position is empty', () => {
            const sourcePosition: Position = { row: 1, col: 1 };
            const targetPosition: Position = { row: 2, col: 2 };

            boardService.findItemAtPosition.and.returnValue(undefined);

            mediator.moveItem(sourcePosition, targetPosition);

            expect(boardService.removeItemAtPosition).not.toHaveBeenCalled();
            expect(boardService.addItemToBoard).not.toHaveBeenCalled();
        });

        it('should not move item to invalid target position', () => {
            const sourcePosition: Position = { row: 1, col: 1 };
            const targetPosition: Position = { row: 2, col: 2 };
            const item = { type: ItemType.Bone, position: sourcePosition };
            const tile = { type: TileType.Wall, position: targetPosition };

            boardService.findItemAtPosition.and.returnValue(item);
            boardService.getTileAt.and.returnValue(tile);

            mediator.moveItem(sourcePosition, targetPosition);

            expect(boardService.removeItemAtPosition).not.toHaveBeenCalled();
            expect(boardService.addItemToBoard).not.toHaveBeenCalled();
        });

        it('should not move item if removal fails', () => {
            const sourcePosition: Position = { row: 1, col: 1 };
            const targetPosition: Position = { row: 2, col: 2 };
            const item = { type: ItemType.Bone, position: sourcePosition };
            const tile = { type: TileType.Grass, position: targetPosition };

            boardService.findItemAtPosition.and.returnValue(item);
            boardService.getTileAt.and.returnValue(tile);
            boardService.findItemAtPosition.withArgs(targetPosition).and.returnValue(undefined);
            boardService.removeItemAtPosition.and.returnValue(false);

            mediator.moveItem(sourcePosition, targetPosition);

            expect(boardService.removeItemAtPosition).toHaveBeenCalledWith(sourcePosition);
            expect(boardService.addItemToBoard).not.toHaveBeenCalled();
        });
    });

    describe('findValidPositionAtDistance', () => {
        it('should find valid position at given distance', () => {
            const position: Position = { row: 1, col: 1 };
            const distance = 1;
            const gridSize = 5;
            const validPosition = { row: 1, col: 2 };
            const tile = { type: TileType.Grass, position: validPosition };

            boardService.isWithinGrid.and.returnValue(true);
            boardService.getTileAt.and.returnValue(tile);
            boardService.findItemAtPosition.and.returnValue(undefined);

            const result = (mediator as unknown as PrivateMethodAccess).findValidPositionAtDistance(position, distance, gridSize);

            expect(result).toEqual(validPosition);
        });

        it('should return null if no valid position found', () => {
            const position: Position = { row: 1, col: 1 };
            const distance = 1;
            const gridSize = 5;
            const tile = { type: TileType.Wall, position: { row: 1, col: 2 } };

            boardService.isWithinGrid.and.returnValue(true);
            boardService.getTileAt.and.returnValue(tile);

            const result = (mediator as unknown as PrivateMethodAccess).findValidPositionAtDistance(position, distance, gridSize);

            expect(result).toBeNull();
        });

        it('should skip positions outside grid', () => {
            const position: Position = { row: 0, col: 0 };
            const distance = 1;
            const gridSize = 5;

            boardService.isWithinGrid.and.returnValue(false);

            const result = (mediator as unknown as PrivateMethodAccess).findValidPositionAtDistance(position, distance, gridSize);

            expect(result).toBeNull();
        });
    });

    describe('findValidPositionInRange', () => {
        it('should find first valid position within range', () => {
            const position: Position = { row: 1, col: 1 };
            const maxDistance = 2;
            const gridSize = 5;
            const validPosition = { row: 1, col: 2 };

            spyOn<PrivateMethodAccess>(mediator as unknown as PrivateMethodAccess, 'findValidPositionAtDistance').and.callFake(
                (pos: Position, dist: number) => {
                    if (dist === 1) return validPosition;
                    return null;
                },
            );

            const result = (mediator as unknown as PrivateMethodAccess).findValidPositionInRange(position, maxDistance, gridSize);

            expect(result).toEqual(validPosition);
            expect(mediator['findValidPositionAtDistance']).toHaveBeenCalledWith(position, 1, gridSize);
            expect(mediator['findValidPositionAtDistance']).not.toHaveBeenCalledWith(position, 2, gridSize);
        });

        it('should return null if no valid position found within range', () => {
            const position: Position = { row: 1, col: 1 };
            const maxDistance = 2;
            const gridSize = 5;

            spyOn<PrivateMethodAccess>(mediator as unknown as PrivateMethodAccess, 'findValidPositionAtDistance').and.returnValue(null);

            const result = (mediator as unknown as PrivateMethodAccess).findValidPositionInRange(position, maxDistance, gridSize);

            expect(result).toBeNull();
            expect(mediator['findValidPositionAtDistance']).toHaveBeenCalledWith(position, 1, gridSize);
            expect(mediator['findValidPositionAtDistance']).toHaveBeenCalledWith(position, 2, gridSize);
        });

        it('should check positions at increasing distances until valid position found', () => {
            const position: Position = { row: 1, col: 1 };
            const maxDistance = 3;
            const gridSize = 5;
            const validPosition = { row: 1, col: 3 };

            spyOn<PrivateMethodAccess>(mediator as unknown as PrivateMethodAccess, 'findValidPositionAtDistance').and.callFake(
                (pos: Position, dist: number) => {
                    if (dist === 2) return validPosition;
                    return null;
                },
            );

            const result = (mediator as unknown as PrivateMethodAccess).findValidPositionInRange(position, maxDistance, gridSize);

            expect(result).toEqual(validPosition);
            expect(mediator['findValidPositionAtDistance']).toHaveBeenCalledWith(position, 1, gridSize);
            expect(mediator['findValidPositionAtDistance']).toHaveBeenCalledWith(position, 2, gridSize);
            expect(mediator['findValidPositionAtDistance']).not.toHaveBeenCalledWith(position, MAX_DISTANCE_TEST, gridSize);
        });
    });

    describe('removeItem', () => {
        it('should remove item from board and add it to container if item exists', () => {
            const position: Position = { row: 1, col: 1 };
            const item = { type: ItemType.Bone, position };

            boardService.findItemAtPosition.and.returnValue(item);
            boardService.removeItemAtPosition.and.returnValue(true);

            mediator.removeItem(position);

            expect(boardService.removeItemAtPosition).toHaveBeenCalledWith(position);
            expect(containerService.addItem).toHaveBeenCalledWith(item.type);
        });

        it('should not modify container if item removal fails', () => {
            const position: Position = { row: 1, col: 1 };

            boardService.findItemAtPosition.and.returnValue(undefined);

            mediator.removeItem(position);

            expect(boardService.removeItemAtPosition).not.toHaveBeenCalled();
            expect(containerService.addItem).not.toHaveBeenCalled();
        });
    });

    describe('dropItem', () => {
        it('should drop item on a valid tile and remove it from container', () => {
            const type = ItemType.Bone;
            const targetPosition: Position = { row: 1, col: 1 };
            const tile = { type: TileType.Grass, position: targetPosition };

            boardService.getTileAt.and.returnValue(tile);
            boardService.findItemAtPosition.and.returnValue(undefined);

            mediator.dropItem(type, targetPosition);

            expect(boardService.addItemToBoard).toHaveBeenCalledWith({ type, position: targetPosition });
            expect(containerService.removeItem).toHaveBeenCalledWith(type);
        });

        it('should not drop item on a wall or door tile', () => {
            const type = ItemType.Bone;
            const targetPosition: Position = { row: 1, col: 1 };
            const tile = { type: TileType.Wall, position: targetPosition };

            boardService.getTileAt.and.returnValue(tile);

            mediator.dropItem(type, targetPosition);

            expect(boardService.addItemToBoard).not.toHaveBeenCalled();
            expect(containerService.removeItem).not.toHaveBeenCalled();
        });

        it('should not drop item if another item is already at the target position', () => {
            const type = ItemType.Bone;
            const targetPosition: Position = { row: 1, col: 1 };
            const tile = { type: TileType.Grass, position: targetPosition };
            const existingItem = { type: ItemType.Bone, position: targetPosition };

            boardService.getTileAt.and.returnValue(tile);
            boardService.findItemAtPosition.and.returnValue(existingItem);

            mediator.dropItem(type, targetPosition);

            expect(boardService.addItemToBoard).not.toHaveBeenCalled();
            expect(containerService.removeItem).not.toHaveBeenCalled();
        });
    });
});
