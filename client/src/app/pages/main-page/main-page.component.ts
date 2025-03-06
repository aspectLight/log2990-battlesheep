import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PROJECT_METADATA } from '@app/shared/constants/assets/labels.constants';
import { ROUTES } from '@app/shared/constants/routes.constants';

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
        this.router.navigate([ROUTES.joinGame]);
    }

    onCreateSession(): void {
        this.router.navigate([ROUTES.games]);
    }

    onCreateGame(): void {
        this.router.navigate([ROUTES.admin.games]);
    }
}
