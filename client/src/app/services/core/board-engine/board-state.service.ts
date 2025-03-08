import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import { DEFAULT_TILE } from '@app/shared/constants/validation/board.constants';
import { BoardConfig, BoardState } from '@app/shared/interfaces/board/board.interface';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { GameSizeConverter } from '@app/shared/utils/game-size.converter';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BoardStateService implements OnDestroy {
    readonly tiles = computed(() => {
        const currentState = this.state();
        if (!currentState) return [];
        return currentState.tiles;
    });

    readonly items = computed(() => {
        const currentState = this.state();
        if (!currentState) return [];
        return currentState.items;
    });

    readonly gameSize = computed(() => {
        const currentConfig = this.config();
        if (!currentConfig) return GameSize.Small;
        return currentConfig.gameSize;
    });

    readonly state = signal<BoardState | null>(null);
    readonly config = signal<BoardConfig | null>(null);
    readonly dirtyTiles = signal<Set<Position>>(new Set());
    readonly dirtyItems = signal<Set<Position>>(new Set());
    readonly isInitialized = computed(() => this.state() !== null && this.config() !== null);

    private readonly destroy$ = new Subject<void>();

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    async initialize(config: BoardConfig): Promise<void> {
        this.config.set(config);
        const initialState = this.createInitialState(config);
        this.state.set(initialState);
        await this.markAllPositionsDirty();
    }

    getTileAt(position: Position): CanvasTile {
        const currentState = this.getStateOrDefault();
        if (!currentState.tiles[position.row] || !currentState.tiles[position.row][position.col]) {
            return { type: DEFAULT_TILE, position };
        }
        return currentState.tiles[position.row][position.col];
    }

    async markAllPositionsDirty(): Promise<void> {
        if (!this.isInitialized()) return;

        const gridSize = this.getGridSize();
        const allPositions = new Set<Position>();

        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                allPositions.add({ row, col });
            }
        }
        this.dirtyTiles.set(new Set());
        this.dirtyItems.set(new Set());

        setTimeout(() => {
            this.dirtyTiles.set(allPositions);
            this.dirtyItems.set(new Set(allPositions));
        }, 0);
    }

    findItemAtPosition(position: Position): CanvasItem | undefined {
        const currentState = this.getStateOrDefault();
        return currentState.items.find((item) => item.position.row === position.row && item.position.col === position.col);
    }

    async markTileDirty(position: Position): Promise<void> {
        if (!this.isInitialized()) return;

        const currentDirtyTiles = this.dirtyTiles();
        currentDirtyTiles.add(position);
        this.dirtyTiles.set(new Set(currentDirtyTiles));
    }

    async markItemDirty(position: Position): Promise<void> {
        if (!this.isInitialized()) return;

        const currentDirtyItems = this.dirtyItems();
        currentDirtyItems.add(position);
        this.dirtyItems.set(new Set(currentDirtyItems));
    }

    getStateOrDefault(): BoardState {
        const currentState = this.state();
        if (!currentState) {
            return this.createBaseState();
        }
        return currentState;
    }

    getStateSnapshot(): BoardState {
        const currentState = this.state();
        if (!currentState) {
            throw new Error('Board state has not been initialized');
        }
        return currentState;
    }

    getConfigOrDefault(): BoardConfig {
        const currentConfig = this.config();
        if (!currentConfig) {
            return {
                gameSize: GameSize.Small,
                gameMode: GameMode.Classic,
                tiles: [],
                items: [],
            };
        }
        return currentConfig;
    }

    getConfigSnapshot(): BoardConfig {
        const currentConfig = this.config();
        if (!currentConfig) {
            throw new Error('Board config has not been initialized');
        }
        return currentConfig;
    }

    getGridSize(): number {
        const currentConfig = this.isInitialized() ? this.getConfigSnapshot() : this.getConfigOrDefault();
        return GameSizeConverter.toNumber(currentConfig.gameSize);
    }

    protected clearDirtyRegions(): void {
        this.dirtyTiles.set(new Set());
        this.dirtyItems.set(new Set());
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
