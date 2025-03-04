import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/shared/constants/routes.constants';

@Component({
    selector: 'app-admin-games-page',
    imports: [GameListPanelComponent],
    templateUrl: './admin-games-page.component.html',
    styleUrl: './admin-games-page.component.scss',
})
export class AdminGamesPageComponent {
    isAdmin: boolean = true;

    private readonly router = inject(Router);

    onReturn(): void {
        this.router.navigate([ROUTES.home]);
    }

    createGame(): void {
        this.router.navigate([ROUTES.admin.setupGame]);
    }
}
