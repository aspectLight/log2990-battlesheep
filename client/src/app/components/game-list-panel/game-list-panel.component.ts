import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { GameCardAdminComponent } from '@app/components/game-card-admin/game-card-admin.component';
import { GameCardUserComponent } from '@app/components/game-card-user/game-card-user.component';
import { Game } from '@app/interfaces/game';
import { GameManagementService } from '@app/services/game-management.service';
import { Observable } from 'rxjs';

@Component({
    selector: 'app-game-list-panel',
    imports: [CommonModule, GameCardAdminComponent, GameCardUserComponent],
    templateUrl: './game-list-panel.component.html',
    styleUrl: './game-list-panel.component.scss',
})
export class GameListPanelComponent implements OnInit {
    @Input() isAdmin: boolean = false;
    @Output() editGame = new EventEmitter<string>();
    @Output() createSession = new EventEmitter<string>();

    games$: Observable<Game[]>;

    constructor(private gameManagementService: GameManagementService) {}

    ngOnInit(): void {
        this.loadGames();
    }

    onCreateSession(gameId: string): void {
        this.createSession.emit(gameId);
    }

    onDeleteGame(gameId: string): void {
        this.gameManagementService.deleteGameBlueprint(gameId).subscribe({
            next: (updatedGames: Game[]) => {
                this.games$ = new Observable((observer) => observer.next(updatedGames));
            },
        });
    }

    onEditGame(gameId: string): void {
        this.editGame.emit(gameId);
    }

    onReload(): void {
        this.loadGames();
    }

    private loadGames(): void {
        this.games$ = this.gameManagementService.getAllGamesBlueprints(this.isAdmin);
    }
}
