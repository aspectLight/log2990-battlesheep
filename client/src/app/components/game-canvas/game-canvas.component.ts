import { AfterViewInit, Component, DestroyRef, ElementRef, HostListener, Injector, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { TileInfoComponent } from '@app/components/tile-info/tile-info.component';
import { GAME_CANVAS_DIMENSION_PX } from '@app/constants/canvas-core.constants';
import { KeyboardKey, PlayerMovementState } from '@app/enums/gameplay.enum';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasLayers } from '@app/interfaces/ui/canvas.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GameCanvasRendererService } from '@app/services/game-canvas-renderer/game-canvas-renderer.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { HoverPathService } from '@app/services/hover-path/hover-path.service';
import { PossibleMovesHighlightService } from '@app/services/possible-moves-highlight/possible-moves-highlight.service';

@Component({
    selector: 'app-game-canvas',
    imports: [TileInfoComponent],
    templateUrl: './game-canvas.component.html',
    styleUrl: './game-canvas.component.scss',
})
export class GameCanvasComponent implements AfterViewInit {
    @ViewChild('tilesCanvas') private readonly tilesCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('itemsCanvas') private readonly itemsCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('highlightCanvas') private readonly highlightCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('edgeHighlightCanvas') private readonly edgeHighlightCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('infoCanvas') private readonly infoCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('pathCanvas') private readonly pathCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('avatarCanvas') private readonly avatarCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('interactionCanvas') private readonly interactionCanvasRef!: ElementRef<HTMLCanvasElement>;

    readonly canvasDimension = GAME_CANVAS_DIMENSION_PX;
    readonly isLoading = computed(() => !this.gameRenderer.isReady());
    readonly isInTransitionState = computed(() => this.gameStateService.timer() <= 2 && this.gameStateService.isMyTurn());

