import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { GameCardAdminComponent } from '@app/components/game-card-admin/game-card-admin.component';
import { GameCardUserComponent } from '@app/components/game-card-user/game-card-user.component';
import { GameManagementService } from '@app/services/game-management.service';
import { DisplayGameDto } from '@common/dto/game.dto';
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

    games$: Observable<DisplayGameDto[]>;

    constructor(private gameManagementService: GameManagementService) {}

    ngOnInit(): void {
        this.loadGames();
    }

    onCreateSession(gameId: string): void {
        this.createSession.emit(gameId);
    }

    onDeleteGame(gameId: string): void {
        this.gameManagementService.deleteGameBlueprint(gameId, this.isAdmin).subscribe({
            next: (updatedGames: DisplayGameDto[]) => {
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
