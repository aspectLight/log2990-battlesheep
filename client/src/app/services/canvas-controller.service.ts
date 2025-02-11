import { Injectable } from '@angular/core';
import { Board } from '@app/classes/board';
import { CanvasRenderer } from '@app/classes/canvas-renderer';
import { TileSelection } from '@app/classes/tile-selection';
import {
    BoardErrorsList,
    BoardGrid,
    CanvasItem,
    DefaultTileType,
    DragState,
    ItemDeletionEvent,
    ItemType,
    Position,
    TileType
} from '@app/constants/edition-view.constant';
import { convertGameSizeToNumber } from '@app/util/game-size.util';

@Injectable({
    providedIn: 'root',
})
export class CanvasControllerService {
    private board: Board;
    private canvas: CanvasRenderer;
    private lastGridPosition: Position = { row: -1, col: -1 };
    private interactionState: {
        draggedItem: CanvasItem | null;
        dragStartPosition: Position | null;
        isDrawing: boolean;
        isRightDeleting: boolean;
    } = {
        draggedItem: null,
        dragStartPosition: null,
        isDrawing: false,
        isRightDeleting: false,
    };

    constructor(private tileSelection: TileSelection) {}

    load(canvasElement: HTMLCanvasElement, board: BoardGrid): void {
        const gridSize = convertGameSizeToNumber(board.gridSize);
        const cellSize = canvasElement.width / gridSize;

        this.board = new Board(board, cellSize);
        this.canvas = new CanvasRenderer(this.board);

        this.canvas.init(canvasElement);
        this.board.initialRender();
    }

    onMouseHover(event: MouseEvent): { type: ItemType; position: Position } | null {
        const position = this.board.getGridIndex(event.offsetX, event.offsetY);
        const item = this.board.findItemAtPosition(position);
        if (item) {
            return { type: item.type, position: item.position };
        }
        return null;
    }

    onDrop(event: DragEvent): { state: DragState; type: ItemType } | null {
        event.preventDefault();

        const itemType = event.dataTransfer?.getData('text/plain') as ItemType;
        if (!itemType) return null;

        const position = this.board.getGridIndex(event.offsetX, event.offsetY);

        if (!this.isValidDropPosition(position)) {
            return { state: DragState.Failed, type: itemType };
        }

        const item: CanvasItem = {
            type: itemType,
            position,
        };

        this.board.addItemToBoard(item);
        return { state: DragState.Success, type: itemType };
    }

    onDragOver(event: DragEvent): void {
        event.preventDefault();
    }

    onMouseDown(event: MouseEvent): ItemDeletionEvent | null {
        const position = this.board.getGridIndex(event.offsetX, event.offsetY);
        const item = this.board.findItemAtPosition(position);
        const selectedTile = this.tileSelection.getSelectedTile();

        if (event.button === 0) {
            return this.handleLeftClick(item, selectedTile, position);
        } else if (event.button === 2) {
            return this.handleRightClick(item, position);
        }

        event.preventDefault();
        return null;
    }

    

    
    onMouseUp(event: MouseEvent): void {
        if (event.button === 2) {
            this.interactionState.isRightDeleting = false;
        }

        if (this.interactionState.draggedItem) {
            this.interactionState.draggedItem = null;
            return;
        }

        this.interactionState.isDrawing = false;
    }

    onMouseMove(event: MouseEvent): void {
        const position = this.getGridPosition(event);

        if (this.isSamePosition(position)) {
            return;
        }

        if (this.interactionState.draggedItem) {
            this.handleDraggedItem(event, position);
        }

        if (this.interactionState.isRightDeleting && event.buttons & 2) {
            this.deleteTile(position);
        } else if (this.interactionState.isDrawing) {
            this.drawTile(position);
        }

        this.lastGridPosition = position;
    }

    private handleLeftClick(item: CanvasItem | undefined, selectedTile: TileType | null, position: Position): null {
        if (item && selectedTile) {
            this.board.changeTileAt(position, selectedTile);
            this.interactionState.isDrawing = true;
        } else if (item && !selectedTile) {
            this.interactionState.draggedItem = item;
            this.interactionState.dragStartPosition = position;
        } else if (!item) {
            this.interactionState.isDrawing = true;
            if (selectedTile !== null) {
                this.board.changeTileAt(position, selectedTile);
            }
        }
        return null;
    }

