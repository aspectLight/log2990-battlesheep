import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import { DEFAULT_TILE } from '@app/shared/constants/validation/board.constants';
import { BoardConfig, BoardState } from '@app/shared/interfaces/board/board.interface';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { GameSizeConverter } from '@app/shared/utils/game-size.converter';
import { GameSize } from '@common/enums/game-size.enum';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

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

    private readonly dirtyPositionsSubject = new BehaviorSubject<Position[]>([]);
    private readonly destroy$ = new Subject<void>();

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.dirtyPositionsSubject.complete();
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

        // Build a batch of all positions
        const allPositions: Position[] = [];

        // Generate all positions
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                const pos = { row, col };
                currentState.dirtyRegions.add(pos);
                allPositions.push(pos);
            }
        }

        // Update state with a new reference
        this.state.set({ ...currentState });

        // Notify subscribers - we'll send smaller batches to prevent UI freezing
        const BATCH_SIZE = 100;

        for (let i = 0; i < allPositions.length; i += BATCH_SIZE) {
            const batch = allPositions.slice(i, i + BATCH_SIZE);
            this.dirtyPositionsSubject.next(batch);

            // Give the UI thread a chance to breathe between batches
            if (i + BATCH_SIZE < allPositions.length) {
                await new Promise((resolve) => setTimeout(resolve, 0));
            }
        }
    }

    findItemAtPosition(position: Position): CanvasItem | undefined {
        const currentState = this.getStateSnapshot();
        return currentState.items.find((item) => item.position.row === position.row && item.position.col === position.col);
    }

    async markAreaDirty(positions: Position[]): Promise<void> {
        if (!positions?.length) {
            return;
        }

        const currentState = this.getStateSnapshot();
        let hasChanges = false;

        const validNewPositions = positions.filter((position) => {
            if (!position || position.row < 0 || position.col < 0) {
                return false;
            }

            const gridSize = this.getGridSize();
            if (position.row >= gridSize || position.col >= gridSize) {
                return false;
            }

            for (const existingPos of currentState.dirtyRegions) {
                if (existingPos.row === position.row && existingPos.col === position.col) {
                    return false;
                }
            }

            hasChanges = true;
            currentState.dirtyRegions.add(position);
            return true;
        });

        if (hasChanges) {
            this.state.set({ ...currentState });

            if (validNewPositions.length > 0) {
                this.dirtyPositionsSubject.next(validNewPositions);
            }
        }
    }

    markPositionDirty(position: Position): void {
        this.dirtyPositionsSubject.next([position]);
    }

    clearDirtyRegions(): void {
        const currentState = this.getStateSnapshot();
        currentState.dirtyRegions.clear();
        this.state.set({ ...currentState });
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

    getDirtyPositions(): Observable<Position[]> {
        return this.dirtyPositionsSubject.asObservable();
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
