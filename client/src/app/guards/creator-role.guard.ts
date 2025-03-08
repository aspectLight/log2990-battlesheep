import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { UserRoleService } from '@app/services/user/user-role.service';

export const creatorRoleGuard: CanActivateFn = () => {
    const userRoleService = inject(UserRoleService);

    // Clear any previously set roles
    // Just to be extra safe in case sessionStorage cleanup in MainPage didn't work
    sessionStorage.removeItem('participant_branch');
    sessionStorage.removeItem('admin_branch');

    // Reset branch flags to ensure proper navigation flow
    sessionStorage.setItem('creator_branch', 'true');

    // Set creator role when accessing the game list page
    userRoleService.setCreator();

    return true;
};
