import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { BoardErrorsList, CANVAS_SIZE, ItemDeletionEvent, ItemDragEvent, ItemType, Position } from '@app/constants/edition-view.constant';
import { CanvasControllerService } from '@app/services/canvas-controller.service';
import { GameDto } from '@common/dto/game.dto';

@Component({
  selector: 'app-canvas',
  imports: [CommonModule],
  templateUrl: './canvas.component.html',
  styleUrls: ['./canvas.component.scss'],
})
export class CanvasComponent implements OnChanges, AfterViewInit {
  @ViewChild('canvasRef', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;

  @Output() dragCompleted = new EventEmitter<ItemDragEvent | null>();
  @Output() itemDeleted = new EventEmitter<ItemDeletionEvent | null>();

  @Input() game!: GameDto;

  private tooltipTimer: ReturnType<typeof setTimeout> | null = null;

  hoveredItem: { type: ItemType; position: Position } | null = null;
  tooltipPosition: { x: number; y: number } = { x: 0, y: 0 };

  // Mapping des descriptions en français
  private itemDescriptions: Record<ItemType, string> = {        
    'potion': 'Potion',
    'trap': 'Piège',
    'switch': 'Interrupteur',
    'gate': 'Grille',
    'booster': 'Accélérateur',
    'spawnPoint': 'Point de depart',
    'bone': 'Os',
    'earthquake': 'Tremblement de terre',
    'flag': 'Drapeau'
  };

  constructor(private canvasController: CanvasControllerService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['game']) {
      this.updateCanvas();
    }
  }

  ngAfterViewInit(): void {
    this.updateCanvas();
  }

  private updateCanvas() {
    if (this.canvasRef && this.game) {
      const canvas = this.canvasRef.nativeElement;
      canvas.width = CANVAS_SIZE;
      canvas.height = CANVAS_SIZE;
      this.canvasController.load(canvas, this.game);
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

  // Retourne la description en français
  getTooltipText(): string {
    if (!this.hoveredItem) return '';
    return this.itemDescriptions[this.hoveredItem.type] || 'Description non disponible';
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
    const validationResult: BoardErrorsList = this.canvasController.validateBoard(this.game);
    return validationResult;
  }

  reset(): void {
    this.canvasController.reset();
  }
}