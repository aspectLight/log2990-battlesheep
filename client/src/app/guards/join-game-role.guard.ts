import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { ParticipantSessionService } from '@app/services/game/participant-session.service';

export const joinGameRoleGuard: CanActivateFn = () => {
    const participantSessionService = inject(ParticipantSessionService);

    // Use the dedicated service to properly set up the participant session
    participantSessionService.setupParticipantSession();

    return true;
};
