import { CommonModule } from '@angular/common';
import { HttpStatusCode } from '@angular/common/http';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { GameCardAdminComponent } from '@app/components/game-card-admin/game-card-admin.component';
import { GameCardUserComponent } from '@app/components/game-card-user/game-card-user.component';
import { GameDisplayService } from '@app/services/game-display.service';
import { Visibility } from '@common/enums/visibility.enum';

@Component({
    selector: 'app-game-list-panel',
    standalone: true,
    imports: [CommonModule, GameCardAdminComponent, GameCardUserComponent],
    template: `
        <div class="app-game-list-panel">
            <button class="app-game-list-panel__reload-button" (click)="onReload()">Reload</button>
            <div class="app-game-list-panel__game-card">
                @for (game of games(); track game.id) { @if (isAdmin) {
                <app-game-card-admin
                    class="game-card"
                    [game]="game"
                    (deleteGame)="onDeleteGame($event)"
                    (editGame)="onEditGame($event)"
                    (toggleVisibility)="onToggleVisibility($event, game.visibility)"
                />
                } @else {
                <app-game-card-user class="game-card" [game]="game" (createSession)="onCreateSession($event)" />
                } }
            </div>
        </div>
    `,
    styleUrl: './game-list-panel.component.scss',
})
export class GameListPanelComponent implements OnInit {
    @Input() isAdmin = false;
    @Output() editGame = new EventEmitter<string>();
    @Output() createSession = new EventEmitter<string>();

    constructor(private readonly gameDisplayService: GameDisplayService) {}

    get games() {
        return this.gameDisplayService.displays;
    }

    ngOnInit(): void {
        this.loadGames();
    }

    onCreateSession(gameId: string): void {
        this.createSession.emit(gameId);
    }

    onDeleteGame(gameId: string): void {
        this.gameDisplayService.deleteGame(gameId);
    }

    onEditGame(gameId: string): void {
        this.editGame.emit(gameId);
    }

    onToggleVisibility(gameId: string, currentVisibility: boolean): void {
        this.gameDisplayService.toggleVisibility(gameId, currentVisibility).subscribe({
            error: (error) => {
                if (error.status === HttpStatusCode.NotFound) {
                    console.error('Game not found');
                } else if (error.status === HttpStatusCode.Conflict) {
                    console.error('Game visibility is already in the requested state');
                }
            },
        });
    }

    onReload(): void {
        this.loadGames();
    }

    private loadGames(): void {
        this.gameDisplayService.getGameDisplays(this.isAdmin ? Visibility.Admin : Visibility.User);
    }
}
