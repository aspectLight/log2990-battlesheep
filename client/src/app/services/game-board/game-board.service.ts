import { inject, Injectable, OnDestroy } from '@angular/core';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardState } from '@app/interfaces/game/board.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GameInitMapper } from '@app/services/game-init-mapper/game-init.mapper';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { ItemRendererService } from '@app/services/item-renderer/item-renderer.service';
import { WorldGridSocketService } from '@app/services/world-grid-socket/world-grid-socket.service';
import { BoardChangeOperation, BoardElement, BoardElementType } from '@common/dtos/board-event.dto';
import { GameInitializationResponseDto } from '@common/dtos/game-event.dto';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Subject, takeUntil } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

@Injectable({
    providedIn: 'root',
})
export class GameBoardService implements OnDestroy {
    private readonly boardState = inject(BoardStateService);
    private readonly gameInitMapper = inject(GameInitMapper);
    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly worldGridSocket = inject(WorldGridSocketService);
    private readonly itemRenderer = inject(ItemRendererService);
    private readonly destroy$ = new Subject<void>();

    constructor() {
        this.setupBoardUpdatesSubscription();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    reset(): void {
        this.boardState.reset();
    }

    async initializeFromGameInit(gameInit: GameInitializationResponseDto): Promise<void> {
        if (!gameInit.success || !gameInit.liveSession?.worldMap) {
            throw new Error('Invalid game initialization data');
        }

        const boardConfig = this.gameInitMapper.mapToBoardConfig(gameInit.liveSession.worldMap);
        await this.boardState.initialize(boardConfig);

        if (gameInit.liveSession.participants) {
            this.gamePlayerService.initializePlayers(gameInit.liveSession.participants);
        }
    }

    private setupBoardUpdatesSubscription(): void {
        this.worldGridSocket
            .onBoardUpdated()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event) => {
                const position = event?.targetElement?.position;
                if (!position) return;

                this.applyBoardUpdate(event.operationType, event.targetElement, { row: position.row, col: position.col });
            });
    }

    private async applyBoardUpdate(operation: BoardChangeOperation, element: BoardElement, position: Position): Promise<void> {
        const elementType = this.determineElementType(element);

        if (elementType === BoardElementType.Item && operation === BoardChangeOperation.Added && element.itemType) {
            const currentState = this.boardState.getStateSnapshot();
            const itemsAtPosition = currentState.items.filter((item) => item.position.row === position.row && item.position.col === position.col);

            if (itemsAtPosition.length > 0) {
                const filteredItems = currentState.items.filter(
                    (item) => !(item.position.row === position.row && item.position.col === position.col),
                );
                await this.applyItemStateChange(currentState, filteredItems, position);
            }
        }

        if (elementType === BoardElementType.Tile) {
            await this.applyTileUpdate(operation, element, position);
        } else if (elementType === BoardElementType.Item) {
            await this.applyItemUpdate(operation, element, position);
        }
    }

    private determineElementType(element: BoardElement): BoardElementType {
        return element.tileType !== undefined ? BoardElementType.Tile : BoardElementType.Item;
    }

    private async applyTileUpdate(operation: BoardChangeOperation, element: BoardElement, position: Position): Promise<void> {
        if (!element.tileType) return;

        const currentState = this.boardState.getStateSnapshot();
        const updatedTiles = this.prepareUpdatedTiles(currentState, position);

        this.updateTileBasedOnOperation(updatedTiles, operation, element, position);

        await this.applyTileStateChange(currentState, updatedTiles, position);
    }

    private prepareUpdatedTiles(currentState: BoardState, position: Position): CanvasTile[][] {
        const updatedTiles = [...currentState.tiles];

        if (!updatedTiles[position.row]) {
            updatedTiles[position.row] = [];
        } else {
            updatedTiles[position.row] = [...updatedTiles[position.row]];
        }

        return updatedTiles;
    }

    private updateTileBasedOnOperation(
        updatedTiles: CanvasTile[][],
        operation: BoardChangeOperation,
        element: BoardElement,
        position: Position,
    ): void {
        switch (operation) {
            case BoardChangeOperation.Added:
            case BoardChangeOperation.Changed:
                updatedTiles[position.row][position.col] = this.createUpdatedTile(element, position);
                break;

            case BoardChangeOperation.Removed:
                updatedTiles[position.row][position.col] = this.createDefaultTile(position);
                break;
        }
    }

    private createUpdatedTile(element: BoardElement, position: Position): CanvasTile {
        const tile: CanvasTile = {
            type: element.tileType as TileType,
            position: { ...position },
        };

        if (element.doorState !== undefined) {
            tile.doorState = element.doorState;
        }

        return tile;
    }

    private createDefaultTile(position: Position): CanvasTile {
        return {
            type: TileType.Grass,
            position: { ...position },
        };
    }

    private async applyTileStateChange(currentState: BoardState, updatedTiles: CanvasTile[][], position: Position): Promise<void> {
        const newBoardState = { ...currentState, tiles: updatedTiles };
        this.boardState.state.set(newBoardState);

        await this.boardState.markTileDirty(position);
    }

    private async applyItemUpdate(operation: BoardChangeOperation, element: BoardElement, position: Position): Promise<void> {
        if (operation === BoardChangeOperation.Removed) {
            const stateSnapshot = this.boardState.getStateSnapshot();
            const filteredItems = this.handleItemRemoval(stateSnapshot.items, position);
            await this.applyItemStateChange(stateSnapshot, filteredItems, position);
            return;
        }

        if (!element.itemType) {
            return;
        }

        const currentState = this.boardState.getStateSnapshot();
        const updatedItems = this.getUpdatedItemsBasedOnOperation(currentState.items, operation, element, position);
        await this.applyItemStateChange(currentState, updatedItems, position);
    }

    private getUpdatedItemsBasedOnOperation(
        currentItems: CanvasItem[],
        operation: BoardChangeOperation,
        element: BoardElement,
        position: Position,
    ): CanvasItem[] {
        switch (operation) {
            case BoardChangeOperation.Added:
                return this.handleItemAddition(currentItems, element, position);

            case BoardChangeOperation.Changed:
                return this.handleItemChange(currentItems, element, position);

            case BoardChangeOperation.Removed:
                return this.handleItemRemoval(currentItems, position);

            default:
                return [...currentItems];
        }
    }

    private handleItemAddition(items: CanvasItem[], element: BoardElement, position: Position): CanvasItem[] {
        const existingItemIndex = this.findItemIndex(items, position);
        const filteredItems = existingItemIndex >= 0 ? [...items.slice(0, existingItemIndex), ...items.slice(existingItemIndex + 1)] : items;
        return [...filteredItems, this.createItemObject(element, position)];
    }

    private handleItemChange(items: CanvasItem[], element: BoardElement, position: Position): CanvasItem[] {
        const itemIndex = this.findItemIndex(items, position);

        if (itemIndex >= 0) {
            const updatedItems = [...items];
            updatedItems[itemIndex] = this.createItemObject(element, position);
            return updatedItems;
        } else {
            return this.handleItemAddition(items, element, position);
        }
    }

    private handleItemRemoval(items: CanvasItem[], position: Position): CanvasItem[] {
        return items.filter((item) => !(item.position.row === position.row && item.position.col === position.col));
    }

    private findItemIndex(items: CanvasItem[], position: Position): number {
        return items.findIndex((item) => item.position.row === position.row && item.position.col === position.col);
    }

    private createItemObject(element: BoardElement, position: Position): CanvasItem {
        return {
            id: uuidv4(),
            type: element.itemType as ItemType,
            position: { ...position },
        };
    }

    private async applyItemStateChange(currentState: BoardState, updatedItems: CanvasItem[], position: Position): Promise<void> {
        const newBoardState = { ...currentState, items: updatedItems };
        this.boardState.state.set(newBoardState);
        await this.boardState.markItemDirty(position);

        // S'assurer qu'il n'y a pas de doublons à cette position
        await this.boardState.ensureUniqueItemAtPosition(position);

        // Forcer le vidage du buffer de rendu pour éviter les problèmes visuels
        // avec les objets lors des échanges rapides
        await this.itemRenderer.forceBufferFlush();
    }
}
