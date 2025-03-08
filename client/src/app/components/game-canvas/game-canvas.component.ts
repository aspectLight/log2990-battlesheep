import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { GameInitializerService } from '@app/services/game/state/game-initializer.service';
import { GameService } from '@app/services/game/state/game.service';
import { GameCanvasRendererService } from '@app/services/rendering/canvas/game-canvas-renderer.service';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { Avatar } from '@common/enums/avatar.enum';
import { filter, fromEvent } from 'rxjs';

@Component({
    selector: 'app-game-canvas',
    imports: [CommonModule],
    templateUrl: './game-canvas.component.html',
    styleUrl: './game-canvas.component.scss',
})
export class GameCanvasComponent implements AfterViewInit, OnInit, OnDestroy {
    @ViewChild('tilesCanvas') private readonly tilesCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('itemsCanvas') private readonly itemsCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('interactionCanvas') private readonly interactionCanvasRef!: ElementRef<HTMLCanvasElement>;

    // Expose Avatar enum to the template
    readonly avatarTypes = Avatar;
    readonly currentPlayer = computed(() => this.gameService.currentPlayer());
    readonly players = computed(() => this.gameService.players());
    readonly boardInitialized = computed(() => this.boardStateService.state() !== null);

    private readonly gameService = inject(GameService);
    private readonly gameInitializerService = inject(GameInitializerService);
    private readonly gameRenderer = inject(GameCanvasRendererService);
    private readonly boardStateService = inject(BoardStateService);
    private canvasInitialized = false;

    constructor() {
        // Setup effect to watch board state changes
        effect(() => {
            if (this.boardStateService.state() && this.canvasInitialized) {
                this.renderBoard();
            }
        });
    }

    ngOnInit(): void {
        // Load game data but wait to render until canvases are available
        this.gameInitializerService.loadTestGame();

        // Monitor for window resize events to handle canvas resizing
        fromEvent(window, 'resize')
            .pipe(
                filter(() => this.canvasInitialized),
                takeUntilDestroyed(),
            )
            .subscribe(() => {
                this.resizeCanvases();
                this.renderBoard();
            });
    }

    ngAfterViewInit(): void {
        if (this.tilesCanvasRef && this.itemsCanvasRef && this.interactionCanvasRef) {
            this.initializeCanvases();
        }
    }

    ngOnDestroy(): void {
        this.gameRenderer.cleanup();
    }

    movePlayerToPosition(newPosition: Position): void {
        this.gameService.updatePlayerPosition(newPosition);
    }

    testEndTurn(): void {
        this.gameService.endTurn();
    }

    movePlayerByAvatar(avatarType: Avatar, newPosition: Position): void {
        const player = this.players()?.find((p) => p.avatar === avatarType);
        if (player) {
            this.gameService.updatePlayerPosition(newPosition);
        }
    }

    private async initializeCanvases(): Promise<void> {
        try {
            await this.gameRenderer.initializeCanvasLayers(
                this.tilesCanvasRef.nativeElement,
                this.itemsCanvasRef.nativeElement,
                this.interactionCanvasRef.nativeElement,
            );
            this.canvasInitialized = true;
            this.resizeCanvases();

            // If board state is already initialized, render it now
            if (this.boardStateService.state()) {
                this.renderBoard();
            }
        } catch (error) {
            console.error('Failed to initialize canvases:', error);
        }
    }

    private resizeCanvases(): void {
        if (!this.canvasInitialized) return;

        const parentElement = this.tilesCanvasRef.nativeElement.parentElement;
        if (!parentElement) return;

        const width = parentElement.clientWidth;
        const height = parentElement.clientHeight;

        // Update all canvases with the same dimensions
        [this.tilesCanvasRef, this.itemsCanvasRef, this.interactionCanvasRef].forEach((ref) => {
            const canvas = ref.nativeElement;
            canvas.width = width;
            canvas.height = height;
        });
    }

    private renderBoard(): void {
        if (!this.canvasInitialized || !this.boardStateService.state()) {
            console.warn('Cannot render board: canvas not initialized or board state not set');
            return;
        }

        // The rendering is handled automatically through the effects in the renderer services
        // Just ensure the board has dirty regions to trigger redraws
        this.boardStateService.markAllPositionsDirty();
    }
}
