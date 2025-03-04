import { AfterViewInit, Component, ElementRef, ViewChild, inject } from '@angular/core';
import { CanvasRendererService } from '@app/services/rendering/canvas-renderer.service';

@Component({
    selector: 'app-game-canvas',
    imports: [],
    templateUrl: './game-canvas.component.html',
    styleUrl: './game-canvas.component.scss',
})
export class GameCanvasComponent implements AfterViewInit {
    @ViewChild('canvas') private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

    private readonly canvasRendererService = inject(CanvasRendererService);

    ngAfterViewInit(): void {
        if (this.canvasRef) {
            this.canvasRendererService.initializeAfterView(this.canvasRef.nativeElement);
        }
    }
}
