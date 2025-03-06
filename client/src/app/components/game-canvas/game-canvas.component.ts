import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, ViewChild, inject } from '@angular/core';
import { GameInitializerService } from '@app/services/gameplay/game-initializer.service';
import { GamePlayerService } from '@app/services/gameplay/game-player.service';
import { GameCanvasRendererService } from '@app/services/rendering/game-canvas-renderer.service';
import { Avatar } from '@app/shared/enums/avatar.enum';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { take } from 'rxjs';

@Component({
    selector: 'app-game-canvas',
    imports: [CommonModule],
    templateUrl: './game-canvas.component.html',
    styleUrl: './game-canvas.component.scss',
})
export class GameCanvasComponent implements AfterViewInit {
    @ViewChild('canvas') private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

    // Expose Avatar enum to the template
    readonly avatarTypes = Avatar;

    private readonly gameRenderer = inject(GameCanvasRendererService);
    private readonly gamePlayerService = inject(GamePlayerService);

    constructor(private readonly gameInitializerService: GameInitializerService) {}

    ngAfterViewInit(): void {
        if (this.canvasRef) {
            void this.gameRenderer.initializeAfterView(this.canvasRef.nativeElement).then(() => {
                this.gameInitializerService.loadTestGame();
            });
        }
    }

    testAvatarMovement(avatarType: Avatar = Avatar.BlueWarrior): void {
        // Create a test path - this should be adjusted based on your game board
        // const testPath: Position[] = [
        //     { row: 1, col: 1 },
        //     { row: 1, col: 2 },
        //     { row: 1, col: 3 },
        //     { row: 2, col: 3 },
        //     { row: 3, col: 3 },
        //     { row: 3, col: 4 },
        //     { row: 3, col: 5 },
        //     { row: 4, col: 5 },
        //     { row: 5, col: 5 },
        // ];
        // this.gameRenderer.updateDirtyPositions(new Set(testPath));

        // Now we can also test actual player movement with our mock player service
        this.movePlayerByAvatar(avatarType, { row: 5, col: 5 });
    }

    /**
     * Test method to move the current player to a specific position
     * This uses the mock implementation in GamePlayerService
     */
    movePlayerToPosition(newPosition: Position): void {
        // Get the current player and move them to the target position
        this.gamePlayerService.currentPlayer$.pipe(take(1)).subscribe((currentPlayer) => {
            if (currentPlayer) {
                this.gamePlayerService.updatePosition(currentPlayer, newPosition);
            }
            // No need for error handling in the UI component
        });
    }

    /**
     * Test method to switch to the next player
     */
    testEndTurn(): void {
        this.gamePlayerService.endTurn();
    }

    /**
     * Test method to move player with specific avatar to a position
     */
    movePlayerByAvatar(avatarType: Avatar, newPosition: Position): void {
        this.gamePlayerService.players$.pipe(take(1)).subscribe((players) => {
            const player = players.find((p) => p.avatar === avatarType);
            if (player) {
                this.gamePlayerService.updatePosition(player, newPosition);
            }
            // No need for error handling in the UI component
        });
    }
}
