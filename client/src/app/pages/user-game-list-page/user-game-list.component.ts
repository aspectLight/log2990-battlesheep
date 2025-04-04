import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { GameDisplayListComponent } from '@app/components/game-list-panel/game-display-list.component';
import { ROUTES } from '@app/constants/routes.constants';

@Component({
    selector: 'app-user-game-list-page',
    imports: [GameDisplayListComponent],
    templateUrl: './user-game-list-page.component.html',
    styleUrl: './user-game-list-page.component.scss',
})
export class UserGameListPageComponent {
    private readonly router = inject(Router);

    onReturn(): void {
        this.router.navigate([ROUTES.home]);
    }
}
