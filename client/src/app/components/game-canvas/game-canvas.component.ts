import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnInit, ViewChild, computed, inject } from '@angular/core';
import { GameInitializerService } from '@app/services/gameplay/game-initializer.service';
import { GameService } from '@app/services/gameplay/game.service';
import { GameCanvasRendererService } from '@app/services/rendering/game-canvas-renderer.service';
import { Avatar } from '@app/shared/enums/avatar.enum';
import { Position } from '@app/shared/interfaces/common/position.interface';

@Component({
    selector: 'app-game-canvas',
    imports: [CommonModule],
    templateUrl: './game-canvas.component.html',
    styleUrl: './game-canvas.component.scss',
})
export class GameCanvasComponent implements AfterViewInit, OnInit {
    @ViewChild('canvas') private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

    // Expose Avatar enum to the template
    readonly avatarTypes = Avatar;
    readonly currentPlayer = computed(() => this.gameService.currentPlayer());
    readonly players = computed(() => this.gameService.players());

    private readonly gameRenderer = inject(GameCanvasRendererService);
    private readonly gameService = inject(GameService);
    private readonly gameInitializerService = inject(GameInitializerService);

    ngOnInit(): void {
        this.gameInitializerService.loadTestGame();
    }

    ngAfterViewInit(): void {
        if (this.canvasRef) {
            void this.gameRenderer.initializeAfterView(this.canvasRef.nativeElement);
        }
    }

    testAvatarMovement(): void {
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
        this.gameRenderer.updateDirtyPositions(new Set(testPath));
    }

    movePlayerToPosition(newPosition: Position): void {
        this.gameService.updatePlayerPosition(newPosition);
    }

    testEndTurn(): void {
        this.gameService.endTurn();
    }

    movePlayerByAvatar(avatarType: Avatar, newPosition: Position): void {
        const player = this.players()?.find((p) => p.avatar === avatarType);
        if (player) {
            this.gameService.updatePlayerPosition(newPosition);
        }
    }
}
