import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { CANVAS_DIMENSION_PX, TOOLTIP_DELAY } from '@app/constants/canvas-core.constants';
import { ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { BaseXYCoordinate, CanvasEvent, Position } from '@app/interfaces/core/coordinate.interface';
import { TooltipInfo } from '@app/interfaces/ui/info-display.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { CanvasControllerService } from '@app/services/canvas-controller/canvas-controller.service';
import { EditionCanvasRendererService } from '@app/services/edition-canvas-renderer/edition-canvas-renderer.service';
import { ItemType } from '@common/enums/item.enum';

@Component({
    selector: 'app-edition-canvas',
    imports: [],
    templateUrl: './edition-canvas.component.html',
    styleUrl: './edition-canvas.component.scss',
})
export class EditionCanvasComponent implements AfterViewInit, OnDestroy {
    @ViewChild('tilesCanvas') private readonly tilesCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('itemsCanvas') private readonly itemsCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('interactionCanvas') private readonly interactionCanvasRef!: ElementRef<HTMLCanvasElement>;

    readonly canvasDimension = CANVAS_DIMENSION_PX;
    readonly isInitialized = computed(() => this.isInitializedSignal());
    readonly isLoading = computed(() => !this.editionRenderer.isReady());
    readonly tooltip = signal<TooltipInfo>({ visible: false, text: '', x: 0, y: 0 });

    private readonly editionRenderer = inject(EditionCanvasRendererService);
    private readonly canvasControllerService = inject(CanvasControllerService);
    private readonly boardStateService = inject(BoardStateService);
    private readonly isInitializedSignal = signal<boolean>(false);
    private tooltipTimeoutId: number | null = null;

    @HostListener('mousedown', ['$event'])
    async onMouseDown(event: MouseEvent): Promise<void> {
        if (!this.canHandleEvent(event)) return;

        this.clearTooltipTimeout();
        this.hideTooltip();
        const position = this.getGridPosition(event);
        await this.canvasControllerService.onMouseDown(event, position);
        event.preventDefault();
    }

    @HostListener('mousemove', ['$event'])
    async onMouseMove(event: MouseEvent): Promise<void> {
        if (!this.canHandleEvent(event)) return;

        const position = this.getGridPosition(event);
        await this.canvasControllerService.onMouseMove(event, position);
        this.handleItemHover(event, position);
        event.preventDefault();
    }

    @HostListener('window:mouseup', ['$event'])
    onMouseUp(event: MouseEvent): void {
        if (!this.canHandleEvent(event)) return;

        this.canvasControllerService.onMouseUp();
        event.preventDefault();
    }

    @HostListener('mouseleave')
    onMouseLeave(): void {
        this.clearTooltipTimeout();
        this.hideTooltip();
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

    ngOnDestroy(): void {
        this.clearTooltipTimeout();
    }

    private handleItemHover(event: MouseEvent, position: Position): void {
        const item = this.boardStateService.findItemAtPosition(position);
        this.clearTooltipTimeout();

        if (item) {
            const tooltipPosition = this.calculateTooltipPosition(event);
            this.scheduleTooltipDisplay(item.type as ItemType, tooltipPosition);
        } else {
            this.hideTooltip();
        }
    }

    private calculateTooltipPosition(event: MouseEvent): BaseXYCoordinate {
        const canvasRect = this.interactionCanvasRef.nativeElement.getBoundingClientRect();
        const tooltipOffsetX = 10;
        const tooltipOffsetY = 10;
        return {
            x: event.clientX - canvasRect.left + tooltipOffsetX,
            y: event.clientY - canvasRect.top - tooltipOffsetY,
        };
    }

    private scheduleTooltipDisplay(itemType: ItemType, position: BaseXYCoordinate): void {
        const itemName = ITEM_LABELS[itemType] || itemType;
        const tooltipData = {
            visible: true,
            text: itemName,
            x: position.x,
            y: position.y,
        };

        this.tooltipTimeoutId = window.setTimeout(() => {
            this.tooltip.set(tooltipData);
        }, TOOLTIP_DELAY);
    }

    private clearTooltipTimeout(): void {
        if (this.tooltipTimeoutId !== null) {
            window.clearTimeout(this.tooltipTimeoutId);
            this.tooltipTimeoutId = null;
        }
    }

    private hideTooltip(): void {
        this.tooltip.update((tooltip) => ({ ...tooltip, visible: false }));
    }

    private initializeCanvasLayers(): void {
        if (!this.hasCanvasReferences()) return;

        this.tilesCanvasRef.nativeElement.width = CANVAS_DIMENSION_PX;
        this.tilesCanvasRef.nativeElement.height = CANVAS_DIMENSION_PX;
        this.itemsCanvasRef.nativeElement.width = CANVAS_DIMENSION_PX;
        this.itemsCanvasRef.nativeElement.height = CANVAS_DIMENSION_PX;
        this.interactionCanvasRef.nativeElement.width = CANVAS_DIMENSION_PX;
        this.interactionCanvasRef.nativeElement.height = CANVAS_DIMENSION_PX;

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

        const componentCanvases = [
            this.tilesCanvasRef?.nativeElement,
            this.itemsCanvasRef?.nativeElement,
            this.interactionCanvasRef?.nativeElement,
        ].filter(Boolean);

        if (componentCanvases.some((canvas) => target === canvas)) {
            return true;
        }

        const containerElement = this.tilesCanvasRef?.nativeElement.parentElement;
        const isOtherCanvasInContainer = target instanceof HTMLCanvasElement && (containerElement?.contains(target) ?? false);

        return isOtherCanvasInContainer;
    }
}
