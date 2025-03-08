import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from '@app/shared/utils/route.utils';

// Use a unique key to store our navigation state
const NAV_STATE_KEY = 'app_nav_initialized';

export const refreshRedirectGuard: CanActivateFn = (route) => {
    const router = inject(Router);

    // If we're accessing the home page directly, allow it
    const targetPath = route.routeConfig?.path;
    const isHomePage = targetPath === '' || targetPath === removeLeadingSlash(ROUTES.home);

    if (isHomePage) {
        // Set flag that we're in the app
        sessionStorage.setItem(NAV_STATE_KEY, 'true');
        return true;
    }

    // Check if we've initialized app navigation through the home page
    const hasValidNavigation = sessionStorage.getItem(NAV_STATE_KEY) === 'true';

    // If we don't have valid navigation (direct URL typing or refresh), redirect to home
    if (!hasValidNavigation) {
        return router.createUrlTree([ROUTES.home]);
    }

    return true;
};
