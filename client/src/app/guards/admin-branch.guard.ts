import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRoleService } from '@app/services/user/user-role.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from '@app/shared/utils/route.utils';

export const adminBranchGuard: CanActivateFn = (route) => {
    const router = inject(Router);
    const userRoleService = inject(UserRoleService);

    // Check if we've entered through the admin path
    const isAdminBranch = sessionStorage.getItem('admin_branch') === 'true';

    // If not in admin branch or not an admin, redirect to home
    if (!isAdminBranch || !userRoleService.isAdmin()) {
        return router.createUrlTree([ROUTES.home]);
    }

    const targetPath = route.routeConfig?.path;
    const allowedPaths = [
        removeLeadingSlash(ROUTES.admin.games),
        removeLeadingSlash(ROUTES.admin.setupGame),
        removeLeadingSlash(ROUTES.admin.editGame),
        removeLeadingSlash(ROUTES.home),
    ];

    // If trying to access a non-allowed path, redirect back to admin games
    if (!allowedPaths.includes(targetPath || '')) {
        return router.createUrlTree([ROUTES.admin.games]);
    }

    return true;
};
