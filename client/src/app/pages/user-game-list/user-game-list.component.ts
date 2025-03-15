import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { GameDisplayListComponent } from '@app/directives/components/game-list-panel/game-display-list.component';

@Component({
    selector: 'app-user-game-list',
    imports: [GameDisplayListComponent],
    templateUrl: './user-game-list.component.html',
    styleUrl: './user-game-list.component.scss',
})
export class UserGameListComponent {
    private readonly router = inject(Router);

    onReturn(): void {
        this.router.navigate([ROUTES.home]);
    }
}
