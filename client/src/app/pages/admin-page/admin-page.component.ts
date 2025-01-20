import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { GameListPanelComponent } from '@app/components/game-list-panel/game-list-panel.component';
import { ROUTES } from '@app/constants/routes.constants';
import { addLeadingSlash } from '@app/util/route.util';

@Component({
    selector: 'app-admin-page',
    imports: [GameListPanelComponent],
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.scss',
})
export class AdminPageComponent {
    isAdmin: boolean = true;

    constructor(private router: Router) {}

    onCreateButton(): void {
        const path = ROUTES.admin.createGame;
        this.router.navigate([addLeadingSlash(path)]);
    }
}
