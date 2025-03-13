// import { Injectable, inject } from '@angular/core';
// import { UserRoleService } from './user-role.service';

// @Injectable({
//     providedIn: 'root',
// })
// export class ParticipantSessionService {
//     private readonly gameSessionService = inject(GameSessionService);
//     private readonly userRoleService = inject(UserRoleService);

//     /**
//      * Sets up the participant session to ensure proper participant role and
//      * gameId/accessCode synchronization for backend compatibility
//      */
//     setupParticipantSession(): void {
//         // Ensure participant role
//         this.userRoleService.setParticipant();

//         // Set session flag
//         sessionStorage.setItem('participant_branch', 'true');

//         // Clear any other branch flags
//         sessionStorage.removeItem('creator_branch');
//         sessionStorage.removeItem('admin_branch');

//         // In participant flow, the accessCode must also be set as gameId for backend compatibility
//         const accessCode = this.gameSessionService.getAccessCode();
//         if (accessCode) {
//             this.gameSessionService.setGameId(accessCode);
//         }
//     }

//     /**
//      * Checks whether we're in the participant branch
//      */
//     isParticipantBranch(): boolean {
//         return sessionStorage.getItem('participant_branch') === 'true';
//     }

//     /**
//      * Gets the participant's accessCode (used for joining sessions)
//      */
//     getAccessCode(): string {
//         return this.gameSessionService.getAccessCode();
//     }

//     /**
//      * Ensures the gameId is set to the accessCode for backend compatibility
//      * This is crucial for the waiting room which needs a valid gameId
//      */
//     syncGameIdWithAccessCode(): void {
//         const accessCode = this.gameSessionService.getAccessCode();
//         if (accessCode) {
//             this.gameSessionService.setGameId(accessCode);
//         }
//     }
// }
