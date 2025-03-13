import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { GameDisplayListComponent } from '@app/directives/components/game-list-panel/game-display-list.component';
import { UserRoleService } from '@app/services/user-role.service';

@Component({
    selector: 'app-user-game-list',
    imports: [GameDisplayListComponent],
    templateUrl: './user-game-list.component.html',
    styleUrl: './user-game-list.component.scss',
})
export class UserGameListComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly userRoleService = inject(UserRoleService);

    ngOnInit(): void {
        this.userRoleService.setCreator();
    }

    onReturn(): void {
        this.router.navigate([ROUTES.home]);
    }
}
