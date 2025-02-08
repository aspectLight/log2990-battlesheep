import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/constants/routes.constants';
import { addLeadingSlash } from '@app/util/route.util';

@Component({
    selector: 'app-admin-games-page',
    imports: [GameListPanelComponent],
    templateUrl: './admin-games-page.component.html',
    styleUrl: './admin-games-page.component.scss',
})
export class AdminGamesPageComponent {
    isAdmin: boolean = true;

    constructor(private router: Router) {}

    onCreateGame(): void {
        this.router.navigate([addLeadingSlash(ROUTES.admin.createGame)]);
    }

    onEditGame(id: string): void {
        this.router.navigate([addLeadingSlash(ROUTES.admin.editGame), id]);
    }

    onReturn(): void {
        this.router.navigate([addLeadingSlash(ROUTES.home)]);
    }
}
