import { Component } from '@angular/core';
import { NavigationHelper } from '@app/classes/navigation-helper';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/constants/routes.constants';

@Component({
    selector: 'app-admin-games-page',
    imports: [GameListPanelComponent],
    templateUrl: './admin-games-page.component.html',
    styleUrl: './admin-games-page.component.scss',
})
export class AdminGamesPageComponent {
    isAdmin: boolean = true;

    constructor(private navigation: NavigationHelper) {}

    onCreateGame(): void {
        this.navigation.navigateTo(ROUTES.admin.createGame);
    }

    onEditGame(id: string): void {
        this.navigation.navigateTo(ROUTES.admin.editGame, id);
    }

    onReturn(): void {
        this.navigation.navigateTo(ROUTES.home);
    }
}
