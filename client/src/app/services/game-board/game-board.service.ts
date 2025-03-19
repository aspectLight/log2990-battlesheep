import { inject, Injectable, OnDestroy } from '@angular/core';
import { Position } from '@app/interfaces/game.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { GameInitMapper } from '@app/services/game-init-mapper/game-init.mapper';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { WorldGridSocketService } from '@app/services/world-grid-socket/world-grid-socket.service';
import { BoardChangeOperation, BoardElement, BoardElementType } from '@common/dtos/board-event.dto';
import { GameInitializationResponseDto } from '@common/dtos/game-event.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Subject, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameBoardService implements OnDestroy {
    private readonly boardState = inject(BoardStateService);
    private readonly gameInitMapper = inject(GameInitMapper);
    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly worldGridSocket = inject(WorldGridSocketService);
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

    async setDoorState(position: Position, newState: DoorState): Promise<void> {
        const currentState = this.boardState.getStateSnapshot();
        const tile = currentState.tiles[position.row][position.col];

        if (tile.type !== TileType.Door) {
            return;
        }

        const updatedTiles = [...currentState.tiles];
        updatedTiles[position.row] = [...updatedTiles[position.row]];
        updatedTiles[position.row][position.col] = {
            ...tile,
            doorState: newState,
        };

        const newBoardState = { ...currentState, tiles: updatedTiles };
        this.boardState.state.set(newBoardState);
        await this.boardState.markTileDirty(position);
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
        const updatedTiles = [...currentState.tiles];

        if (!updatedTiles[position.row]) {
            updatedTiles[position.row] = [];
        } else {
            updatedTiles[position.row] = [...updatedTiles[position.row]];
        }

        switch (operation) {
            case BoardChangeOperation.Added:
            case BoardChangeOperation.Changed:
                updatedTiles[position.row][position.col] = {
                    type: element.tileType,
                    position: { ...position },
                };
                break;

            case BoardChangeOperation.Removed:
                updatedTiles[position.row][position.col] = {
                    type: TileType.Grass,
                    position: { ...position },
                };
                break;
        }

        const newBoardState = { ...currentState, tiles: updatedTiles };
        this.boardState.state.set(newBoardState);

        await this.boardState.markTileDirty(position);
    }

    private async applyItemUpdate(operation: BoardChangeOperation, element: BoardElement, position: Position): Promise<void> {
        if (!element.itemType) return;

        const currentState = this.boardState.getStateSnapshot();
        let updatedItems = [...currentState.items];

        const itemIndex = updatedItems.findIndex((item) => item.position.row === position.row && item.position.col === position.col);

        switch (operation) {
            case BoardChangeOperation.Added:
                updatedItems.push({
                    type: element.itemType,
                    position: { ...position },
                });
                break;

            case BoardChangeOperation.Changed:
                if (itemIndex >= 0) {
                    updatedItems[itemIndex] = {
                        type: element.itemType,
                        position: { ...position },
                    };
                } else {
                    updatedItems.push({
                        type: element.itemType,
                        position: { ...position },
                    });
                }
                break;

            case BoardChangeOperation.Removed:
                updatedItems = updatedItems.filter((item) => !(item.position.row === position.row && item.position.col === position.col));
                break;
        }

        const newBoardState = { ...currentState, items: updatedItems };
        this.boardState.state.set(newBoardState);

        await this.boardState.markItemDirty(position);
    }
}
