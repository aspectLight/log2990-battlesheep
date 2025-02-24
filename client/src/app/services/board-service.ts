import { Injectable, computed, signal } from '@angular/core';
import { BoardVerifierService } from '@app/services/board-verifier.service';
import { DoorState, TileType } from '@app/shared/enums/tile.enum';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas.interface';
import { Position } from '@app/shared/interfaces/position.interface';
import { GameSizeConverter } from '@app/shared/utils/game-size.converter';
import { BoardConfig, BoardObserver, BoardState, BoardValidationState } from '@shared/interfaces/board.interface';

@Injectable({
    providedIn: 'root',
})
export class BoardService {
    readonly tiles = computed(() => {
        const currentState = this.state() as BoardState;
        return currentState.tiles;
    });

    readonly items = computed(() => {
        const currentState = this.state() as BoardState;
        return currentState.items;
    });

    readonly gameMode = computed(() => {
        const currentConfig = this.config() as BoardConfig;
        return currentConfig.gameMode;
    });

    readonly gameSize = computed(() => {
        const currentConfig = this.config() as BoardConfig;
        return currentConfig.gameSize;
    });

    // Validation state
    readonly validationState = computed(() => {
        if (!this.isInitialized()) return null;
        const currentState = this.getStateSnapshot();
        const currentConfig = this.getConfigSnapshot();

        return {
            flagRequirement: this.verifierService.verifyFlagRequirement(currentState.items, currentConfig.gameMode),
            spawnPointRequirements: this.verifierService.verifySpawnPointRequirements(currentState.items, currentConfig.gameSize),
            minimumItemsRequirements: this.verifierService.verifyMinimumItemsRequirements(currentState.items, currentConfig.gameSize),
            doorRequirements: this.verifierService.verifyDoorRequirements(currentState.tiles),
            surfaceRequirements: this.verifierService.verifySurfaceRequirements(currentState.tiles),
            accessibility: this.verifierService.verifyAccessibility(currentState.tiles),
        } as BoardValidationState;
    });

    readonly isValid = computed(() => {
        const validation = this.validationState();
        return validation ? Object.values(validation).every((v) => v) : false;
    });

    private readonly config = signal<BoardConfig | null>(null);
    private readonly state = signal<BoardState | null>(null);
    private observer?: BoardObserver;

    constructor(private readonly verifierService: BoardVerifierService) {}

    initialize(config: BoardConfig): void {
        this.config.set(config);
        const initialState = this.createInitialState(config);

        this.state.set(initialState);
        this.initialRender();
    }

    addObserver(observer: BoardObserver): void {
        this.observer = observer;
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

    reset(): void {
        const currentConfig = this.getConfigSnapshot();
        const gridSize = this.getGridSize();
        const allPositions: Position[] = [];

        const newState = this.createInitialState(currentConfig);

        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                allPositions.push({ row, col });
            }
        }

