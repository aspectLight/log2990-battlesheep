import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from '@app/shared/utils/route.utils';

export const mainPageAccessGuard: CanActivateFn = () => {
    const router = inject(Router);

    // Only allow access to specific routes from main page
    const allowedRoutes = [removeLeadingSlash(ROUTES.joinSession), removeLeadingSlash(ROUTES.admin.games), removeLeadingSlash(ROUTES.games)];

    // Check if coming from main page by checking the previous URL
    const previousUrl = router.getCurrentNavigation()?.previousNavigation?.finalUrl?.toString();
    const isFromMainPage = previousUrl?.includes(removeLeadingSlash(ROUTES.home));

    // If not coming from main page, allow the navigation
    if (!isFromMainPage) {
        return true;
    }

    // If coming from main page, check if it's an allowed route
    const currentUrl = router.getCurrentNavigation()?.extractedUrl.toString();
    const isAllowedRoute = allowedRoutes.some((route) => currentUrl?.includes(route));

    if (!isAllowedRoute) {
        return router.createUrlTree([ROUTES.home]);
    }

    return true;
};
