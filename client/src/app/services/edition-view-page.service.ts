import { Injectable } from '@angular/core';
import { BoardGrid, CTF_EXTRA_ITEM, DraggableItem, DYNAMIC_ITEMS, STATIC_ITEMS_BY_SIZE } from '@app/constants/edition-view.constant';
import { GameMode } from '@common/enums/game/game-mode.enum';

@Injectable({
    providedIn: 'root',
})
export class EditionViewPageService {
    adjustDraggableItems(board: BoardGrid): DraggableItem[] {
        const updatedItems = this.copyDynamicItems();
        const itemCountsOnBoard = this.countItemsOnBoard(board);

        this.updateDynamicItemsStock(updatedItems, itemCountsOnBoard);
        this.addStaticItems(updatedItems, itemCountsOnBoard, board);
        this.addCTFExtraItemIfNeeded(updatedItems, itemCountsOnBoard, board);

        return updatedItems;
    }

    private copyDynamicItems(): DraggableItem[] {
        return DYNAMIC_ITEMS.map((item) => JSON.parse(JSON.stringify(item)));
    }

    private countItemsOnBoard(board: BoardGrid): Record<string, number> {
        return board.items.reduce<Record<string, number>>((acc, item) => {
            acc[item.type] = (acc[item.type] || 0) + 1;
            return acc;
        }, {});
    }

    private updateDynamicItemsStock(updatedItems: DraggableItem[], itemCountsOnBoard: Record<string, number>): void {
        updatedItems.forEach((item) => {
            if (itemCountsOnBoard[item.type]) {
                item.stock = Math.max(0, item.stock - itemCountsOnBoard[item.type]);
            }
        });
    }

    private addStaticItems(updatedItems: DraggableItem[], itemCountsOnBoard: Record<string, number>, board: BoardGrid): void {
        const staticItems = STATIC_ITEMS_BY_SIZE[board.size];
        staticItems.forEach((staticItem) => {
            const countOnBoard = itemCountsOnBoard[staticItem.type] || 0;
            const stock = Math.max(0, staticItem.stock - countOnBoard);
            updatedItems.push({ ...staticItem, stock });
        });
    }

    private addCTFExtraItemIfNeeded(updatedItems: DraggableItem[], itemCountsOnBoard: Record<string, number>, board: BoardGrid): void {
        if (board.mode === GameMode.CAPTURE_THE_FLAG) {
            const countOnBoard = itemCountsOnBoard[CTF_EXTRA_ITEM.type] || 0;
            const remainingStock = CTF_EXTRA_ITEM.stock - countOnBoard;
            updatedItems.push({ ...CTF_EXTRA_ITEM, stock: Math.max(0, remainingStock) });
        }
    }
}
