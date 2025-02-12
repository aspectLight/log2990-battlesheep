import { TestBed } from '@angular/core/testing';
import { Board } from '@app/classes/board';
import { CanvasRenderer } from '@app/classes/canvas-renderer';
import { TileSelection } from '@app/classes/tile-selection';
import { DragState } from '@app/constants/edition-view.constant';
import { GameDto } from '@common/dto/game.dto';
import { GameMode, GameSize } from '@common/enums/game';
import { CanvasItem, CanvasTile, TileType } from '@common/interfaces/map-grid.interface';
import { CanvasControllerService } from './canvas-controller.service';

fdescribe('CanvasControllerService', () => {
    let service: CanvasControllerService;
    let tileSelectionMock: jasmine.SpyObj<TileSelection>;
    let boardMock: jasmine.SpyObj<Board>;
    let canvasRendererMock: jasmine.SpyObj<CanvasRenderer>;

    beforeEach(() => {
        tileSelectionMock = jasmine.createSpyObj('TileSelection', ['getSelectedTile']);
        boardMock = jasmine.createSpyObj('Board', [
            'getGridIndex',
            'findItemAtPosition',
            'addItemToBoard',
            'removeItemAtPosition',
            'changeTileAt',
            'getTileAt',
            'getBoardSize',
            'verifyDoorRequirements',
            'verifySurfaceRequirements',
            'verifyAccessibility',
            'reset',
            'initialRender',
        ]);
        canvasRendererMock = jasmine.createSpyObj('CanvasRenderer', ['init']);

        TestBed.configureTestingModule({
            providers: [
                CanvasControllerService,
                { provide: TileSelection, useValue: tileSelectionMock },
                { provide: Board, useValue: boardMock },
                { provide: CanvasRenderer, useValue: canvasRendererMock },
            ],
        });
        service = TestBed.inject(CanvasControllerService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('load', () => {
        it('should initialize the canvas and board correctly', () => {
            const mockGame: GameDto = {
                name: 'Test Game',
                mode: GameMode.CLASSIC,
                mapSize: GameSize.MEDIUM_15x15,
                map: { tiles: [], items: [] },
                description: 'A test game',
                mapImageUrl: '',
                visibility: true,
            };
            const canvasElement = document.createElement('canvas');
            canvasElement.width = 300;

            service.load(canvasElement, mockGame);

            expect(boardMock.initialRender).toHaveBeenCalled();
            expect(canvasRendererMock.init).toHaveBeenCalledWith(canvasElement);
        });
    });

    describe('onMouseHover', () => {
        it('should return item type and position on hover', () => {
            const mockPosition = { row: 0, col: 0 };
            const exampleItem: CanvasItem = {
                type: 'potion',
                position: {
                    row: 2,
                    col: 3,
                },
            };

            boardMock.getGridIndex.and.returnValue(mockPosition);
            boardMock.findItemAtPosition.and.returnValue(exampleItem);

            const result = service.onMouseHover(new MouseEvent('mousemove'));

            expect(result).toEqual({ type: 'potion', position: mockPosition });
        });

        it('should return null if no item is found at position', () => {
            boardMock.findItemAtPosition.and.returnValue(undefined);

            const result = service.onMouseHover(new MouseEvent('mousemove'));

            expect(result).toBeNull();
        });
    });

    describe('onDrop', () => {
        it('should add item to the board and return success state', () => {
            const mockPosition = { row: 0, col: 0 };
            const mockItemType: 'potion' = 'potion';
            const mockItem = { type: mockItemType, position: mockPosition };

            boardMock.getGridIndex.and.returnValue(mockPosition);
            boardMock.findItemAtPosition.and.returnValue(undefined);

            const event = new DragEvent('drop', {
                dataTransfer: new DataTransfer(),
            });
            event.dataTransfer?.setData('text/plain', mockItemType);

            const result = service.onDrop(event);

            expect(result).toEqual({ state: DragState.Success, type: mockItemType });
            expect(boardMock.addItemToBoard).toHaveBeenCalledWith(mockItem);
        });

        it('should return failed state if position is invalid', () => {
            const mockPosition = { row: 0, col: 0 };
            const mockItemType: 'potion' = 'potion';

            boardMock.getGridIndex.and.returnValue(mockPosition);

            const event = new DragEvent('drop', {
                dataTransfer: new DataTransfer(),
            });
            event.dataTransfer?.setData('text/plain', mockItemType);

            const result = service.onDrop(event);

            expect(result).toEqual({ state: DragState.Failed, type: mockItemType });
        });
    });

    describe('onMouseDown', () => {
        it('should handle left click on valid tile', () => {
            const mockPosition = { row: 0, col: 0 };
            const mockSelectedTile: TileType = 'water';

            const mockCanvasTile: CanvasTile = {
                type: 'wall',
                position: {
                    row: 0,
                    col: 1,
                },
            };

            tileSelectionMock.getSelectedTile.and.returnValue(mockSelectedTile);
            boardMock.getTileAt.and.returnValue(mockCanvasTile);
            boardMock.findItemAtPosition.and.returnValue(undefined);

            const mouseEvent: MouseEvent = new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                clientX: 10,
                clientY: 20,
            });

            service.onMouseDown(mouseEvent);

            expect(boardMock.changeTileAt).toHaveBeenCalledWith(mockPosition, mockSelectedTile);
        });

        it('should handle right click to remove item', () => {
            const mockPosition = { row: 0, col: 0 };
            const exampleItem: CanvasItem = {
                type: 'trap',
                position: {
                    row: 2,
                    col: 3,
                },
            };

            boardMock.findItemAtPosition.and.returnValue(exampleItem);

            const mouseEvent: MouseEvent = new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                clientX: 10,
                clientY: 20,
            });

            const result = service.onMouseDown(mouseEvent);

            expect(boardMock.removeItemAtPosition).toHaveBeenCalledWith(mockPosition);
            expect(result).toEqual({ type: 'potion' });
        });
    });

    describe('validateBoard', () => {
        it('should return list of errors based on board validation', () => {
            const mockGame: GameDto = {
                name: 'Test Game',
                mode: GameMode.CLASSIC,
                mapSize: GameSize.MEDIUM_15x15,
                map: { tiles: [], items: [] },
                description: 'A test game',
                mapImageUrl: '',
                visibility: true,
            };

            boardMock.verifyDoorRequirements.and.returnValue(false);
            boardMock.verifySurfaceRequirements.and.returnValue(false);
            boardMock.verifyAccessibility.and.returnValue(false);

            const result = service.validateBoard(mockGame);

            expect(result).toEqual(['door problem', 'not enough', 'accessibility']);
        });
    });

    describe('reset', () => {
        it('should reset the board', () => {
            service.reset();

            expect(boardMock.reset).toHaveBeenCalled();
        });
    });
});
