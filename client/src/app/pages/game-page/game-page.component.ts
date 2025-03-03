import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { GameCanvasComponent } from '@app/components/game-canvas/game-canvas.component';
import { GameInitializerService } from '@app/services/game-play/game-initializer.service';

@Component({
    selector: 'app-game-page',
    imports: [CommonModule, GameCanvasComponent],
    templateUrl: './game-page.component.html',
    styleUrl: './game-page.component.scss',
})
export class GamePageComponent implements OnInit {
    constructor(private readonly gameInitializerService: GameInitializerService) {}

    ngOnInit(): void {
        this.gameInitializerService.loadTestGame();
    }
}
