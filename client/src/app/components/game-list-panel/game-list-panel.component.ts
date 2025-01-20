import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { GameCardAdminComponent } from '@app/components/game-card-admin/game-card-admin.component';
import { GameCardUserComponent } from '@app/components/game-card-user/game-card-user.component';
import { GameManagementService } from '@app/services/game-management.service';
import { GameBlueprintDTO } from '@common/dtos/game/game-blueprint.dto';
import { map, Observable } from 'rxjs';

@Component({
    selector: 'app-game-list-panel',
    imports: [CommonModule, GameCardUserComponent, GameCardAdminComponent],
    templateUrl: './game-list-panel.component.html',
    styleUrl: './game-list-panel.component.scss',
})
export class GameListPanelComponent implements OnInit {
    @Input() isAdmin: boolean = true;
    games$: Observable<GameBlueprintDTO[]>;

    constructor(private gameManagementService: GameManagementService) {}

    ngOnInit(): void {
        this.games$ = this.gameManagementService.getAllGamesBlueprints().pipe(map((games) => this.filterGames(games)));
    }

    onMarkGameAsDeleted(gameId: string): void {
        this.updateGameListAfterDeletion(gameId);
        this.gameManagementService.softDeleteGameBlueprint(gameId).subscribe();
    }

    private filterGames(games: GameBlueprintDTO[]): GameBlueprintDTO[] {
        if (this.isAdmin) {
            return games;
        }
        return games.filter((game) => game.gameConfiguration.visibility);
    }

    private updateGameListAfterDeletion(gameId: string): void {
        this.games$ = this.games$.pipe(
            map((games) => {
                const updatedGames = games.filter((game) => game.gameMetadata.id !== gameId);
                return updatedGames;
            }),
        );
    }
}
