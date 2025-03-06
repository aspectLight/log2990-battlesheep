import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/shared/constants/routes.constants';

@Component({
    selector: 'app-user-game-list',
    imports: [GameListPanelComponent],
    templateUrl: './user-game-list.component.html',
    styleUrl: './user-game-list.component.scss',
})
export class UserGameListComponent {
    private readonly router = inject(Router);

    onReturn(): void {
        this.router.navigate([ROUTES.home]);
    }
}
