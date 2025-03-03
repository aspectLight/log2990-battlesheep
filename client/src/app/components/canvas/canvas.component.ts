import { AfterViewInit, Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { CanvasControllerService } from '@app/services/game-edition/canvas-controller.service';
import { CanvasRendererService } from '@app/services/rendering/canvas-renderer.service';
@Component({
    selector: 'app-canvas',
    imports: [],
    templateUrl: './canvas.component.html',
    styleUrl: './canvas.component.scss',
})
export class CanvasComponent implements AfterViewInit {
    @ViewChild('canvas') private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

    constructor(
        private readonly canvasControllerService: CanvasControllerService,
        private readonly canvasRendererService: CanvasRendererService,
    ) {}

    @HostListener('mousedown', ['$event'])
    onMouseDown(event: MouseEvent): void {
        if (!this.isMouseOverCanvas(event)) return;
        const position = this.canvasRendererService.getGridIndex(event.offsetX, event.offsetY);
        this.canvasControllerService.onMouseDown(event, position);
        event.preventDefault();
    }

    @HostListener('mousemove', ['$event'])
    onMouseMove(event: MouseEvent): void {
        if (!this.isMouseOverCanvas(event)) return;
        const position = this.canvasRendererService.getGridIndex(event.offsetX, event.offsetY);
        this.canvasControllerService.onMouseMove(event, position);
        event.preventDefault();
    }

    @HostListener('window:mouseup', ['$event'])
    onMouseUp(event: MouseEvent): void {
        if (!this.isMouseOverCanvas(event)) return;
        this.canvasControllerService.onMouseUp();
        event.preventDefault();
    }

    @HostListener('contextmenu', ['$event'])
    onContextMenu(event: MouseEvent): void {
        event.preventDefault();
    }

    @HostListener('drop', ['$event'])
    onDrop(event: DragEvent): void {
        const position = this.canvasRendererService.getGridIndex(event.offsetX, event.offsetY);
        this.canvasControllerService.onDrop(event, position);
    }

    @HostListener('dragover', ['$event'])
    onDragOver(event: DragEvent): void {
        event.preventDefault();
    }

    ngAfterViewInit(): void {
        if (this.canvasRef) {
            this.canvasRendererService.initializeAfterView(this.canvasRef.nativeElement);
        }
    }

    private isMouseOverCanvas(event: MouseEvent): boolean {
        return event.target === this.canvasRef.nativeElement;
    }
}
