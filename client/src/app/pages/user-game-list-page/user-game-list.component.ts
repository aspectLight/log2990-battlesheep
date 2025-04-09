import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { GameListPanelComponent } from '@app/components/game-display-list/game-list-panel.component';
import { ROUTES } from '@app/constants/routes.constants';

@Component({
    selector: 'app-user-game-list-page',
    imports: [GameListPanelComponent],
    templateUrl: './user-game-list-page.component.html',
    styleUrl: './user-game-list-page.component.scss',
})
export class UserGameListPageComponent {
    private readonly router = inject(Router);

    onReturn(): void {
        this.router.navigate([ROUTES.home]);
    }
}
