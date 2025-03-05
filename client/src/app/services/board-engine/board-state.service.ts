import { Injectable, computed, signal } from '@angular/core';
import { DEFAULT_TILE } from '@app/shared/constants/validation/board.constants';
import { BoardConfig, BoardObserver, BoardState } from '@app/shared/interfaces/board/board.interface';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { GameSizeConverter } from '@app/shared/utils/game-size.converter';
import { GameSize } from '@common/enums/game-size.enum';

@Injectable({
    providedIn: 'root',
})
export class BoardStateService {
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
    protected observer?: BoardObserver;

    async initialize(config: BoardConfig): Promise<void> {
        this.config.set(config);
        const initialState = this.createInitialState(config);
        this.state.set(initialState);
        await this.initialRender();
    }

    addObserver(observer: BoardObserver): void {
        this.observer = observer;
    }

    getTileAt(position: Position): CanvasTile {
        const currentState = this.getStateSnapshot();
        return currentState.tiles[position.row][position.col];
    }

    async initialRender(): Promise<void> {
        const gridSize = this.getGridSize();

        const positions: Position[] = [];

        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                positions.push({ row, col });
            }
        }

        await this.markAreaDirty(positions);
    }

    findItemAtPosition(position: Position): CanvasItem | undefined {
        const currentState = this.getStateSnapshot();
        return currentState.items.find((item) => item.position.row === position.row && item.position.col === position.col);
    }

    async markAreaDirty(positions: Position[]): Promise<void> {
        const currentState = this.getStateSnapshot();
        positions.forEach((position) => currentState.dirtyRegions.add(position));
        this.state.set({ ...currentState });
        await this.notifyObserver();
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

    protected async notifyObserver(): Promise<void> {
        if (!this.observer) return;
        const currentState = this.getStateSnapshot();
        await this.observer.update(currentState.dirtyRegions);
        this.clearDirtyRegions();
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
