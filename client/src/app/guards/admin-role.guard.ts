import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { UserRoleService } from '@app/services/user/user-role.service';

export const adminRoleGuard: CanActivateFn = () => {
    const userRoleService = inject(UserRoleService);

    // Clear any previously set roles
    // Just to be extra safe in case sessionStorage cleanup in MainPage didn't work
    sessionStorage.removeItem('participant_branch');
    sessionStorage.removeItem('creator_branch');

    // Set admin role when accessing the admin games page
    userRoleService.setAdmin();

    // Mark route as accessed from admin branch
    sessionStorage.setItem('admin_branch', 'true');

    return true;
};
