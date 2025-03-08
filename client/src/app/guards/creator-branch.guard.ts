import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { UserRoleService } from '@app/services/user/user-role.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from '@app/shared/utils/route.utils';

export const creatorBranchGuard: CanActivateFn = (route) => {
    const router = inject(Router);
    const userRoleService = inject(UserRoleService);
    const gameSessionService = inject(GameSessionService);

    const targetPath = route.routeConfig?.path;
    const currentUrl = router.url;

    // Special case for character creation - but ONLY if coming from games route
    if (targetPath === removeLeadingSlash(ROUTES.characterCreation) && currentUrl.includes(ROUTES.games)) {
        // Set up creator role
        userRoleService.setCreator();
        sessionStorage.setItem('creator_branch', 'true');

        // Clear any participant branch flag that might exist
        sessionStorage.removeItem('participant_branch');

        return true;
    }

    // Check if we've entered through the creator path
    const isCreatorBranch = sessionStorage.getItem('creator_branch') === 'true';

    // If not in creator branch, redirect to home
    if (!isCreatorBranch) {
        return router.createUrlTree([ROUTES.home]);
    }

    // Always ensure creator role is set
    // This ensures the role persists when navigating between pages
    if (!userRoleService.isCreator()) {
        userRoleService.setCreator();
    }

    // Special handling for waiting room
    if (targetPath === removeLeadingSlash(ROUTES.waitingRoom)) {
        const hasGameId = !!gameSessionService.getGameId();
        if (!hasGameId) {
            return router.createUrlTree([ROUTES.games]);
        }
        return true;
    }

    // Define allowed navigation paths
    const allowedPaths = [
        removeLeadingSlash(ROUTES.games),
        removeLeadingSlash(ROUTES.characterCreation),
        removeLeadingSlash(ROUTES.waitingRoom),
        removeLeadingSlash(ROUTES.home),
    ];

    // If trying to access a non-allowed path, redirect back to games list
    if (!allowedPaths.includes(targetPath || '')) {
        return router.createUrlTree([ROUTES.games]);
    }

    return true;
};
