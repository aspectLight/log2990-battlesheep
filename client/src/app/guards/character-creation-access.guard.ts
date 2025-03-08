import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { ParticipantSessionService } from '@app/services/game/participant-session.service';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { UserRoleService } from '@app/services/user/user-role.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from '@app/shared/utils/route.utils';

// Create an interface to group parameters for better organization
interface WaitingRoomParams {
    currentUrl: string;
    hasGameId: boolean;
    hasAccessCode: boolean;
    gameSessionService: GameSessionService;
    router: Router;
}

export const characterCreationAccessGuard: CanActivateFn = (route) => {
    const gameSessionService = inject(GameSessionService);
    const userRoleService = inject(UserRoleService);
    const participantSessionService = inject(ParticipantSessionService);
    const router = inject(Router);
    const targetPath = route.routeConfig?.path;
    const currentUrl = router.url;

    // Check branch and redirect if not in any branch
    const branchResult = checkBranchAndRole(userRoleService, router);
    if (branchResult !== true) {
        return branchResult;
    }

    // Check if we have required game data
    const hasGameId = !!gameSessionService.getGameId();
    const hasAccessCode = !!gameSessionService.getAccessCode();

    // Handle waiting room access
    if (targetPath === removeLeadingSlash(ROUTES.waitingRoom)) {
        // Ensure gameId is synced with accessCode for participants before allowing waiting room access
        if (participantSessionService.isParticipantBranch()) {
            participantSessionService.syncGameIdWithAccessCode();
        }

        return handleWaitingRoomAccess({
            currentUrl,
            hasGameId,
            hasAccessCode,
            gameSessionService,
            router,
        });
    }

    // Handle character creation access
    if (targetPath === removeLeadingSlash(ROUTES.characterCreation)) {
        return handleCharacterCreationAccess(hasGameId, hasAccessCode, userRoleService, router);
    }

    return true;
};

// Check which branch we're in and ensure the proper role
function checkBranchAndRole(userRoleService: UserRoleService, router: Router): boolean | UrlTree {
    const isCreatorBranch = sessionStorage.getItem('creator_branch') === 'true';
    const isParticipantBranch = sessionStorage.getItem('participant_branch') === 'true';

    // If neither branch is active, redirect to home
    if (!isCreatorBranch && !isParticipantBranch) {
        return router.createUrlTree([ROUTES.home]);
    }

    // Ensure the correct role is preserved based on the branch
    if (isCreatorBranch && !userRoleService.isCreator()) {
        userRoleService.setCreator();
    } else if (isParticipantBranch && !userRoleService.isParticipant()) {
        userRoleService.setParticipant();
    }

    return true;
}

// Handle access to waiting room
function handleWaitingRoomAccess(params: WaitingRoomParams): boolean | UrlTree {
    const { currentUrl, hasGameId, hasAccessCode, gameSessionService, router } = params;
    const isCreatorBranch = sessionStorage.getItem('creator_branch') === 'true';
    const isParticipantBranch = sessionStorage.getItem('participant_branch') === 'true';
    const isFromCharacterCreation = currentUrl.includes(ROUTES.characterCreation);

    // If not coming from character creation, redirect appropriately
    if (!isFromCharacterCreation) {
        return router.createUrlTree([ROUTES.characterCreation]);
    }

    // Handle creator branch
    if (isCreatorBranch) {
        if (!hasGameId) {
            return router.createUrlTree([ROUTES.games]);
        }
    }

    // Handle participant branch
    if (isParticipantBranch) {
        if (!hasAccessCode) {
            return router.createUrlTree([ROUTES.joinSession]);
        }

        // For participants, VERY IMPORTANT:
        // The accessCode IS the gameId for the backend
        const accessCode = gameSessionService.getAccessCode();
        if (accessCode) {
            gameSessionService.setGameId(accessCode);
        }
    }

    return true;
}

// Handle access to character creation
function handleCharacterCreationAccess(
    hasGameId: boolean,
    hasAccessCode: boolean,
    userRoleService: UserRoleService,
    router: Router,
): boolean | UrlTree {
    const isCreatorBranch = sessionStorage.getItem('creator_branch') === 'true';
    const isParticipantBranch = sessionStorage.getItem('participant_branch') === 'true';

    // Check for required information based on the branch
    if (isCreatorBranch && !hasGameId) {
        return router.createUrlTree([ROUTES.games]);
    }

    if (isParticipantBranch && !hasAccessCode) {
        return router.createUrlTree([ROUTES.joinSession]);
    }

    return true;
}
