import { AfterViewInit, Component, ElementRef, ViewChild, inject } from '@angular/core';
import { GameInitializerService } from '@app/services/gameplay/game-initializer.service';
import { GameCanvasRendererService } from '@app/services/rendering/game-canvas-renderer.service';
import { Avatar } from '@app/shared/enums/avatar.enum';
import { Position } from '@app/shared/interfaces/common/position.interface';

@Component({
    selector: 'app-game-canvas',
    imports: [],
    templateUrl: './game-canvas.component.html',
    styleUrl: './game-canvas.component.scss',
})
export class GameCanvasComponent implements AfterViewInit {
    @ViewChild('canvas') private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

    // Expose Avatar enum to the template
    readonly avatarTypes = Avatar;

    private readonly gameRenderer = inject(GameCanvasRendererService);

    constructor(private readonly gameInitializerService: GameInitializerService) {
        this.gameInitializerService.loadTestGame();
    }

    ngAfterViewInit(): void {
        if (this.canvasRef) {
            this.gameRenderer.initializeAfterView(this.canvasRef.nativeElement);
        }

        this.gameRenderer.setHighlightedPositions([
            { row: 1, col: 1 },
            { row: 1, col: 2 },
        ]);
    }

    testAvatarMovement(avatarType: Avatar = Avatar.BlueWarrior): void {
        // Create a test path - this should be adjusted based on your game board
        const testPath: Position[] = [
            { row: 1, col: 1 },
            { row: 1, col: 2 },
            { row: 1, col: 3 },
            { row: 2, col: 3 },
            { row: 3, col: 3 },
            { row: 3, col: 4 },
            { row: 3, col: 5 },
            { row: 4, col: 5 },
            { row: 5, col: 5 },
        ];
        this.gameRenderer.updatePath(testPath);
        // Start the animation with the specified avatar type
        this.gameRenderer.animateAvatarMovement(testPath, avatarType).catch(() => {
            // Handle animation errors silently or implement proper error handling
        });
    }
}
