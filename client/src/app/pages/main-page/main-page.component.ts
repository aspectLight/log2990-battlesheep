import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { ASSETS } from '@app/constants/assets.constants';
import { PROJECT_METADATA } from '@app/constants/project-metadata.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { addLeadingSlash } from '@app/util/route.util';
@Component({
    selector: 'app-main-page',
    templateUrl: './main-page.component.html',
    styleUrls: ['./main-page.component.scss'],
    imports: [CommonModule],
})
export class MainPageComponent {
    readonly title: string = PROJECT_METADATA.title;
    readonly teamName: string = PROJECT_METADATA.teamName;
    readonly teamMembers = PROJECT_METADATA.teamMembers;

    readonly logoPath = ASSETS.logoPath;

    constructor(private router: Router) {}

    onJoinGame(): void {
        this.router.navigate([addLeadingSlash(ROUTES.joinGame)]);
    }

    onCreateGame(): void {
        this.router.navigate([addLeadingSlash(ROUTES.createGame)]);
    }

    onAdminGames(): void {
        this.router.navigate([addLeadingSlash(ROUTES.admin.games)]);
    }
}
