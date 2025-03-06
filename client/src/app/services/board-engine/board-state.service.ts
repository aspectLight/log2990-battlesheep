import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import { DEFAULT_TILE } from '@app/shared/constants/validation/board.constants';
import { BoardConfig, BoardState } from '@app/shared/interfaces/board/board.interface';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { GameSizeConverter } from '@app/shared/utils/game-size.converter';
import { GameSize } from '@common/enums/game-size.enum';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BoardStateService implements OnDestroy {
    readonly tiles = computed(() => {
        const currentState = this.state();
        if (!currentState) throw new Error('Board state has not been initialized');
        return currentState.tiles;
    });

    readonly items = computed(() => {
        const currentState = this.state();
        if (!currentState) throw new Error('Board state has not been initialized');
        return currentState.items;
    });

    readonly gameSize = computed(() => {
        const currentConfig = this.config();
        if (!currentConfig) throw new Error('Board config has not been initialized');
        return currentConfig.gameSize;
    });

    readonly state = signal<BoardState | null>(null);
    readonly config = signal<BoardConfig | null>(null);

    private readonly dirtyTilesSubject = new Subject<Set<Position>>();
    private readonly dirtyItemsSubject = new Subject<Set<Position>>();
    private readonly destroy$ = new Subject<void>();

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.dirtyTilesSubject.complete();
        this.dirtyItemsSubject.complete();
    }

    async initialize(config: BoardConfig): Promise<void> {
        this.config.set(config);
        const initialState = this.createInitialState(config);
        this.state.set(initialState);

        await this.markAllPositionsDirty();
    }

    getTileAt(position: Position): CanvasTile {
        const currentState = this.getStateSnapshot();
        return currentState.tiles[position.row][position.col];
    }

    async markAllPositionsDirty(): Promise<void> {
        const gridSize = this.getGridSize();
        const currentState = this.getStateSnapshot();

        currentState.dirtyRegions.clear();

        const allPositions: Position[] = [];

        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                const pos = { row, col };
                currentState.dirtyRegions.add(pos);
                allPositions.push(pos);
            }
        }

        this.state.set({ ...currentState });
        const allPositionsSet = new Set(allPositions);
        this.dirtyTilesSubject.next(allPositionsSet);
        this.dirtyItemsSubject.next(allPositionsSet);
    }

    findItemAtPosition(position: Position): CanvasItem | undefined {
        const currentState = this.getStateSnapshot();
        return currentState.items.find((item) => item.position.row === position.row && item.position.col === position.col);
    }

    async markTileDirty(position: Position): Promise<void> {
        const positionSet = new Set([position]);
        this.dirtyTilesSubject.next(positionSet);
    }

    async markItemDirty(position: Position): Promise<void> {
        const positionSet = new Set([position]);
        this.dirtyItemsSubject.next(positionSet);
    }

    getStateSnapshot(): BoardState {
        const currentState = this.state();
        if (!currentState) {
            throw new Error('Board state has not been initialized');
        }
        return currentState;
    }

    getConfigSnapshot(): BoardConfig {
        const currentConfig = this.config();
        if (!currentConfig) {
            throw new Error('Board config has not been initialized');
        }
        return currentConfig;
    }

    getGridSize(): number {
        const currentConfig = this.getConfigSnapshot();
        return GameSizeConverter.toNumber(currentConfig.gameSize);
    }

    getDirtyTiles(): Observable<Set<Position>> {
        return this.dirtyTilesSubject.asObservable();
    }

    getDirtyItems(): Observable<Set<Position>> {
        return this.dirtyItemsSubject.asObservable();
    }

    protected clearDirtyRegions(): void {
        const currentState = this.getStateSnapshot();
        currentState.dirtyRegions.clear();
        this.state.set({ ...currentState });
    }

    protected createInitialState(config: BoardConfig): BoardState {
        const state: BoardState = this.createBaseState();
        state.tiles = this.createTiles(config);
        state.items = this.createItems(config.items);
        return state;
    }

    protected createBaseState(): BoardState {
        return {
            tiles: [],
            items: [],
            dirtyRegions: new Set(),
        };
    }

    protected createTiles(config: BoardConfig): CanvasTile[][] {
        if (!config.tiles?.length) {
            return this.createDefaultTiles(config.gameSize);
        }
        return this.createTilesFromConfig(config.tiles);
    }

    protected createDefaultTiles(gameSize: GameSize): CanvasTile[][] {
        const gridSize = GameSizeConverter.toNumber(gameSize);
        return Array.from({ length: gridSize }, (_, rowIndex: number) =>
            Array.from({ length: gridSize }, (__, colIndex: number) => ({
                type: DEFAULT_TILE,
                position: { row: rowIndex, col: colIndex },
            })),
        );
    }

    protected createTilesFromConfig(configTiles: CanvasTile[][]): CanvasTile[][] {
        return configTiles.map((row: CanvasTile[]) =>
            row.map((tile: CanvasTile) => ({
                type: tile.type,
                position: { ...tile.position },
            })),
        );
    }

    protected createItems(configItems?: CanvasItem[]): CanvasItem[] {
        if (!configItems?.length) return [];
        return configItems.map((item: CanvasItem) => ({
            type: item.type,
            position: { ...item.position },
        }));
    }
}
