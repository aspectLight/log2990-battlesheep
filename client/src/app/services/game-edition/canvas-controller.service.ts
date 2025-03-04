import { Injectable, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { BoardContainerMediator } from '@app/services/game-edition/board-container-mediator.service';
import { DEFAULT_TILE } from '@app/shared/constants/validation/board.constants';
import { MouseButton } from '@app/shared/enums/mouse-button.enum';
import { isValidItemType } from '@app/shared/guards/item.guard';
import { CanvasItem } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { TileType } from '@common/enums/tile.enum';
import { EditionBoardService } from './edition-board.service';
import { TileSelectionService } from './tile-selection.service';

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

    private readonly boardService = inject(EditionBoardService);
    private readonly boardStateService = inject(BoardStateService);
    private readonly tileSelectionService = inject(TileSelectionService);
    private readonly gameMediator = inject(BoardContainerMediator);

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
        const gridSize = this.boardStateService.getGridSize();
        if (!this.boardService.isWithinGrid(position, gridSize)) {
            return;
        }

        const item = this.boardStateService.findItemAtPosition(position);
        if (item) {
            this.gameMediator.removeItem(position);
            return;
        }
        this.boardService.changeTileAt(position, DEFAULT_TILE);
    }

    private handleLeftClick(position: Position): void {
        const gridSize = this.boardStateService.getGridSize();
        if (!this.boardService.isWithinGrid(position, gridSize)) {
            return;
        }

        const tile = this.boardStateService.getTileAt(position);
        const selection = this.tileSelectionService.getSelectedTile()();

        if (tile.type === TileType.Door && selection === TileType.Door) {
            this.boardService.toggleTileState(position);
            return;
        }

        const item = this.boardStateService.findItemAtPosition(position);
        if (item) {
            this.dragState.selectedItem = { type: item.type, position };
            return;
        }
        this.placeTileIfSelected(position);
    }

    private handleRightDrag(position: Position): void {
        const gridSize = this.boardStateService.getGridSize();
        if (!this.boardService.isWithinGrid(position, gridSize)) {
            return;
        }

        const item = this.boardStateService.findItemAtPosition(position);
        if (item) {
            this.gameMediator.removeItem(position);
            return;
        }
        this.boardService.changeTileAt(position, TileType.Grass);
    }

    private handleItemDrag(position: Position): void {
        if (!this.dragState.selectedItem) return;

        const sourcePosition = this.dragState.selectedItem.position;
        const currentItem = this.boardStateService.findItemAtPosition(sourcePosition);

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
        const gridSize = this.boardStateService.getGridSize();
        if (!this.boardService.isWithinGrid(position, gridSize)) {
            return;
        }

        const tile = this.boardStateService.getTileAt(position);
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
        const gridSize = this.boardStateService.getGridSize();
        if (!this.boardService.isWithinGrid(position, gridSize)) {
            return;
        }

        const selection = this.tileSelectionService.getSelectedTile()();
        if (selection) {
            const item = this.boardStateService.findItemAtPosition(position);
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
