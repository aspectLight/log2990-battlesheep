import { NgIf } from '@angular/common';
import { AfterViewInit, Component, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { CanvasControllerService } from '@app/services/editor/ui-control/canvas-controller.service';
import { EditionCanvasRendererService } from '@app/services/rendering/canvas/edition-canvas-renderer.service';

@Component({
    selector: 'app-edition-canvas',
    imports: [NgIf],
    templateUrl: './edition-canvas.component.html',
    styleUrl: './edition-canvas.component.scss',
})
export class EditionCanvasComponent implements AfterViewInit {
    @ViewChild('tilesCanvas') private readonly tilesCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('itemsCanvas') private readonly itemsCanvasRef!: ElementRef<HTMLCanvasElement>;
    @ViewChild('interactionCanvas') private readonly interactionCanvasRef!: ElementRef<HTMLCanvasElement>;
    readonly editionRenderer = inject(EditionCanvasRendererService);
    private readonly canvasControllerService = inject(CanvasControllerService);

    @HostListener('mousedown', ['$event'])
    async onMouseDown(event: MouseEvent): Promise<void> {
        if (!this.isMouseOverCanvas(event) || !this.editionRenderer.isReady()) return;

        const x = event.clientX;
        const y = event.clientY;

        const position = this.editionRenderer.getGridIndex(x, y);
        await this.canvasControllerService.onMouseDown(event, position);
        event.preventDefault();
    }

    @HostListener('mousemove', ['$event'])
    async onMouseMove(event: MouseEvent): Promise<void> {
        if (!this.isMouseOverCanvas(event) || !this.editionRenderer.isReady()) return;

        const x = event.clientX;
        const y = event.clientY;

        const position = this.editionRenderer.getGridIndex(x, y);
        await this.canvasControllerService.onMouseMove(event, position);
        event.preventDefault();
    }

    @HostListener('window:mouseup', ['$event'])
    onMouseUp(event: MouseEvent): void {
        if (!this.isMouseOverCanvas(event) || !this.editionRenderer.isReady()) return;
        this.canvasControllerService.onMouseUp();
        event.preventDefault();
    }

    @HostListener('contextmenu', ['$event'])
    onContextMenu(event: MouseEvent): void {
        event.preventDefault();
    }

    @HostListener('drop', ['$event'])
    async onDrop(event: DragEvent): Promise<void> {
        event.preventDefault();

        if (!this.editionRenderer.isReady()) return;

        const x = event.clientX;
        const y = event.clientY;

        const position = this.editionRenderer.getGridIndex(x, y);
        await this.canvasControllerService.onDrop(event, position);
    }

    @HostListener('dragover', ['$event'])
    onDragOver(event: DragEvent): void {
        event.preventDefault();
    }

    ngAfterViewInit(): void {
        if (this.tilesCanvasRef && this.itemsCanvasRef && this.interactionCanvasRef) {
            this.editionRenderer.initializeCanvasLayers(
                this.tilesCanvasRef.nativeElement,
                this.itemsCanvasRef.nativeElement,
                this.interactionCanvasRef.nativeElement,
            );
        }
    }

    private isMouseOverCanvas(event: MouseEvent): boolean {
        const target = event.target as HTMLElement;
        const containerElement = this.tilesCanvasRef?.nativeElement.parentElement;

        return (
            target === this.tilesCanvasRef?.nativeElement ||
            target === this.itemsCanvasRef?.nativeElement ||
            target === this.interactionCanvasRef?.nativeElement ||
            (target instanceof HTMLCanvasElement && containerElement !== null && containerElement.contains(target))
        );
    }
}
