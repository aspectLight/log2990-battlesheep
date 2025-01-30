import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/constants/routes.constants';
import { SessionStateService } from '@app/services/session-state.service';
import { addLeadingSlash } from '@app/util/route.util';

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
        private router: Router,
        private sessionStateService: SessionStateService,
    ) {}

    ngOnInit(): void {
        this.sessionStateService.resetSession();
    }

    onCreateSession(gameId: string): void {
        this.sessionGameId = gameId;
        this.router.navigate([addLeadingSlash(ROUTES.createCharacter)]);
    }

    onReturn(): void {
        this.router.navigate([addLeadingSlash(ROUTES.home)]);
    }

    ngOnDestroy(): void {
        this.sessionStateService.saveSessionGameId(this.sessionGameId);
    }
}
