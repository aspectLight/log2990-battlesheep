import { computed, DestroyRef, effect, inject, Injectable, Injector, signal, Signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { PlayerMovementState } from '@app/enums/gameplay.enum';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { TerrainContext } from '@app/interfaces/game/terrain.interface';
import { PathResult } from '@app/interfaces/movement/path.interface';
import { ShortestPathParams } from '@app/interfaces/movement/pathfinding.interface';
import { Player } from '@app/interfaces/player/player-state.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { PathFindingAlgorithmService } from '@app/services/path-finding-algorithm/path-finding-algorithm.service';
import { PathRendererService } from '@app/services/path-renderer/path-renderer.service';
import { Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class HoverPathService {
    readonly currentPathCost: Signal<number | null>;

    private readonly destroyRef = inject(DestroyRef);
    private readonly gameState = inject(GameStateService);
    private readonly canvasController = inject(GameCanvasControllerService);
    private readonly playerService = inject(GamePlayerService);
    private readonly pathRenderer = inject(PathRendererService);
    private readonly pathFinder = inject(PathFindingAlgorithmService);
    private readonly boardState = inject(BoardStateService);
    private readonly debugModeService = inject(DebugModeStateService);
    private readonly injector = inject(Injector);

    private readonly hoverPosition = signal<Position | null>(null);
    private readonly validPositions = signal<Position[]>([]);
    private readonly isHoverPathEnabled = signal<boolean>(true);
    private readonly _currentPathCost = signal<number | null>(null);
    private readonly hoverUpdate$ = new Subject<Position>();
    private isInitialized = false;

    private readonly shouldShowPath = computed(() => {
        return (
            this.isHoverPathEnabled() &&
            this.gameState.isMyTurn() &&
            this.canvasController.movementState() === PlayerMovementState.Idle &&
            !this.debugModeService.isDebugModeEnabled()
        );
    });

    constructor() {
        this.currentPathCost = computed(() => this._currentPathCost());
        this.setupPathEffect();
    }

    initialize(): void {
        if (this.isInitialized) return;

        this.setupMovementStateListener();
        this.setupHoverUpdateListener();
        this.setupTurnChangeListener();

        this.forceClearPath();
        this.isInitialized = true;

        if (!this.gameState.isMyTurn()) {
            this.forceClearPath();
        }
    }

    updateValidPositions(positions: Position[]): void {
        this.validPositions.set(positions);
    }

    onHover(position: Position): void {
        this.hoverPosition.set(position);
        this.hoverUpdate$.next(position);
    }

    onHoverEnd(): void {
        this.hoverPosition.set(null);
        this.forceClearPath();
        this._currentPathCost.set(null);
    }

    clearAllPaths(): void {
        this.forceClearPath();
        this.hoverPosition.set(null);
        this._currentPathCost.set(null);
    }

    forceClearTurnEnd(): void {
        this.hoverPosition.set(null);
        this.isHoverPathEnabled.set(false);
        this.forceClearPath();
        this._currentPathCost.set(null);
    }

    private setupPathEffect(): void {
        effect(() => {
            const showPath = this.shouldShowPath();
            const currentHover = this.hoverPosition();
            const positions = this.validPositions();

            if (showPath && currentHover && positions.length > 0) {
                this.calculateAndRenderPath(currentHover);
            } else {
                this.forceClearPath();
            }
        });
    }

    private setupHoverUpdateListener(): void {
        this.hoverUpdate$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((position) => {
            this.hoverPosition.set(position);
        });
    }

    private setupMovementStateListener(): void {
        toObservable(this.canvasController.movementState, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((movementState) => {
                this.isHoverPathEnabled.set(movementState === PlayerMovementState.Idle);

                if (movementState !== PlayerMovementState.Idle) {
                    this._currentPathCost.set(null);
                }
            });
    }

    private setupTurnChangeListener(): void {
        toObservable(this.gameState.isMyTurn, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isMyTurn) => {
                if (isMyTurn) {
                    this.isHoverPathEnabled.set(true);
                } else {
                    this._currentPathCost.set(null);
                }
            });
    }

    private calculateAndRenderPath(position: Position): void {
        if (!this.shouldCalculatePath()) {
            return;
        }

        if (!this.isDestinationValid(position)) {
            return;
        }

        const pathData = this.getPathData(position);
        if (!pathData) {
            return;
        }

        this.executePathFinding(pathData);
    }

    private shouldCalculatePath(): boolean {
        if (!this.shouldShowPath()) {
            this.clearPathAndCost();
            return false;
        }

        const validPositions = this.validPositions();
        if (validPositions.length === 0) {
            this.clearPathAndCost();
            return false;
        }

        return true;
    }

    private isDestinationValid(position: Position): boolean {
        const validPositions = this.validPositions();
        const isValidDestination = validPositions.some((validPos) => validPos.row === position.row && validPos.col === position.col);

        if (!isValidDestination) {
            this.clearPathAndCost();
            return false;
        }

        return true;
    }

    private getPathData(destination: Position): ShortestPathParams | null {
        const startPosition = this.getPlayerPosition();
        const terrainContext = this.getTerrainContext();

        if (!startPosition || !terrainContext) {
            return null;
        }

        const otherPlayers = this.getOtherPlayers();

        const pathParams: ShortestPathParams = {
            terrain: terrainContext.terrain,
            objects: terrainContext.objects,
            start: startPosition,
            destination,
            otherPlayers,
        };

        return pathParams;
    }

    private getPlayerPosition(): Position | null {
        const myPlayerId = this.gameState.myPlayerId();
        if (!myPlayerId) {
            this.clearPathAndCost();
            return null;
        }

        const myPlayer = this.playerService.getPlayers().find((p) => p.id === myPlayerId);
        if (!myPlayer) {
            this.clearPathAndCost();
            return null;
        }

        return myPlayer.position;
    }

    private getTerrainContext(): TerrainContext | null {
        const terrain = this.boardState.tiles();
        const objects = this.boardState.items();

        if (!terrain || !objects) {
            this.clearPathAndCost();
            return null;
        }

        return {
            terrain,
            objects,
        };
    }

    private getOtherPlayers(): Player[] {
        const myPlayerId = this.gameState.myPlayerId();
        if (!myPlayerId) {
            return [];
        }

        return this.playerService.getPlayers().filter((p) => p.id !== myPlayerId && !p.hasAbandoned);
    }

    private executePathFinding(pathData: ShortestPathParams): void {
        const result = this.pathFinder.findShortestPath(pathData);
        this.handlePathFindingResult(result);
    }

    private handlePathFindingResult(result: PathResult): void {
        if (result.path.length > 0) {
            this.pathRenderer.update(result.path);
            this._currentPathCost.set(result.cost);
        } else {
            this.clearPathAndCost();
        }
    }

    private clearPathAndCost(): void {
        this.forceClearPath();
        this._currentPathCost.set(null);
    }

    private clearPath(): void {
        this.pathRenderer.update([]);
    }

    private forceClearPath(): void {
        this.clearPath();
        this._currentPathCost.set(null);

        if (this.pathRenderer.canvas) {
            this.clearCanvasContext();
        }
    }

    private clearCanvasContext(): void {
        try {
            const context = this.pathRenderer.canvas?.getContext('2d');
            if (context && this.pathRenderer.canvas) {
                context.clearRect(0, 0, this.pathRenderer.canvas.width, this.pathRenderer.canvas.height);
            }
        } catch (error) {
            this.clearPath();
        }
    }
}