        this.state.set(newState);
        this.markAreaDirty(allPositions);
    }

    addItemToBoard(item: CanvasItem): void {
        const currentState = this.getStateSnapshot();

        const newState = {
            ...currentState,
            items: [...currentState.items, item],
        };

        this.state.set(newState);
        this.markAreaDirty([item.position]);
    }

    moveItem(item: CanvasItem, newPosition: Position): void {
        const oldPosition = { ...item.position };
        const currentState = this.getStateSnapshot();

        const newState = {
            ...currentState,
            items: currentState.items.map((i) => (i === item ? { ...i, position: newPosition } : i)),
        };

        this.state.set(newState);
        this.markAreaDirty([oldPosition, newPosition]);
    }

    removeItemAtPosition(position: Position): boolean {
        const currentState = this.getStateSnapshot();
        const itemIndex = currentState.items.findIndex((item) => item.position.row === position.row && item.position.col === position.col);
        if (itemIndex === -1) return false;

        const newState = {
            ...currentState,
            items: [...currentState.items.slice(0, itemIndex), ...currentState.items.slice(itemIndex + 1)],
        };

        this.state.set(newState);
        this.markAreaDirty([position]);
        return true;
    }

    getTileAt(position: Position): CanvasTile {
        const currentState = this.getStateSnapshot();

        return currentState.tiles[position.row][position.col];
    }

    changeTileAt(position: Position, newBackgroundType: TileType): boolean {
        const currentState = this.getStateSnapshot();

        const newTiles = currentState.tiles.map((row, r) =>
            r === position.row ? row.map((tile, c) => (c === position.col ? { ...tile, type: newBackgroundType } : tile)) : row,
        );

        const newState = {
            ...currentState,
            tiles: newTiles,
        };
        this.state.set(newState);
        this.markAreaDirty([position]);
        return this.isValid();
    }

    toggleTileState(position: Position): boolean {
        const currentState = this.getStateSnapshot();
        const tile = currentState.tiles[position.row][position.col];

        if (tile.type !== TileType.Door) {
            return false;
        }
        const updatedTiles = [...currentState.tiles];
        updatedTiles[position.row] = [...updatedTiles[position.row]];
        updatedTiles[position.row][position.col] = {
            ...tile,
            doorState: tile.doorState === DoorState.Open ? DoorState.Closed : DoorState.Open,
        };

        const newState = { ...currentState, tiles: updatedTiles };

        this.state.set(newState);
        this.markAreaDirty([position]);
        return this.isValid();
    }

    findItemAtPosition(position: Position): CanvasItem | undefined {
        const currentState = this.getStateSnapshot();
        return currentState.items.find((item) => item.position.row === position.row && item.position.col === position.col);
    }

    isSamePosition(pos1: Position, pos2: Position): boolean {
        return pos1.row === pos2.row && pos1.col === pos2.col;
    }

    findMovedItemPosition(currentItem: CanvasItem, sourcePosition: Position, targetPosition: Position): Position | null {
        // First check target position
        const movedItem = this.findItemAtPosition(targetPosition);
        if (movedItem && movedItem.type === currentItem.type) {
            return targetPosition;
        }

        // Search nearby positions
        for (let row = targetPosition.row - 2; row <= targetPosition.row + 2; row++) {
            for (let col = targetPosition.col - 2; col <= targetPosition.col + 2; col++) {
                const nearbyItem = this.findItemAtPosition({ row, col });
                if (nearbyItem && nearbyItem.type === currentItem.type && !this.isSamePosition({ row, col }, sourcePosition)) {
                    return { row, col };
                }
            }
        }
        return null;
    }

    moveItemWithValidation(sourcePosition: Position, targetPosition: Position): Position | null {
        const currentItem = this.findItemAtPosition(sourcePosition);
        if (!currentItem) return null;

        const tile = this.getTileAt(targetPosition);
        if (tile.type === TileType.Wall || tile.type === TileType.Door || this.findItemAtPosition(targetPosition)) {
            // Try to find a valid position nearby
            return this.findMovedItemPosition(currentItem, sourcePosition, targetPosition);
        }

        // Position is valid, move the item
        const removed = this.removeItemAtPosition(sourcePosition);
        if (!removed) return null;

        this.addItemToBoard({
            type: currentItem.type,
            position: targetPosition,
        });

        return targetPosition;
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

    isWithinGrid(position: Position, gridSize: number): boolean {
        return position.row >= 0 && position.row < gridSize && position.col >= 0 && position.col < gridSize;
    }

    private notifyObserver(): void {
        if (!this.observer) return;
        const currentState = this.getStateSnapshot();
        this.observer.update(currentState.dirtyRegions);
        this.clearDirtyRegions();
    }

    private getStateSnapshot(): BoardState {
        const currentState = this.state();
        if (!currentState) {
            throw new Error('Board state has not been initialized');
        }
        return currentState;
    }

    private getConfigSnapshot(): BoardConfig {
        const currentConfig = this.config();
        if (!currentConfig) {
            throw new Error('Board config has not been initialized');
        }
        return currentConfig;
    }

    private createInitialState(config: BoardConfig): BoardState {
        const state: BoardState = {
            tiles: [],
            items: [],
            dirtyRegions: new Set(),
        };

        if (!config.tiles?.length) {
            const gridSize = GameSizeConverter.toNumber(config.gameSize);

            state.tiles = Array.from({ length: gridSize }, (_, rowIndex: number) =>
                Array.from({ length: gridSize }, (__, colIndex: number) => ({
                    type: TileType.Grass,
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
            })) ?? [];

        return state;
    }

    private isInitialized(): boolean {
        return this.state() !== null && this.config() !== null;
    }

    private getGridSize(): number {
        const currentConfig = this.getConfigSnapshot();
        const gridSize = GameSizeConverter.toNumber(currentConfig.gameSize);
        return gridSize;
    }
}
