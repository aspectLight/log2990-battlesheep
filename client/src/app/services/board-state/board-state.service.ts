import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import { DEFAULT_TILE } from '@app/constants/game-board-editor.constants';
import { GAME_SIZE_MAP } from '@app/constants/game-size.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardConfig, BoardState } from '@app/interfaces/game/board.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { Subject } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

@Injectable({
    providedIn: 'root',
})
export class BoardStateService implements OnDestroy {
    readonly state = signal<BoardState | null>(null);
    readonly config = signal<BoardConfig | null>(null);
    readonly dirtyTiles = signal<Set<Position>>(new Set<Position>());
    readonly dirtyItems = signal<Set<Position>>(new Set<Position>());

    readonly tiles = computed(() => {
        const currentState = this.state();
        return currentState?.tiles ?? [];
    });

    readonly items = computed(() => {
        const currentState = this.state();
        return currentState?.items ?? [];
    });

    readonly gameSize = computed(() => {
        const currentConfig = this.config();
        return currentConfig?.gameSize ?? GameSize.Small;
    });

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

    reset(): void {
        this.state.set(null);
        this.config.set(null);
        this.dirtyTiles.set(new Set<Position>());
        this.dirtyItems.set(new Set<Position>());
    }

    getTileAt(position: Position): CanvasTile {
        const currentState = this.getStateOrDefault();
        return !currentState.tiles[position.row]?.[position.col] ? { type: DEFAULT_TILE, position } : currentState.tiles[position.row][position.col];
    }

    async markAllPositionsDirty(): Promise<void> {
        if (!this.isInitialized()) {
            return;
        }

        const gridSize = this.getGridSize();
        const allPositions = new Set<Position>();

        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                allPositions.add({ row, col });
            }
        }

        this.clearDirtyRegions();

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
        if (!this.isInitialized()) {
            return;
        }

        const currentDirtyTiles = this.dirtyTiles();
        currentDirtyTiles.add(position);
        this.dirtyTiles.set(new Set(currentDirtyTiles));
    }

    async markItemDirty(position: Position): Promise<void> {
        if (!this.isInitialized()) {
            return;
        }

        const currentDirtyItems = this.dirtyItems();
        currentDirtyItems.add(position);
        this.dirtyItems.set(new Set(currentDirtyItems));
    }

    getStateOrDefault(): BoardState {
        return this.state() ?? this.createBaseState();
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
        const currentConfig = this.isInitialized() ? this.getConfigSnapshot() : this.getConfigOrDefault();
        return GAME_SIZE_MAP[currentConfig.gameSize];
    }

    async removeItemAtPosition(position: Position): Promise<boolean> {
        if (!this.isInitialized()) {
            return false;
        }

        const currentState = this.getStateSnapshot();
        const itemIndex = currentState.items.findIndex((item) => item.position.row === position.row && item.position.col === position.col);

        if (itemIndex === -1) {
            return false;
        }

        const updatedItems = [...currentState.items.slice(0, itemIndex), ...currentState.items.slice(itemIndex + 1)];

        const newState = {
            ...currentState,
            items: updatedItems,
        };

        this.state.set(newState);
        await this.markItemDirty(position);
        return true;
    }

    /**
     * Vérifie et supprime les doublons d'objets à une position spécifique
     * Cette méthode est utilisée pour résoudre les problèmes de doublons visuels
     */
    async ensureUniqueItemAtPosition(position: Position): Promise<boolean> {
        if (!this.isInitialized()) {
            return false;
        }

        const currentState = this.getStateSnapshot();
        const itemsAtPosition = currentState.items.filter((item) => item.position.row === position.row && item.position.col === position.col);

        // S'il n'y a pas de doublons, rien à faire
        if (itemsAtPosition.length <= 1) {
            return true;
        }

        // Garder seulement le dernier objet à cette position pour éviter les problèmes visuels
        const lastItem = itemsAtPosition[itemsAtPosition.length - 1];

        // Supprimer tous les items à cette position et n'ajouter que le dernier
        const itemsWithoutDuplicates = currentState.items.filter(
            (item) => !(item.position.row === position.row && item.position.col === position.col),
        );

        // Ajouter le dernier item (le plus récent)
        itemsWithoutDuplicates.push(lastItem);

        // Mettre à jour l'état du plateau
        const newState = {
            ...currentState,
            items: itemsWithoutDuplicates,
        };

        this.state.set(newState);
        await this.markItemDirty(position);

        // Afficher un log pour faciliter le débogage
        // eslint-disable-next-line no-console
        console.debug(`✅ Nettoyage de ${itemsAtPosition.length - 1} objets dupliqués à la position [${position.row},${position.col}]`);
        return true;
    }

    private clearDirtyRegions(): void {
        this.dirtyTiles.set(new Set<Position>());
        this.dirtyItems.set(new Set<Position>());
    }

    private createInitialState(config: BoardConfig): BoardState {
        const state: BoardState = this.createBaseState();
        state.tiles = this.createTiles(config);
        state.items = this.createItems(config.items);
        return state;
    }

    private createBaseState(): BoardState {
        return {
            tiles: [],
            items: [],
            dirtyRegions: new Set<Position>(),
        };
    }

    private createTiles(config: BoardConfig): CanvasTile[][] {
        return !config.tiles?.length ? this.createDefaultTiles(config.gameSize) : this.createTilesFromConfig(config.tiles);
    }

    private createDefaultTiles(gameSize: GameSize): CanvasTile[][] {
        const gridSize = GAME_SIZE_MAP[gameSize];
        return Array.from({ length: gridSize }, (_, rowIndex: number) =>
            Array.from({ length: gridSize }, (__, colIndex: number) => ({
                type: DEFAULT_TILE,
                position: { row: rowIndex, col: colIndex },
            })),
        );
    }

    private createTilesFromConfig(configTiles: CanvasTile[][]): CanvasTile[][] {
        return configTiles.map((row: CanvasTile[]) =>
            row.map((tile: CanvasTile) => {
                const newTile: CanvasTile = {
                    type: tile.type,
                    position: { ...tile.position },
                };

                if (tile.type === TileType.Door && tile.doorState) {
                    newTile.doorState = tile.doorState;
                }

                return newTile;
            }),
        );
    }

    private createItems(configItems?: CanvasItem[]): CanvasItem[] {
        return !configItems?.length
            ? []
            : configItems.map((item: CanvasItem) => ({
                  id: item.id || uuidv4(),
                  type: item.type,
                  position: { ...item.position },
              }));
    }

    private getConfigOrDefault(): BoardConfig {
        return (
            this.config() ?? {
                gameSize: GameSize.Small,
                gameMode: GameMode.Classic,
                tiles: [],
                items: [],
            }
        );
    }
}
