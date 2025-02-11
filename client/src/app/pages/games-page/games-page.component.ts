import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationHelper } from '@app/classes/navigation-helper';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/constants/routes.constants';
import { SessionStateService } from '@app/services/session-state.service';

@Component({
    selector: 'app-games-page',
    imports: [GameListPanelComponent],
    templateUrl: './games-page.component.html',
    styleUrl: './games-page.component.scss',
})
export class GamesPageComponent implements OnInit, OnDestroy {
    isAdmin: boolean = false;
    sessionGameId: string = '';

    constructor(
        private navigation: NavigationHelper,
        private sessionStateService: SessionStateService,
    ) {}

    ngOnInit(): void {
        this.sessionStateService.resetSession();
    }

    onCreateSession(gameId: string): void {
        this.sessionGameId = gameId;
        console.log(gameId);
        this.navigation.navigateTo(ROUTES.createCharacter);
    }

    onReturn(): void {
        this.navigation.navigateTo(ROUTES.home);
    }

    ngOnDestroy(): void {
        this.sessionStateService.saveSessionGameId(this.sessionGameId);
    }
}
