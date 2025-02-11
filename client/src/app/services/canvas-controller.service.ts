import { Injectable } from '@angular/core';
import { Board } from '@app/classes/board';
import { CanvasRenderer } from '@app/classes/canvas-renderer';
import { TileSelection } from '@app/classes/tile-selection';
import {
    BoardErrorsList,
    BoardGrid,
    CanvasItem,
    DragState,
    ItemDeletionEvent,
    ItemType,
    Position,
    TileType,
} from '@app/constants/edition-view.constant';
import { convertGameSizeToNumber } from '@app/util/game-size.util';

@Injectable({
    providedIn: 'root',
})
export class CanvasControllerService {
    private board: Board;
    private canvas: CanvasRenderer;
    private canvasElement: HTMLCanvasElement; // Référence au canvas pour vérifier la position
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

    getBoard(): Board {
        return this.board;
    }

    load(canvasElement: HTMLCanvasElement, board: BoardGrid): void {
        const gridSize = convertGameSizeToNumber(board.gridSize);
        const cellSize = canvasElement.width / gridSize;

        this.board = new Board(board, cellSize);
        this.canvas = new CanvasRenderer(this.board);
        this.canvas.init(canvasElement);
        this.canvasElement = canvasElement; // On sauvegarde le canvas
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
        // On ne traite le clic que s'il se produit à l'intérieur du canvas.
        if (!this.isInsideCanvas(event)) {
            return null;
        }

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
        // S'il n'y a aucun bouton pressé, on annule toute action.
        if (event.buttons === 0) {
            this.interactionState.isDrawing = false;
            this.interactionState.isRightDeleting = false;
            return;
        }
        // Si la souris est hors du canvas, on annule l'action.
        if (!this.isInsideCanvas(event)) {
            this.interactionState.isDrawing = false;
            this.interactionState.isRightDeleting = false;
            return;
        }

        const position = this.getGridPosition(event);
        if (this.isSamePosition(position)) {
            return;
        }

        if (this.interactionState.draggedItem) {
            this.handleDraggedItem(event, position);
        }

        if (this.interactionState.isRightDeleting && (event.buttons & 2)) {
            this.deleteTileOrObject(position);
        } else if (this.interactionState.isDrawing) {
            this.drawTile(position);
        }

        this.lastGridPosition = position;
    }

    /**
     * Lorsque la souris quitte le canvas, on annule toute action.
     */
    onMouseLeave(event: MouseEvent): void {
        this.interactionState.isDrawing = false;
        this.interactionState.isRightDeleting = false;
    }

    private handleLeftClick(item: CanvasItem | undefined, selectedTile: TileType | null, position: Position): null {
        const currentTile = this.board.getTileAt(position);

        // Si la tuile est une porte, on la bascule immédiatement.
        if (currentTile.type === 'closedDoor' || currentTile.type === 'openedDoor') {
            const newType: TileType = currentTile.type === 'closedDoor' ? 'openedDoor' : 'closedDoor';
            this.board.changeTileAt(position, newType);
            this.interactionState.isDrawing = true;
            return null;
        }

        // Si une tuile est sélectionnée dans la palette et qu'il n'y a pas d'objet sur la case, on démarre le dessin.
        if (selectedTile && !this.board.findItemAtPosition(position)) {
            this.board.changeTileAt(position, selectedTile);
            this.interactionState.isDrawing = true;
            return null;
        }

        // Si un objet est présent et qu'aucune tuile n'est sélectionnée, on démarre le déplacement (drag).
        if (item && !selectedTile) {
            this.interactionState.draggedItem = item;
            this.interactionState.dragStartPosition = position;
            return null;
        }

        return null;
    }

    private handleRightClick(item: CanvasItem | undefined, position: Position): ItemDeletionEvent | null {
        if (item) {
            // En clic droit, si un objet est présent, il est supprimé immédiatement.
            this.board.removeItemAtPosition(position);
            return { type: item.type };
        } else {
            // Sinon, on remplace la tuile par "grass" et on active la suppression continue (pour les tuiles).
            this.board.changeTileAt(position, 'grass');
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

        if (newPosition !== this.interactionState.dragStartPosition && this.isValidDropPosition(newPosition)) {
            if (this.interactionState.draggedItem) {
                this.board.moveItem(this.interactionState.draggedItem, newPosition);
            }
            this.interactionState.dragStartPosition = newPosition;
        }
    }

    private deleteTileOrObject(position: { row: number; col: number }): void {
        // On supprime (remplace) la tuile par "grass" même s'il y a un objet sur la case.
        this.board.changeTileAt(position, 'grass');
    }

    private drawTile(position: { row: number; col: number }): void {
        const selectedTile = this.tileSelection.getSelectedTile();
        if (selectedTile !== null) {
            // Si la tuile sélectionnée est 'grass', 'water' ou 'ice',
            // on l'applique même s'il y a déjà un objet sur la case.
            if (this.isValidTileForPlacement(selectedTile)) {
                this.board.changeTileAt(position, selectedTile);
            } else if (!this.board.findItemAtPosition(position)) {
                // Pour les autres types de tuiles, on dessine uniquement s'il n'y a pas d'objet.
                this.board.changeTileAt(position, selectedTile);
            }
        }
    }
    

    private isValidDropPosition(position: Position): boolean {
        const existingItem = this.board.findItemAtPosition(position);
        if (existingItem) {
            return false;
        }

        const tile = this.board.getTileAt(position);
        return this.isValidTileForPlacement(tile.type);
    }

    private isValidTileForPlacement(tileType: TileType): boolean {
        return tileType === 'grass' || tileType === 'water' || tileType === 'ice';
    }

    private findAdjacentEmptyCell(position: Position): Position | null {
        const maxDistance = convertGameSizeToNumber(this.board.getBoardSize());
        for (let distance = 1; distance <= maxDistance; distance++) {
            const adjacentEmptyCell = this.findAdjacentPosition(position, distance);
            if (adjacentEmptyCell) {
                return adjacentEmptyCell;
            }
        }
        return null;
    }

    private findAdjacentPosition(position: Position, distance: number): Position | null {
        for (let rowOffset = -distance; rowOffset <= distance; rowOffset++) {
            for (let colOffset = -distance; colOffset <= distance; colOffset++) {
                if (rowOffset === 0 && colOffset === 0) continue;
                const newPosition = this.calculateNewPosition(position, rowOffset, colOffset);
                if (this.isValidGridPosition(newPosition) && !this.board.findItemAtPosition(newPosition)) {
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
    
    

    private isInsideCanvas(event: MouseEvent): boolean {
        return (
            event.offsetX >= 0 &&
            event.offsetY >= 0 &&
            event.offsetX <= this.canvasElement.width &&
            event.offsetY <= this.canvasElement.height
        );
    }
}