    private handleRightClick(item: CanvasItem | undefined, position: Position): ItemDeletionEvent | null {
        if (item) {
            this.board.removeItemAtPosition(position);
            return { type: item.type };
        } else {
            this.interactionState.isRightDeleting = true;
            return null;
        }
    }

    private getGridPosition(event: MouseEvent): { row: number; col: number } {
        return this.board.getGridIndex(event.offsetX, event.offsetY);
    }

    private isSamePosition(position: { row: number; col: number }): boolean {
        return position.row === this.lastGridPosition.row && position.col === this.lastGridPosition.col;
    }

    private handleDraggedItem(event: MouseEvent, position: { row: number; col: number }): void {
        let newPosition = this.board.getGridIndex(event.offsetX, event.offsetY);

        if (this.board.findItemAtPosition(newPosition)) {
            const adjacentEmptyCell = this.findAdjacentEmptyCell(newPosition);
            if (adjacentEmptyCell) {
                newPosition = adjacentEmptyCell;
            }
        }

        if (newPosition !== this.interactionState.dragStartPosition) {
            if (this.interactionState.draggedItem) {
                this.board.moveItem(this.interactionState.draggedItem, newPosition);
            }
            this.interactionState.dragStartPosition = newPosition;
        }
    }

    private deleteTile(position: { row: number; col: number }): void {
        this.board.changeTileAt(position, DefaultTileType);
    }

    private drawTile(position: { row: number; col: number }): void {
        const selectedTile = this.tileSelection.getSelectedTile();
        if (selectedTile !== null) {
            this.board.changeTileAt(position, selectedTile);
        }
    }

    private isValidDropPosition(position: Position): boolean {
        const existingItem = this.board.findItemAtPosition(position);
        if (existingItem) {
            return false;
        }

        const tile = this.board.getTileAt(position);
        if (tile.type === 'wall') { //not sure abour this one
            return false;
        }

        return true;
    }

    private findAdjacentEmptyCell(position: Position): Position | null {
        const maxDistance = convertGameSizeToNumber(this.board.getBoardSize());

        for (let distance = 1; distance <= maxDistance; distance++) {
            const adjacentPosition = this.findAdjacentPosition(position, distance);
            if (adjacentPosition) {
                return adjacentPosition;
            }
        }

        return null;
    }

    private findAdjacentPosition(position: Position, distance: number): Position | null {
        for (let rowOffset = -distance; rowOffset <= distance; rowOffset++) {
            for (let colOffset = -distance; colOffset <= distance; colOffset++) {
                if (rowOffset === 0 && colOffset === 0) continue;

                const newPosition = this.calculateNewPosition(position, rowOffset, colOffset);
                if (this.isValidGridPosition(newPosition) && !this.isValidDropPosition(newPosition)) {
                    return newPosition;
                }
            }
        }

        return null;
    }

    private calculateNewPosition(position: Position, rowOffset: number, colOffset: number): Position {
        return { row: position.row + rowOffset, col: position.col + colOffset };
    }

    private isValidGridPosition(position: Position): boolean {
        const gridSize = convertGameSizeToNumber(this.board.getBoardSize());
        return position.row >= 0 && position.row < gridSize && position.col >= 0 && position.col < gridSize;
    }

    validateBoard(board: BoardGrid): BoardErrorsList {
        const errors: BoardErrorsList = [];
    
        // Check door requirements.
        if (!this.board.verifyDoorRequirements()) {
            errors.push("door problem");
        }
    
        if (!this.board.verifySurfaceRequirements()) {
            errors.push("not enough");
        }

        if (!this.board.verifyAccessibility()) {
            errors.push("accessibility");
        }
    
    
        // If everything is valid, you might add "good" or simply return an empty array.
        if (errors.length === 0) {
            errors.push("good");
        }
    
        return errors;
    }

    reset(): void{
        this.board.reset();
    
    }
    
    

}


