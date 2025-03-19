import { Injectable, inject } from '@angular/core';
import { DEFAULT_TILE } from '@app/constants/game-board-editor.constants';
import { MouseButton } from '@app/enums/game.enum';
import { isValidItemType } from '@app/guards/item.guard';
import { DragState } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { BoardContainerMediator } from '@app/services/board-container/board-container-mediator.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { EditionBoardService } from '@app/services/edition-board/edition-board.service';
import { TileSelectionService } from '@app/services/tile-selection/tile-selection.service';
import { TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class CanvasControllerService {
    private readonly boardService = inject(EditionBoardService);
    private readonly boardStateService = inject(BoardStateService);
    private readonly tileSelectionService = inject(TileSelectionService);
    private readonly gameMediator = inject(BoardContainerMediator);

    private dragState: DragState = {
        isMouseDown: false,
        lastPosition: null,
        selectedItem: null,
        button: null,
    };

    async onMouseDown(event: MouseEvent, position: Position): Promise<void> {
        this.dragState.isMouseDown = true;
        this.dragState.lastPosition = position;
        this.dragState.button = event.button;

        if (event.button === MouseButton.Right) {
            await this.handleRightClick(position);
        } else if (event.button === MouseButton.Left) {
            await this.handleLeftClick(position);
        }
    }

    async onMouseMove(event: MouseEvent, position: Position): Promise<void> {
        if (this.shouldResetDragState(event)) {
            this.resetDragState();
            return;
        }

        if (!this.shouldProcessMouseMovement(position)) {
            return;
        }

        await this.handleMouseDragByButton(position);

        this.dragState.lastPosition = position;
    }

    onMouseUp(): void {
        this.resetDragState();
    }

    async onDrop(event: DragEvent, position: Position): Promise<void> {
        event.preventDefault();
        const itemType = event.dataTransfer?.getData('text/plain');

        if (!isValidItemType(itemType)) {
            return;
        }

        await this.gameMediator.dropItem(itemType, position);
    }

    private shouldResetDragState(event: MouseEvent): boolean {
        return event.buttons === 0;
    }

    private shouldProcessMouseMovement(position: Position): boolean {
        if (!this.dragState.isMouseDown) {
            return false;
        }

        if (this.dragState.lastPosition && this.boardService.isSamePosition(this.dragState.lastPosition, position)) {
            return false;
        }

        return true;
    }

    private async handleMouseDragByButton(position: Position): Promise<void> {
        if (this.dragState.button === MouseButton.Right) {
            await this.handleRightDrag(position);
        } else if (this.dragState.button === MouseButton.Left) {
            await this.handleLeftDrag(position);
        }
    }

    private async handleRightClick(position: Position): Promise<void> {
        if (!this.isPositionValid(position)) {
            return;
        }

        const item = this.boardStateService.findItemAtPosition(position);
        if (item) {
            await this.gameMediator.removeItem(position);
            return;
        }

        await this.boardService.changeTileAt(position, DEFAULT_TILE);
    }

    private async handleLeftClick(position: Position): Promise<void> {
        if (!this.isPositionValid(position)) {
            return;
        }

        const item = this.boardStateService.findItemAtPosition(position);
        if (item) {
            this.dragState.selectedItem = { type: item.type, position };
            return;
        }

        const tile = this.boardStateService.getTileAt(position);
        const selection = this.tileSelectionService.getSelectedTile()();
        if (tile.type === TileType.Door && selection === TileType.Door) {
            await this.boardService.toggleTileState(position);
            return;
        }

        await this.placeTileIfSelected(position);
    }

    private async handleRightDrag(position: Position): Promise<void> {
        if (!this.isPositionValid(position)) {
            return;
        }

        const item = this.boardStateService.findItemAtPosition(position);
        if (item) {
            await this.gameMediator.removeItem(position);
            return;
        }

        await this.boardService.changeTileAt(position, TileType.Grass);
    }

    private async handleItemDrag(position: Position): Promise<void> {
        if (!this.dragState.isMouseDown || !this.dragState.selectedItem) {
            return;
        }

        const sourcePosition = { ...this.dragState.selectedItem.position };
        const currentItem = this.boardStateService.findItemAtPosition(sourcePosition);

        if (!currentItem) {
            this.resetDragState();
            return;
        }

        const newPosition = await this.boardService.moveItemWithValidation(sourcePosition, position);
        if (newPosition) {
            this.dragState.selectedItem.position = newPosition;
        }
    }

    private async handleTilePlacement(position: Position): Promise<void> {
        if (!this.isPositionValid(position)) {
            return;
        }

        const tile = this.boardStateService.getTileAt(position);
        const selection = this.tileSelectionService.getSelectedTile()();

        if (tile.type === TileType.Door && selection === TileType.Door) {
            await this.boardService.toggleTileState(position);
            return;
        }

        await this.placeTileIfSelected(position);
    }

    private async handleLeftDrag(position: Position): Promise<void> {
        if (this.dragState.selectedItem) {
            await this.handleItemDrag(position);
            return;
        }

        await this.handleTilePlacement(position);
    }

    private async placeTileIfSelected(position: Position): Promise<void> {
        if (!this.isPositionValid(position)) {
            return;
        }

        const selection = this.tileSelectionService.getSelectedTile()();
        if (!selection) {
            return;
        }

        const item = this.boardStateService.findItemAtPosition(position);
        if (item && (selection === TileType.Wall || selection === TileType.Door)) {
            await this.gameMediator.removeItem(position);
        }

        await this.boardService.changeTileAt(position, selection);
    }

    private resetDragState(): void {
        this.dragState = {
            isMouseDown: false,
            lastPosition: null,
            selectedItem: null,
            button: null,
        };
    }

    private isPositionValid(position: Position): boolean {
        const gridSize = this.boardStateService.getGridSize();
        return this.boardService.isWithinGrid(position, gridSize);
    }
}
