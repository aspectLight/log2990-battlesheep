/**
 * GameCanvasComponent handles the rendering and interaction with the game canvas.
 * This component is similar to EditionCanvasComponent but intentionally separate
 * to avoid tight coupling, allowing both components to develop independently
 * while providing more flexibility in the application architecture.
 */
import { AfterViewInit, Component, ElementRef, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { CanvasLayers } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller.service';
import { GameCanvasRendererService } from '@app/services/game-canvas-renderer.service';
import { PossibleMovesHighlightService } from '@app/services/possible-moves-highlight.service';

@Component({
    selector: 'app-game-canvas',
    imports: [],
    templateUrl: './game-canvas.component.html',
    styleUrl: './game-canvas.component.scss',
})
export class GameCanvasComponent implements AfterViewInit {
    @ViewChild('tilesCanvas') private readonly tilesCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('itemsCanvas') private readonly itemsCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('highlightCanvas') private readonly highlightCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('infoCanvas') private readonly infoCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('pathCanvas') private readonly pathCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('avatarCanvas') private readonly avatarCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('interactionCanvas') private readonly interactionCanvasRef!: ElementRef<HTMLCanvasElement>;

    readonly gameRenderer = inject(GameCanvasRendererService);
    readonly gameCanvasController = inject(GameCanvasControllerService);
    readonly highlightMediator = inject(PossibleMovesHighlightService);
    readonly debugModeService = inject(DebugModeStateService);
    readonly isInitialized = computed(() => this.isInitializedSignal());
    readonly isLoading = computed(() => !this.gameRenderer.isReady());

    private readonly isInitializedSignal = signal<boolean>(false);

    @HostListener('mousedown', ['$event'])
    async onMouseDown(event: MouseEvent): Promise<void> {
        if (!this.canHandleEvent(event)) return;

        const position = this.getGridPosition(event);
        this.gameCanvasController.onMouseDown(event, position);
        event.preventDefault();
    }

    @HostListener('document:keydown', ['$event'])
    onKeyDown(event: KeyboardEvent): void {
        if (event.key.toLowerCase() === 'd' && this.isInitialized()) {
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
        }
    }

    private initializeCanvasLayers(): void {
        const canvasLayers: CanvasLayers = {
            tilesCanvas: this.tilesCanvasRef.nativeElement,
            itemsCanvas: this.itemsCanvasRef.nativeElement,
            highlightCanvas: this.highlightCanvasRef.nativeElement,
            infoCanvas: this.infoCanvasRef.nativeElement,
            pathCanvas: this.pathCanvasRef.nativeElement,
            avatarCanvas: this.avatarCanvasRef.nativeElement,
            interactionCanvas: this.interactionCanvasRef.nativeElement,
        };

        this.gameRenderer.initializeCanvasLayers(canvasLayers).then(() => {
            this.isInitializedSignal.set(true);
            this.highlightMediator.initialize();
        });
    }

    private hasCanvasReferences(): boolean {
        return (
            !!this.tilesCanvasRef &&
            !!this.itemsCanvasRef &&
            !!this.highlightCanvasRef &&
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
