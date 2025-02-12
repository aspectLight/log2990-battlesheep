import { TestBed } from '@angular/core/testing';
import { Board } from '@app/classes/board';
import { CanvasRenderer } from '@app/classes/canvas-renderer';
import { TileSelection } from '@app/classes/tile-selection';
import { DragState, ItemDeletionEvent } from '@app/constants/edition-view.constant';
import { convertGameSizeToNumber } from '@app/util/game-size.util';
import { GameDto } from '@common/dto/game.dto';
import { GameMode, GameSize } from '@common/enums/game';
import { BoardErrorsList, CanvasItem, CanvasTile, ItemType, Position, TileType } from '@common/interfaces/map-grid.interface';
import { CanvasControllerService } from './canvas-controller.service';
export interface ICanvasControllerService {
    board: Board;
    canvas: CanvasRenderer;
    canvasElement: HTMLCanvasElement;
    lastGridPosition: Position;
    interactionState: {
        draggedItem: CanvasItem | null;
        dragStartPosition: Position | null;
        isDrawing: boolean;
        isRightDeleting: boolean;
    };
    getBoard(): Board;
    load(canvasElement: HTMLCanvasElement, game: GameDto): void;
    onMouseHover(event: MouseEvent): { type: ItemType; position: Position } | null;
    onDrop(event: DragEvent): { state: DragState; type: ItemType } | null;
    onDragOver(event: DragEvent): void;
    onMouseDown(event: MouseEvent): ItemDeletionEvent | null;
    onMouseUp(event: MouseEvent): void;
    onMouseMove(event: MouseEvent): void;
    onMouseLeave(): void;
    reset(): void;
    validateBoard(): BoardErrorsList;
    isInsideCanvas(event: MouseEvent): boolean;
    handleLeftClick(item: CanvasItem | undefined, selectedTile: TileType | null, position: Position): null;
    handleRightClick(item: CanvasItem | undefined, position: Position): ItemDeletionEvent | null;
    getGridPosition(event: MouseEvent): { row: number; col: number };
    isSamePosition(position: { row: number; col: number }): boolean;
    handleDraggedItem(event: MouseEvent): void;
    deleteTileOrObject(position: { row: number; col: number }): void;
    drawTile(position: { row: number; col: number }): void;
    isValidDropPosition(position: Position): boolean;
    isValidTileForPlacement(tileType: TileType): boolean;
    findAdjacentEmptyCell(position: Position): Position | null;
    findAdjacentPosition(position: Position, distance: number): Position | null;
    calculateNewPosition(position: Position, rowOffset: number, colOffset: number): Position;
    isValidGridPosition(position: Position): boolean;
}

describe('CanvasControllerService', () => {
    let service: CanvasControllerService;
    let tileSelection: TileSelection;
    let fakeCanvas: HTMLCanvasElement;
    let gameDto: GameDto;
    let boardStub: Partial<Board>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [TileSelection],
        });
        service = TestBed.inject(CanvasControllerService);
        tileSelection = TestBed.inject(TileSelection);

        fakeCanvas = document.createElement('canvas');
        fakeCanvas.width = 500;
        fakeCanvas.height = 500;
        service = new CanvasControllerService(tileSelection);

        boardStub = {
            getGridIndex: jasmine.createSpy('getGridIndex').and.callFake((offsetX: number, offsetY: number) => ({ row: offsetY, col: offsetX })),
            changeTileAt: jasmine.createSpy('changeTileAt'),
            findItemAtPosition: jasmine.createSpy('findItemAtPosition').and.returnValue(undefined),

            getTileAt: jasmine.createSpy('getTileAt'),
            moveItem: jasmine.createSpy('moveItem'),
            getBoardSize: () => GameSize.SMALL_10x10,
        };

        const internalService = service as unknown as ICanvasControllerService;
        internalService.board = boardStub as Board;
        internalService.lastGridPosition = { row: 0, col: 0 };
        internalService.interactionState = {
            draggedItem: null,
            dragStartPosition: null,
            isDrawing: false,
            isRightDeleting: false,
        };

        spyOn(service as unknown as ICanvasControllerService, 'findAdjacentEmptyCell').and.returnValue(null);

        const tiles: CanvasTile[][] = Array.from({ length: 10 }, (_, row) =>
            Array.from(
                { length: 10 },
                (_, col): CanvasTile => ({
                    type: 'grass',
                    position: { row, col },
                }),
            ),
        );
        const items: CanvasItem[] = [];

        gameDto = {
            name: 'Sample Game',
            mode: GameMode.CLASSIC,
            mapSize: GameSize.SMALL_10x10,
            map: {
                tiles,
                items,
            },
            description: 'Game description',
            mapImageUrl: 'url-to-map-image',
            visibility: true,
        };
        gameDto.map.items = [];
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should return null if no adjacent position is found', () => {
        const startPos: Position = { row: 3, col: 3 };

        const spyAdjacent = spyOn(service as unknown as ICanvasControllerService, 'findAdjacentEmptyCell').and.returnValue(null);

        const maxDistance = convertGameSizeToNumber(boardStub.getBoardSize!());
        const result = (service as unknown as ICanvasControllerService).findAdjacentEmptyCell(startPos);
        expect(result).toBeNull();
        expect(spyAdjacent.calls.count()).toEqual(maxDistance);
    });
});
