import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ROUTES } from '@app/shared/constants/routes.constants';

export const gameEditionAccessGuard: CanActivateFn = () => {
    const router = inject(Router);

    const hasGameSetupInUrl = window.location.href.includes(ROUTES.admin.setupGame);
    if (!hasGameSetupInUrl) {
        router.navigate([ROUTES.admin.setupGame]);
        return false;
    }

    return true;
};
