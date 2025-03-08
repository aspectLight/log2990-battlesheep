// import { CommonModule } from '@angular/common';
// import { Component, inject } from '@angular/core';
// import { Router } from '@angular/router';
// import { AccessCodeDisplayComponent } from '@app/components/access-code-display/access-code-display.component';
// import { HasRoleDirective } from '@app/directives/has-role.directive';
// import { UserRole, UserRoleService } from '@app/services/user/user-role.service';
// import { ROUTES } from '@app/shared/constants/routes.constants';

// @Component({
//     selector: 'app-waiting-room',
//     imports: [CommonModule, AccessCodeDisplayComponent, HasRoleDirective],
//     templateUrl: './waiting-room.component.html',
//     styleUrl: './waiting-room.component.scss',
// })
// export class WaitingRoomComponent {
//     readonly userRole = UserRole;
//     readonly userRoleService = inject(UserRoleService);
//     private readonly router = inject(Router);

//     onReturn(): void {
//         this.router.navigate([ROUTES.home]);
//     }
// }
