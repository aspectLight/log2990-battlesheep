import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationDialogComponent } from '@app/directives/components/common/notification-dialog/notification-dialog.component';
import { PROJECT_METADATA } from '@app/shared/constants/assets/labels.constants';
import { ROUTES } from '@app/shared/constants/routes.constants';

const STORAGE_KEYS = {
    navInitialized: 'app_nav_initialized',
    creatorBranch: 'creator_branch',
    participantBranch: 'participant_branch',
    adminBranch: 'admin_branch',
} as const;

@Component({
    selector: 'app-main-page',
    imports: [NotificationDialogComponent],
    templateUrl: './main-page.component.html',
    styleUrl: './main-page.component.scss',
})
export class MainPageComponent implements OnInit {
    readonly projectMetadata = PROJECT_METADATA;

    private readonly router = inject(Router);

    ngOnInit(): void {
        this.initializeNavigationState();
        this.clearNavigationBranches();
    }

    onJoinGame(): void {
        this.router.navigate([ROUTES.joinSession]);
    }

    onCreateSession(): void {
        this.router.navigate([ROUTES.games]);
    }

    onCreateGame(): void {
        this.router.navigate([ROUTES.admin.games]);
    }

    private initializeNavigationState(): void {
        sessionStorage.setItem(STORAGE_KEYS.navInitialized, 'true');
    }

    private clearNavigationBranches(): void {
        sessionStorage.removeItem(STORAGE_KEYS.creatorBranch);
        sessionStorage.removeItem(STORAGE_KEYS.participantBranch);
        sessionStorage.removeItem(STORAGE_KEYS.adminBranch);
    }
}
