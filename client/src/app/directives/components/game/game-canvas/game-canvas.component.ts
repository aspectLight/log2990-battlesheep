import { AfterViewInit, Component, ElementRef, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { GameplayCanvasControllerService } from '@app/services/game/ui-control/gameplay-canvas-controller.service';
import { CanvasLayers, GameCanvasRendererService } from '@app/services/rendering/canvas/game-canvas-renderer.service';
import { Position } from '@app/shared/interfaces/common/position.interface';

interface CanvasEvent {
    clientX: number;
    clientY: number;
    target: EventTarget | null;
    preventDefault: () => void;
}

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
    readonly isInitialized = computed(() => this.isInitializedSignal());
    readonly isLoading = computed(() => !this.gameRenderer.isReady());

    private readonly gameplayControllerService = inject(GameplayCanvasControllerService);
    private readonly isInitializedSignal = signal<boolean>(false);

    @HostListener('mousedown', ['$event'])
    async onMouseDown(event: MouseEvent): Promise<void> {
        // if (!this.canHandleEvent(event)) return;

        const position = this.getGridPosition(event);
        await this.gameplayControllerService.onMouseDown(event, position);
        event.preventDefault();
    }

    @HostListener('contextmenu', ['$event'])
    onContextMenu(event: MouseEvent): boolean {
        // Prevent the browser's context menu from appearing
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

    // private canHandleEvent(event: CanvasEvent): boolean {
    //     return this.isInitialized() && this.isMouseOverCanvas(event);
    // }

    private getGridPosition(event: CanvasEvent): Position {
        return this.gameRenderer.getGridIndex(event.clientX, event.clientY);
    }

    // private isMouseOverCanvas(event: CanvasEvent): boolean {
    //     return event.target === this.interactionCanvasRef?.nativeElement;
    // }
}