    private readonly isInitialized = computed(() => this.isInitializedSignal());
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);
    private readonly gameStateService = inject(GameStateService);
    private readonly gameRenderer = inject(GameCanvasRendererService);
    private readonly gameCanvasController = inject(GameCanvasControllerService);
    private readonly highlightMediator = inject(PossibleMovesHighlightService);
    private readonly debugModeService = inject(DebugModeStateService);
    private readonly hoverPathService = inject(HoverPathService);
    private readonly isInitializedSignal = signal<boolean>(false);
    private lastHoverPosition: Position | null = null;

    @HostListener('mousedown', ['$event'])
    async onMouseDown(event: MouseEvent): Promise<void> {
        if (!this.canHandleEvent(event)) return;

        if (this.isInTransitionState()) return;

        const position = this.getGridPosition(event);
        this.gameCanvasController.onMouseDown(event, position);
        event.preventDefault();
    }

    @HostListener('mousemove', ['$event'])
    onMouseMove(event: MouseEvent): void {
        if (!this.shouldProcessHover(event)) return;

        const position = this.getGridPosition(event);

        if (this.hasPositionChanged(position)) {
            this.updateHoverState(position);
        }
    }

    @HostListener('mouseleave')
    onMouseLeave(): void {
        this.handleHoverEnd();
    }

    @HostListener('document:keydown', ['$event'])
    onKeyDown(event: KeyboardEvent): void {
        if (event.key.toLowerCase() === KeyboardKey.D && this.isInitialized()) {
            this.debugModeService.toggleDebugMode();
            event.preventDefault();
        }
    }

    @HostListener('contextmenu', ['$event'])
    onContextMenu(event: MouseEvent): boolean {
        event.preventDefault();
        return false;
    }

    ngAfterViewInit(): void {
        if (this.hasCanvasReferences()) {
            this.initializeCanvasLayers();
            this.setupTurnChangeEffect();
        }
    }

    private setupTurnChangeEffect(): void {
        toObservable(this.gameStateService.isMyTurn, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isMyTurn) => {
                if (!isMyTurn && this.lastHoverPosition) {
                    this.hoverPathService.onHoverEnd();
                    this.lastHoverPosition = null;
                }
            });
    }

    private initializeCanvasLayers(): void {
        const canvases = [
            this.tilesCanvasRef.nativeElement,
            this.itemsCanvasRef.nativeElement,
            this.highlightCanvasRef.nativeElement,
            this.edgeHighlightCanvasRef.nativeElement,
            this.infoCanvasRef.nativeElement,
            this.pathCanvasRef.nativeElement,
            this.avatarCanvasRef.nativeElement,
            this.interactionCanvasRef.nativeElement,
        ];

        canvases.forEach((canvas) => {
            canvas.width = GAME_CANVAS_DIMENSION_PX;
            canvas.height = GAME_CANVAS_DIMENSION_PX;
        });

        const canvasLayers: CanvasLayers = {
            tilesCanvas: this.tilesCanvasRef.nativeElement,
            itemsCanvas: this.itemsCanvasRef.nativeElement,
            highlightCanvas: this.highlightCanvasRef.nativeElement,
            edgeHighlightCanvas: this.edgeHighlightCanvasRef.nativeElement,
            pathCanvas: this.pathCanvasRef.nativeElement,
            avatarCanvas: this.avatarCanvasRef.nativeElement,
            interactionCanvas: this.interactionCanvasRef.nativeElement,
        };

        this.configurePixelatedRendering(canvasLayers);

        this.gameRenderer.initializeCanvasLayers(canvasLayers).then(() => {
            this.isInitializedSignal.set(true);
            this.highlightMediator.initialize();
        });
    }

    private configurePixelatedRendering(canvasLayers: CanvasLayers): void {
        Object.values(canvasLayers).forEach((canvas) => {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.imageSmoothingEnabled = false;

                const customCtx = ctx as CanvasRenderingContext2D & {
                    mozImageSmoothingEnabled?: boolean;
                    webkitImageSmoothingEnabled?: boolean;
                    msImageSmoothingEnabled?: boolean;
                };

                if ('mozImageSmoothingEnabled' in customCtx) customCtx.mozImageSmoothingEnabled = false;
                if ('webkitImageSmoothingEnabled' in customCtx) customCtx.webkitImageSmoothingEnabled = false;
                if ('msImageSmoothingEnabled' in customCtx) customCtx.msImageSmoothingEnabled = false;
            }
        });
    }

    private hasCanvasReferences(): boolean {
        const canvasRefs = [
            this.tilesCanvasRef,
            this.itemsCanvasRef,
            this.highlightCanvasRef,
            this.edgeHighlightCanvasRef,
            this.infoCanvasRef,
            this.pathCanvasRef,
            this.avatarCanvasRef,
            this.interactionCanvasRef,
        ];
        return canvasRefs.every((ref) => !!ref);
    }

    private canHandleEvent(event: MouseEvent): boolean {
        return this.isInitialized() && this.isMouseOverCanvas(event);
    }

    private getGridPosition(event: MouseEvent): Position {
        return this.gameRenderer.getGridIndex(event.clientX, event.clientY);
    }

    private isMouseOverCanvas(event: MouseEvent): boolean {
        const canvasRefs = [
            this.interactionCanvasRef,
            this.tilesCanvasRef,
            this.itemsCanvasRef,
            this.highlightCanvasRef,
            this.edgeHighlightCanvasRef,
            this.infoCanvasRef,
            this.pathCanvasRef,
            this.avatarCanvasRef,
        ];

        return canvasRefs.some((ref) => this.isEventTargetOnCanvas(event, ref));
    }

    private isEventTargetOnCanvas(event: MouseEvent, canvasRef: ElementRef<HTMLCanvasElement> | null): boolean {
        if (!canvasRef?.nativeElement) return false;

        const canvas = canvasRef.nativeElement;
        const rect = canvas.getBoundingClientRect();

        const withinX = event.clientX >= rect.left && event.clientX <= rect.right;
        const withinY = event.clientY >= rect.top && event.clientY <= rect.bottom;

        return withinX && withinY;
    }

    private handleHoverEnd(): void {
        if (this.lastHoverPosition) {
            this.hoverPathService.onHoverEnd();
            this.lastHoverPosition = null;
        }
    }

    private shouldProcessHover(event: MouseEvent): boolean {
        const isPlayerIdle = this.gameCanvasController.movementState() === PlayerMovementState.Idle;
        const isTimerInTransition = this.gameStateService.timer() <= 2;
        const canInteract = this.gameStateService.isMyTurn() && isPlayerIdle && !isTimerInTransition;

        if (!canInteract) {
            this.handleHoverEnd();
            return false;
        }

        if (!this.canHandleEvent(event)) {
            this.handleHoverEnd();
            return false;
        }

        return true;
    }

    private hasPositionChanged(newPosition: Position): boolean {
        if (!this.lastHoverPosition) {
            return true;
        }
        const rowChanged = this.lastHoverPosition.row !== newPosition.row;
        const colChanged = this.lastHoverPosition.col !== newPosition.col;
        return rowChanged || colChanged;
    }

    private updateHoverState(newPosition: Position): void {
        this.lastHoverPosition = newPosition;
        this.hoverPathService.onHover(newPosition);
    }
}
