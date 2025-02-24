import { Injectable } from '@angular/core';
import { BoardContainerMediator } from '@app/services/board-container-mediator.service';
import { BoardService } from '@app/services/board-service';
import { TileSelectionService } from '@app/services/tile-selection.service';
import { DEFAULT_TILE } from '@app/shared/constants/canvas.constants';
import { MouseButton } from '@app/shared/enums/mouse-button.enum';
import { TileType } from '@app/shared/enums/tile.enum';
import { isValidItemType } from '@app/shared/guards/tile.guards';
import { CanvasItem } from '@app/shared/interfaces/canvas.interface';
import { Position } from '@app/shared/interfaces/position.interface';

@Injectable({
    providedIn: 'root',
})
export class CanvasControllerService {
    private dragState = {
        isMouseDown: false,
        lastPosition: null as Position | null,
        selectedItem: null as CanvasItem | null,
        button: null as MouseButton | null,
    };

    constructor(
        private readonly boardService: BoardService,
        private readonly tileSelectionService: TileSelectionService,
        private readonly gameMediator: BoardContainerMediator,
    ) {}

    onMouseDown(event: MouseEvent, position: Position): void {
        this.dragState.isMouseDown = true;
        this.dragState.lastPosition = position;
        this.dragState.button = event.button;
        if (event.button === MouseButton.Right) this.handleRightClick(position);
        if (event.button === MouseButton.Left) this.handleLeftClick(position);
    }

    onMouseMove(event: MouseEvent, position: Position): void {
        if (event.buttons === 0) {
            this.resetDragState();
            return;
        }

        if (!this.dragState.isMouseDown) return;
        if (this.dragState.lastPosition && this.boardService.isSamePosition(this.dragState.lastPosition, position)) return;

        if (this.dragState.button === MouseButton.Right) this.handleRightDrag(position);
        if (this.dragState.button === MouseButton.Left) this.handleLeftDrag(position);

        this.dragState.lastPosition = position;
    }

    onMouseUp(): void {
        this.resetDragState();
    }

    onDrop(event: DragEvent, position: Position): void {
        event.preventDefault();
        const itemType = event.dataTransfer?.getData('text/plain');
        if (!isValidItemType(itemType)) return;

        this.gameMediator.dropItem(itemType, position);
    }

    private handleRightClick(position: Position): void {
        const item = this.boardService.findItemAtPosition(position);
        if (item) {
            this.gameMediator.removeItem(position);
            return;
        }
        this.boardService.changeTileAt(position, DEFAULT_TILE);
    }

    private handleLeftClick(position: Position): void {
        const tile = this.boardService.getTileAt(position);
        const selection = this.tileSelectionService.getSelectedTile()();

        if (tile.type === TileType.Door && selection === TileType.Door) {
            this.boardService.toggleTileState(position);
            return;
        }

        const item = this.boardService.findItemAtPosition(position);
        if (item) {
            this.dragState.selectedItem = { type: item.type, position };
            return;
        }
        this.placeTileIfSelected(position);
    }

    private handleRightDrag(position: Position): void {
        const item = this.boardService.findItemAtPosition(position);
        if (item) {
            this.gameMediator.removeItem(position);
            return;
        }
        this.boardService.changeTileAt(position, TileType.Grass);
    }

    private handleItemDrag(position: Position): void {
        if (!this.dragState.selectedItem) return;

        const sourcePosition = this.dragState.selectedItem.position;
        const currentItem = this.boardService.findItemAtPosition(sourcePosition);

        if (!currentItem) {
            this.resetDragState();
            return;
        }

        const newPosition = this.boardService.moveItemWithValidation(sourcePosition, position);
        if (newPosition) {
            this.dragState.selectedItem.position = newPosition;
        }
    }

    private handleTilePlacement(position: Position): void {
        const tile = this.boardService.getTileAt(position);
        const selection = this.tileSelectionService.getSelectedTile()();

        if (tile.type === TileType.Door && selection === TileType.Door) {
            this.boardService.toggleTileState(position);
            return;
        }

        this.placeTileIfSelected(position);
    }

    private handleLeftDrag(position: Position): void {
        if (this.dragState.selectedItem) {
            this.handleItemDrag(position);
            return;
        }
        this.handleTilePlacement(position);
    }

    private placeTileIfSelected(position: Position): void {
        const selection = this.tileSelectionService.getSelectedTile()();
        if (selection) {
            const item = this.boardService.findItemAtPosition(position);
            if (item && (selection === TileType.Wall || selection === TileType.Door)) {
                this.gameMediator.removeItem(position);
            }
            this.boardService.changeTileAt(position, selection);
        }
    }

    private resetDragState(): void {
        this.dragState = {
            isMouseDown: false,
            lastPosition: null,
            selectedItem: null,
            button: null,
        };
    }
}
