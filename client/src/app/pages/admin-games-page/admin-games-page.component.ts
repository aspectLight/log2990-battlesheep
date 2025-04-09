import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { GameListPanelComponent } from '@app/components/game-display-list/game-list-panel.component';
import { NotificationDialogComponent } from '@app/components/notification-dialog/notification-dialog.component';
import { ROUTES } from '@app/constants/routes.constants';

@Component({
    selector: 'app-admin-games-page',
    imports: [GameListPanelComponent, NotificationDialogComponent],
    templateUrl: './admin-games-page.component.html',
    styleUrl: './admin-games-page.component.scss',
})
export class AdminGamesPageComponent {
    readonly isAdmin = true;

    constructor(private readonly router: Router) {}

    onReturn(): void {
        this.router.navigate([ROUTES.home]);
    }

    createGame(): void {
        this.router.navigate([ROUTES.admin.setupGame]);
    }
}
