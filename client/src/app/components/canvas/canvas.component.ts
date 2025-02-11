import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { BoardGrid, CANVAS_SIZE, ItemDeletionEvent, ItemDragEvent, ItemType, Position, BoardErrorsList } from '@app/constants/edition-view.constant';
import { CanvasControllerService } from '@app/services/canvas-controller.service';
import { ElementRef } from '@angular/core';



@Component({
    selector: 'app-canvas',
    imports: [CommonModule],
    templateUrl: './canvas.component.html',
    styleUrl: './canvas.component.scss',
})
export class CanvasComponent implements OnChanges, AfterViewInit {
    // @ViewChild('canvasRef', { static: false }) canvasRef: unknown;
    @ViewChild('canvasRef', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;


    @Output() dragCompleted = new EventEmitter<ItemDragEvent | null>();
    @Output() itemDeleted = new EventEmitter<ItemDeletionEvent | null>();

    @Input() board: BoardGrid;

    // private tooltipTimer: number = 0;
    // Instead of declaring as a number, use ReturnType<typeof setTimeout>
    private tooltipTimer: ReturnType<typeof setTimeout> | null = null;

    hoveredItem: { type: ItemType; position: Position } | null = null;
    tooltipPosition: { x: number; y: number } = { x: 0, y: 0 };

    constructor(private canvasController: CanvasControllerService) {}



    ngOnChanges(changes: SimpleChanges): void {
        if (changes['board']) {
            this.updateCanvas();
        }
    }

    ngAfterViewInit(): void {
        this.updateCanvas();
    }

    private updateCanvas() {
        if (this.canvasRef && this.board) {
            const canvas = this.canvasRef.nativeElement;
            canvas.width = CANVAS_SIZE;
            canvas.height = CANVAS_SIZE;
            this.canvasController.load(canvas, this.board);
        }
    }

    @HostListener('mousedown', ['$event'])
    onMouseDown(event: MouseEvent): void {
        if (!this.isMouseOverCanvas(event)) {
            return;
        }
        const itemDeleted = this.canvasController.onMouseDown(event);
        if (itemDeleted) {
            this.itemDeleted.emit(itemDeleted);
        }
        event.preventDefault();
    }

    @HostListener('mousemove', ['$event'])
    onMouseMove(event: MouseEvent): void {
        if (!this.isMouseOverCanvas(event)) {
            return;
        }

        const item = this.canvasController.onMouseHover(event);

        if (item) {
            this.setTooltipWithDelay(item, event);
        } else {
            this.clearTooltip();
        }

        this.canvasController.onMouseMove(event);
        event.preventDefault();
    }

    @HostListener('window:mouseup', ['$event'])
    onMouseUpWindow(event: MouseEvent): void {
        if (!this.isMouseOverCanvas(event)) {
            return;
        }
        this.canvasController.onMouseUp(event);
        event.preventDefault();
    }

    @HostListener('drop', ['$event'])
    onDrop(event: DragEvent): void {
        const dropResult = this.canvasController.onDrop(event);
        if (dropResult) {
            this.dragCompleted.emit(dropResult);
        }
    }

    @HostListener('dragover', ['$event'])
    onDragOver(event: DragEvent): void {
        event.preventDefault();
    }

    @HostListener('contextmenu', ['$event'])
    onContextMenu(event: MouseEvent): void {
        event.preventDefault();
    }

    getTooltipText(): string {
        return this.hoveredItem ? this.hoveredItem.type : '';
    }

    private isMouseOverCanvas(event: MouseEvent): boolean {
        return event.target === this.canvasRef.nativeElement;
    }

    private setTooltipWithDelay(item: { type: ItemType; position: Position }, event: MouseEvent): void {
        this.clearTooltip();
        this.tooltipTimer = setTimeout(() => {
            this.hoveredItem = item;
            this.tooltipPosition = { x: event.clientX, y: event.clientY };
        }, 500);
    }

    private clearTooltip(): void {
        if (this.tooltipTimer !== null) {
            clearTimeout(this.tooltipTimer);
        }
        this.tooltipTimer = null;
        this.hoveredItem = null;
    }

    isValid(): BoardErrorsList {
        const validationResult: BoardErrorsList = this.canvasController.validateBoard(this.board);
        return validationResult;
    }

    reset(): void {
        this.canvasController.reset();
    }
}
