import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { GameDisplayListComponent } from '@directives/components/game-display/game-list-panel/game-display-list.component';

@Component({
    selector: 'app-admin-games-page',
    imports: [GameDisplayListComponent],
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
