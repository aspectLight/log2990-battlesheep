import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ParticipantSessionService } from '@app/services/game/participant-session.service';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { removeLeadingSlash } from '@app/shared/utils/route.utils';

export const participantBranchGuard: CanActivateFn = (route) => {
    const router = inject(Router);
    const gameSessionService = inject(GameSessionService);
    const participantSessionService = inject(ParticipantSessionService);

    const targetPath = route.routeConfig?.path;
    const currentUrl = router.url;

    // First check whether we're in the creator branch
    const isCreatorBranch = sessionStorage.getItem('creator_branch') === 'true';

    // If in creator branch, allow navigation
    if (isCreatorBranch) {
        return true;
    }

    // If coming directly to this guard from the join game page,
    // the participant_branch flag should be set by joinGameRoleGuard
    const isParticipantBranch = participantSessionService.isParticipantBranch();

    // Special handling for character creation - this might be the first page in the branch after join game
    // If coming from join session to character creation, we need to make sure the branch is set
    if (targetPath === removeLeadingSlash(ROUTES.characterCreation) && currentUrl.includes(ROUTES.joinSession) && !isParticipantBranch) {
        // Set up the participant branch using our service
        participantSessionService.setupParticipantSession();

        // Check access code
        const hasAccessCode = !!participantSessionService.getAccessCode();
        if (!hasAccessCode) {
            return router.createUrlTree([ROUTES.joinSession]);
        }

        return true;
    }

    // If not in participant branch, redirect to home
    if (!isParticipantBranch) {
        return router.createUrlTree([ROUTES.home]);
    }

    // Ensure participant session is properly set up
    participantSessionService.setupParticipantSession();

    // Special handling for waiting room
    if (targetPath === removeLeadingSlash(ROUTES.waitingRoom)) {
        const accessCode = gameSessionService.getAccessCode();

        if (!accessCode) {
            return router.createUrlTree([ROUTES.joinSession]);
        }

        // For participants, sync gameId with accessCode for backend
        participantSessionService.syncGameIdWithAccessCode();

        return true;
    }

    // Define allowed navigation paths based on current location
    let allowedPaths: string[];

    if (currentUrl.includes(ROUTES.joinSession)) {
        // From JoinGamePage, can only go to character creation or home
        allowedPaths = [removeLeadingSlash(ROUTES.joinSession), removeLeadingSlash(ROUTES.characterCreation), removeLeadingSlash(ROUTES.home)];
    } else if (currentUrl.includes(ROUTES.characterCreation)) {
        // From character creation, can only go to waiting room or back to join session
        allowedPaths = [removeLeadingSlash(ROUTES.characterCreation), removeLeadingSlash(ROUTES.waitingRoom), removeLeadingSlash(ROUTES.joinSession)];
    } else if (currentUrl.includes(ROUTES.waitingRoom)) {
        // From waiting room, can only go back to character creation or join session
        allowedPaths = [removeLeadingSlash(ROUTES.waitingRoom), removeLeadingSlash(ROUTES.characterCreation), removeLeadingSlash(ROUTES.joinSession)];
    } else {
        // Default: only allow access to join session or home
        allowedPaths = [removeLeadingSlash(ROUTES.joinSession), removeLeadingSlash(ROUTES.home)];
    }

    // If trying to access a non-allowed path, redirect back to join session
    if (!allowedPaths.includes(targetPath || '')) {
        return router.createUrlTree([ROUTES.joinSession]);
    }

    return true;
};
