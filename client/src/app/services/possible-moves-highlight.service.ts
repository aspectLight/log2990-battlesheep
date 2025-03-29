import { DestroyRef, effect, inject, Injectable, Injector, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Position } from '@app/interfaces/game.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller.service';
import { GameStateSocketService } from '@app/services/game-state-socket.service';
import { HoverPathService } from '@app/services/hover-path.service';
import { PlayerSocketService } from '@app/services/player-socket.service';
import { BoardUpdatedEventDto } from '@common/dtos/board-event.dto';
import { GameInitializationResponseDto } from '@common/dtos/game-event.dto';
import { PlayerAttributeUpdatedEventDto, PlayerPositionEventDto } from '@common/dtos/player-event.dto';
import { filter } from 'rxjs/operators';
import { BoardStateService } from './board-state.service';
import { GameInitializationSocketService } from './game-initialization-socket.service';
import { GamePlayerService } from './game-player.service';
import { GameStateService } from './game-state.service';
import { HighlightRendererService } from './highlight-renderer.service';
import { PlayerMovementService, WorldMapData } from './player-movement.service';
import { WorldGridSocketService } from './world-grid-socket.service';

@Injectable({
    providedIn: 'root',
})
export class PossibleMovesHighlightService {
    private readonly destroyRef = inject(DestroyRef);
    private readonly gameState = inject(GameStateService);
    private readonly canvasController = inject(GameCanvasControllerService);
    private readonly playerSocket = inject(PlayerSocketService);
    private readonly gameStateSocket = inject(GameStateSocketService);
    private readonly highlightRenderer = inject(HighlightRendererService);
    private readonly gameInitSocket = inject(GameInitializationSocketService);
    private readonly debugModeService = inject(DebugModeStateService);
    private readonly hoverPathService = inject(HoverPathService);
    private readonly injector = inject(Injector);
    private readonly playerMovementService = inject(PlayerMovementService);
    private readonly boardState = inject(BoardStateService);
    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly worldGridSocket = inject(WorldGridSocketService);

    private readonly positions = signal<Position[]>([]);
    private isDebugModeEnabled = false;

    constructor() {
        effect(() => {
            const currentPositions = this.positions();
            if (!this.isDebugModeEnabled) {
                this.highlightRenderer.update(currentPositions);
            }
            this.hoverPathService.updateValidPositions(currentPositions);
        });
    }

    initialize(): void {
        this.hoverPathService.initialize();

        this.setupTurnChangeListener();
        this.setupCurrentPlayerChangedListener();
        this.setupMovementCompletionListener();
        this.setupPositionUpdatesListener();
        this.setupGameInitializationListener();
        this.setupDebugModeListener();
        this.setupAttributeUpdatesListener();
        this.setupBoardUpdatesListener();

        this.canvasController.validatePosition = this.isValidPosition.bind(this);

        this.clearAllRendering();

        if (this.gameState.isMyTurn()) {
            this.calculateAndUpdatePositions();
        } else {
            this.clearAllRendering();
        }
    }

    isValidPosition(position: Position): boolean {
        return this.positions().some((validPos) => validPos.row === position.row && validPos.col === position.col);
    }

    private setupPositionUpdatesListener(): void {
        this.playerSocket
            .onPlayerPositionUpdated()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event: PlayerPositionEventDto) => {
                if (event.playerId === this.gameState.myPlayerId()) {
                    this.calculateAndUpdatePositions();
                }
            });
    }

    private setupDebugModeListener(): void {
        toObservable(this.debugModeService.isDebugModeEnabled, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isEnabled) => {
                this.isDebugModeEnabled = isEnabled;
                if (isEnabled) {
                    this.clearAllRendering();
                } else {
                    this.calculateAndUpdatePositions();
                }
            });
    }

    private setupTurnChangeListener(): void {
        const isMyTurn$ = toObservable(this.gameState.isMyTurn, { injector: this.injector });

        isMyTurn$
            .pipe(
                takeUntilDestroyed(this.destroyRef),
                filter((isMyTurn) => isMyTurn),
            )
            .subscribe(() => this.handleTurnStart());

        isMyTurn$
            .pipe(
                takeUntilDestroyed(this.destroyRef),
                filter((isMyTurn) => !isMyTurn),
            )
            .subscribe(() => this.handleTurnEnd());
    }

    private handleTurnStart(): void {
        this.calculateAndUpdatePositions();
    }

    private handleTurnEnd(): void {
        this.clearAllRendering();
        this.positions.set([]);
        this.hoverPathService.forceClearTurnEnd();
    }

    private setupCurrentPlayerChangedListener(): void {
        this.gameStateSocket
            .onCurrentPlayerChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.hoverPathService.clearAllPaths();
            });
    }

    private setupMovementCompletionListener(): void {
        this.playerSocket
            .onMovementComplete()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.hoverPathService.clearAllPaths();
            });
    }

    private setupGameInitializationListener(): void {
        this.gameInitSocket
            .onGameInitialized()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((response: GameInitializationResponseDto) => {
                if (response.success && response.liveSession?.state) {
                    const myId = this.gameState.myPlayerId();
                    const currentTurnPlayerId = response.liveSession.state.currentTurnPlayerId;
                    this.clearAllRendering();
                    if (myId && myId === currentTurnPlayerId) {
                        this.calculateAndUpdatePositions();
                    } else {
                        this.hoverPathService.forceClearTurnEnd();
                    }
                }
            });
    }

    private setupAttributeUpdatesListener(): void {
        this.playerSocket
            .onPlayerAttributeUpdated()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event: PlayerAttributeUpdatedEventDto) => {
                if (event.playerId === this.gameState.myPlayerId() && this.gameState.isMyTurn()) {
                    this.calculateAndUpdatePositions();
                }
            });
    }

    private setupBoardUpdatesListener(): void {
        this.worldGridSocket
            .onBoardUpdated()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event: BoardUpdatedEventDto) => {
                if (event.targetElement.tileType !== undefined) {
                    if (this.gameState.isMyTurn()) {
                        this.calculateAndUpdatePositions();
                    }
                }
            });
    }

    private clearHighlights(): void {
        this.highlightRenderer.clear();
    }

    private clearAllRendering(): void {
        this.clearHighlights();
        this.hoverPathService.clearAllPaths();
        this.positions.set([]);
    }

    private calculateAndUpdatePositions(): void {
        if (!this.boardState.isInitialized()) {
            this.clearAllRendering();
            return;
        }

        if (!this.gameState.isMyTurn()) {
            if (!this.isDebugModeEnabled) {
                this.clearAllRendering();
            }
            if (!this.isDebugModeEnabled) {
                return;
            }
        }

        if (this.isDebugModeEnabled) {
            this.highlightRenderer.clear();
            this.hoverPathService.clearAllPaths();
        }

        const myPlayerId = this.gameState.myPlayerId();
        const terrain = this.boardState.tiles();
        const objects = this.boardState.items();
        const participants = this.gamePlayerService.players();

        if (!myPlayerId || !terrain || !objects || !participants) {
            this.clearAllRendering();
            return;
        }

        const worldMapData: WorldMapData = {
            terrain,
            objects,
            participants,
        };

        const possibleMovesCoords = this.playerMovementService.calculatePossibleMovesForPlayer(worldMapData, myPlayerId);

        const positions: Position[] = possibleMovesCoords.map((coord) => ({
            row: coord.row,
            col: coord.col,
        }));

        const uniquePositions = positions.filter((pos, index, self) => index === self.findIndex((p) => p.row === pos.row && p.col === pos.col));
        this.positions.set(uniquePositions);
    }
}
