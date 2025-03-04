import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { GameCanvasComponent } from '@app/components/game-canvas/game-canvas.component';
import { GameInitializerService } from '@app/services/gameplay/game-initializer.service';

@Component({
    selector: 'app-game-page',
    imports: [CommonModule, GameCanvasComponent],
    templateUrl: './game-page.component.html',
    styleUrl: './game-page.component.scss',
})
export class GamePageComponent implements OnInit {
    private readonly gameInitializerService = inject(GameInitializerService);

    ngOnInit(): void {
        this.gameInitializerService.loadTestGame();
    }
}
