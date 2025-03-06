import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AccessCodeDisplayComponent } from '@app/components/access-code-display/access-code-display.component';
import { ROUTES } from '@app/shared/constants/routes.constants';

@Component({
    selector: 'app-waiting-room',
    imports: [AccessCodeDisplayComponent],
    templateUrl: './waiting-room.component.html',
    styleUrl: './waiting-room.component.scss',
})
export class WaitingRoomComponent {
    private readonly router = inject(Router);

    onReturn(): void {
        this.router.navigate([ROUTES.games]);
    }
}
