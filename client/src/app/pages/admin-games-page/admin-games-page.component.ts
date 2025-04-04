import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { GameDisplayListComponent } from '@app/components/game-list-panel/game-display-list.component';
import { NotificationDialogComponent } from '@app/components/notification-dialog/notification-dialog.component';
import { ROUTES } from '@app/constants/routes.constants';

@Component({
    selector: 'app-admin-games-page',
    imports: [GameDisplayListComponent, NotificationDialogComponent],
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
