import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PROJECT_METADATA } from '@app/constants/main-page.constants';
import { ROUTES } from '@app/constants/routes.constants';

@Component({
    selector: 'app-main-page',
    imports: [],
    templateUrl: './main-page.component.html',
    styleUrl: './main-page.component.scss',
})
export class MainPageComponent {
    readonly projectMetadata = PROJECT_METADATA;

    private readonly router = inject(Router);

    onJoinGame(): void {
        this.router.navigate([ROUTES.joinSession]);
    }

    onCreateSession(): void {
        this.router.navigate([ROUTES.games]);
    }

    onCreateGame(): void {
        this.router.navigate([ROUTES.admin.games]);
    }
}
