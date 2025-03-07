import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { ROUTES } from '@app/shared/constants/routes.constants';

export const characterCreationAccessGuard: CanActivateFn = () => {
    const gameSessionService = inject(GameSessionService);
    const router = inject(Router);

    const hasGameId = !!gameSessionService.getGameId();
    const hasAccessCode = !!gameSessionService.getAccessCode();

    if (!hasGameId && !hasAccessCode) {
        return router.createUrlTree([ROUTES.games]);
    }

    return true;
};
