import { AfterViewInit, Component, ElementRef, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { CanvasControllerService } from '@app/services/editor/ui-control/canvas-controller.service';
import { EditionCanvasRendererService } from '@app/services/rendering/canvas/edition-canvas-renderer.service';

interface Position {
    row: number;
    col: number;
}

interface CanvasEvent {
    clientX: number;
    clientY: number;
    target: EventTarget | null;
    preventDefault: () => void;
}

@Component({
    selector: 'app-edition-canvas',
    imports: [],
    templateUrl: './edition-canvas.component.html',
    styleUrl: './edition-canvas.component.scss',
})
export class EditionCanvasComponent implements AfterViewInit {
    @ViewChild('tilesCanvas') private readonly tilesCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('itemsCanvas') private readonly itemsCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('interactionCanvas') private readonly interactionCanvasRef!: ElementRef<HTMLCanvasElement>;

    readonly editionRenderer = inject(EditionCanvasRendererService);
    readonly isInitialized = computed(() => this.isInitializedSignal());
    readonly isLoading = computed(() => !this.editionRenderer.isReady());

    private readonly canvasControllerService = inject(CanvasControllerService);
    private readonly isInitializedSignal = signal<boolean>(false);

    @HostListener('mousedown', ['$event'])
    async onMouseDown(event: MouseEvent): Promise<void> {
        if (!this.canHandleEvent(event)) return;

        const position = this.getGridPosition(event);
        await this.canvasControllerService.onMouseDown(event, position);
        event.preventDefault();
    }

    @HostListener('mousemove', ['$event'])
    async onMouseMove(event: MouseEvent): Promise<void> {
        if (!this.canHandleEvent(event)) return;

        const position = this.getGridPosition(event);
        await this.canvasControllerService.onMouseMove(event, position);
        event.preventDefault();
    }

    @HostListener('window:mouseup', ['$event'])
    onMouseUp(event: MouseEvent): void {
        if (!this.canHandleEvent(event)) return;

        this.canvasControllerService.onMouseUp();
        event.preventDefault();
    }

    @HostListener('contextmenu', ['$event'])
    onContextMenu(event: MouseEvent): void {
        event.preventDefault();
    }

    @HostListener('drop', ['$event'])
    async onDrop(event: DragEvent): Promise<void> {
        if (!this.editionRenderer.isReady()) return;

        event.preventDefault();
        const position = this.getGridPosition(event);
        await this.canvasControllerService.onDrop(event, position);
    }

    @HostListener('dragover', ['$event'])
    onDragOver(event: DragEvent): void {
        event.preventDefault();
    }

    ngAfterViewInit(): void {
        this.initializeCanvasLayers();
    }

    private initializeCanvasLayers(): void {
        if (!this.hasCanvasReferences()) return;

        this.editionRenderer.initializeCanvasLayers({
            tilesCanvas: this.tilesCanvasRef.nativeElement,
            itemsCanvas: this.itemsCanvasRef.nativeElement,
            interactionCanvas: this.interactionCanvasRef.nativeElement,
        });

        this.isInitializedSignal.set(true);
    }

    private hasCanvasReferences(): boolean {
        return this.tilesCanvasRef !== undefined && this.itemsCanvasRef !== undefined && this.interactionCanvasRef !== undefined;
    }

    private canHandleEvent(event: CanvasEvent): boolean {
        return this.isMouseOverCanvas(event) && this.editionRenderer.isReady();
    }

    private getGridPosition(event: CanvasEvent): Position {
        return this.editionRenderer.getGridIndex(event.clientX, event.clientY);
    }

    private isMouseOverCanvas(event: CanvasEvent): boolean {
        const target = event.target as HTMLElement;

        const isTargetOurCanvas =
            target === this.tilesCanvasRef?.nativeElement ||
            target === this.itemsCanvasRef?.nativeElement ||
            target === this.interactionCanvasRef?.nativeElement;

        if (isTargetOurCanvas) return true;

        const containerElement = this.tilesCanvasRef?.nativeElement.parentElement;
        const isOtherCanvasInContainer = target instanceof HTMLCanvasElement && (containerElement?.contains(target) ?? false);

        return isOtherCanvasInContainer;
    }
}
