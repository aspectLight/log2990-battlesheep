import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';
import { ROUTES } from '@app/shared/constants/routes.constants';

export const waitingRoomAccessGuard: CanActivateFn = () => {
    const characterBuilderService = inject(CharacterBuilderService);
    const router = inject(Router);

    if (!characterBuilderService.isCharacterLocked()) {
        return router.createUrlTree([ROUTES.games]);
    }

    return true;
};
