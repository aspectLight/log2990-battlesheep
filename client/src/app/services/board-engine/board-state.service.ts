import { Injectable, computed, signal } from '@angular/core';
import { DEFAULT_TILE } from '@app/shared/constants/board.constants';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas.interface';
import { GameSizeConverter } from '@app/shared/utils/game-size.converter';
import { Position } from '@common/interfaces/position.interface';
import { BoardConfig, BoardObserver, BoardState } from '@shared/interfaces/board.interface';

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

    initialize(config: BoardConfig): void {
        this.config.set(config);
        const initialState = this.createInitialState(config);
        this.state.set(initialState);
        this.initialRender();
    }

    addObserver(observer: BoardObserver): void {
        this.observer = observer;
    }

    getTileAt(position: Position): CanvasTile {
        const currentState = this.getStateSnapshot();
        return currentState.tiles[position.row][position.col];
    }

    initialRender(): void {
        const gridSize = this.getGridSize();

        const positions: Position[] = [];

        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                positions.push({ row, col });
            }
        }

        this.markAreaDirty(positions);
    }

    findItemAtPosition(position: Position): CanvasItem | undefined {
        const currentState = this.getStateSnapshot();
        return currentState.items.find((item) => item.position.row === position.row && item.position.col === position.col);
    }

    markAreaDirty(positions: Position[]): void {
        const currentState = this.getStateSnapshot();
        positions.forEach((position) => currentState.dirtyRegions.add(position));
        this.state.set({ ...currentState });
        this.notifyObserver();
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

    protected notifyObserver(): void {
        if (!this.observer) return;
        const currentState = this.getStateSnapshot();
        this.observer.update(currentState.dirtyRegions);
        this.clearDirtyRegions();
    }

    protected createInitialState(config: BoardConfig): BoardState {
        const state: BoardState = {
            tiles: [],
            items: [],
            dirtyRegions: new Set(),
        };

        if (!config.tiles?.length) {
            const gridSize = GameSizeConverter.toNumber(config.gameSize);
            state.tiles = Array.from({ length: gridSize }, (_, rowIndex: number) =>
                Array.from({ length: gridSize }, (__, colIndex: number) => ({
                    type: DEFAULT_TILE,
                    position: { row: rowIndex, col: colIndex },
                })),
            );
        } else {
            state.tiles = config.tiles.map((row: CanvasTile[]) =>
                row.map((tile: CanvasTile) => ({
                    type: tile.type,
                    position: { ...tile.position },
                })),
            );
        }

        state.items =
            config.items?.map((item: CanvasItem) => ({
                type: item.type,
                position: { ...item.position },
            })) || [];

        return state;
    }
}
