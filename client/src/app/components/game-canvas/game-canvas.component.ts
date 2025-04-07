import { AfterViewInit, Component, DestroyRef, ElementRef, HostListener, Injector, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { TileInfoComponent } from '@app/components/tile-info/tile-info.component';
import { CANVAS_DIMENSION_PX } from '@app/constants/canvas-core.constants';
import { KeyboardKey, PlayerMovementState } from '@app/enums/game.enum';
import { CanvasLayers } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { EdgeHighlightRendererService } from '@app/services/edge-highlight-renderer/edge-highlight-renderer.service';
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

    readonly canvasDimension = CANVAS_DIMENSION_PX;

    readonly gameRenderer = inject(GameCanvasRendererService);
    readonly gameCanvasController = inject(GameCanvasControllerService);
    readonly gameStateService = inject(GameStateService);
    readonly highlightMediator = inject(PossibleMovesHighlightService);
    readonly edgeHighlightRenderer = inject(EdgeHighlightRendererService);
    readonly debugModeService = inject(DebugModeStateService);
    readonly hoverPathService = inject(HoverPathService);
    readonly isInitialized = computed(() => this.isInitializedSignal());
    readonly isLoading = computed(() => !this.gameRenderer.isReady());
    readonly destroyRef = inject(DestroyRef);
    readonly injector = inject(Injector);

    private readonly isInitializedSignal = signal<boolean>(false);
    private lastHoverPosition: Position | null = null;

    @HostListener('mousedown', ['$event'])
    async onMouseDown(event: MouseEvent): Promise<void> {
        if (!this.canHandleEvent(event)) return;

        const position = this.getGridPosition(event);
        this.gameCanvasController.onMouseDown(event, position);
        event.preventDefault();
    }

    @HostListener('mousemove', ['$event'])
    onMouseMove(event: MouseEvent): void {
        if (!this.gameStateService.isMyTurn() || this.gameCanvasController.movementState() !== PlayerMovementState.Idle) {
            if (this.lastHoverPosition) {
                this.hoverPathService.onHoverEnd();
                this.lastHoverPosition = null;
            }
            return;
        }

        if (!this.canHandleEvent(event)) {
            if (this.lastHoverPosition) {
                this.hoverPathService.onHoverEnd();
                this.lastHoverPosition = null;
            }
            return;
        }

        const position = this.getGridPosition(event);

        if (!this.lastHoverPosition || this.lastHoverPosition.row !== position.row || this.lastHoverPosition.col !== position.col) {
            this.lastHoverPosition = position;
            this.hoverPathService.onHover(position);
        }
    }

    @HostListener('mouseleave')
    onMouseLeave(): void {
        if (this.lastHoverPosition) {
            this.hoverPathService.onHoverEnd();
            this.lastHoverPosition = null;
        }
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
        const canvasLayers: CanvasLayers = {
            tilesCanvas: this.tilesCanvasRef.nativeElement,
            itemsCanvas: this.itemsCanvasRef.nativeElement,
            highlightCanvas: this.highlightCanvasRef.nativeElement,
            edgeHighlightCanvas: this.edgeHighlightCanvasRef.nativeElement,
            infoCanvas: this.infoCanvasRef.nativeElement,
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
        return (
            !!this.tilesCanvasRef &&
            !!this.itemsCanvasRef &&
            !!this.highlightCanvasRef &&
            !!this.edgeHighlightCanvasRef &&
            !!this.infoCanvasRef &&
            !!this.pathCanvasRef &&
            !!this.avatarCanvasRef &&
            !!this.interactionCanvasRef
        );
    }

    private canHandleEvent(event: MouseEvent): boolean {
        return this.isInitialized() && this.isMouseOverCanvas(event);
    }

    private getGridPosition(event: MouseEvent): Position {
        return this.gameRenderer.getGridIndex(event.clientX, event.clientY);
    }

    private isMouseOverCanvas(event: MouseEvent): boolean {
        const isTargetCanvas =
            this.isEventTargetOnCanvas(event, this.interactionCanvasRef) ||
            this.isEventTargetOnCanvas(event, this.tilesCanvasRef) ||
            this.isEventTargetOnCanvas(event, this.itemsCanvasRef) ||
            this.isEventTargetOnCanvas(event, this.highlightCanvasRef) ||
            this.isEventTargetOnCanvas(event, this.edgeHighlightCanvasRef) ||
            this.isEventTargetOnCanvas(event, this.infoCanvasRef) ||
            this.isEventTargetOnCanvas(event, this.pathCanvasRef) ||
            this.isEventTargetOnCanvas(event, this.avatarCanvasRef);

        return isTargetCanvas;
    }

    private isEventTargetOnCanvas(event: MouseEvent, canvasRef: ElementRef<HTMLCanvasElement> | null): boolean {
        if (!canvasRef?.nativeElement) return false;

        const canvas = canvasRef.nativeElement;
        const rect = canvas.getBoundingClientRect();

        return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    }
}
