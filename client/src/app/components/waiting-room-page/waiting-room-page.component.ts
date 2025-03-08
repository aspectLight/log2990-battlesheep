import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AccessCodeDisplayComponent } from '@app/components/access-code-display/access-code-display.component';
import { NotificationModalComponent } from '@app/components/notification-modal/notification-modal.component';
import { PlayerListComponent } from '@app/components/player-list/player-list.component';
import { HasRoleDirective } from '@app/directives/has-role.directive';
import { NotificationNavigationService } from '@app/services/notification/notification.service';
import { UserRoleService } from '@app/services/user/user-role.service';
import { WaitingRoomService } from '@app/services/waiting-room/waiting-room.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { RoomEndReason } from '@common/dto/events/waiting-room-events';
import { firstValueFrom } from 'rxjs';

@Component({
    selector: 'app-waiting-room-page',
    standalone: true,
    imports: [CommonModule, PlayerListComponent, AccessCodeDisplayComponent, HasRoleDirective, NotificationModalComponent],
    templateUrl: './waiting-room-page.component.html',
    styleUrl: './waiting-room-page.component.scss',
})
export class WaitingRoomPageComponent implements OnInit, OnDestroy {
    readonly router = inject(Router);
    readonly isCreator = computed(() => this.userRoleService.isCreator());

    private readonly pageVisitedFlag = 'waiting_room_visited';
    private readonly waitingRoomService = inject(WaitingRoomService);
    private readonly notificationService = inject(NotificationNavigationService);
    private readonly userRoleService = inject(UserRoleService);

    private readonly roomEndedEffect = effect(() => {
        const roomEndReason = this.waitingRoomService.roomEnded();

        // If we have a room end reason, handle it
        if (roomEndReason) {
            // eslint-disable-next-line no-console
            console.log(`[WaitingRoomPage] Room ended with reason: ${roomEndReason}`);

            // Clean up session storage
            sessionStorage.removeItem(this.pageVisitedFlag);

            // Specific handling for player removal
            if (roomEndReason === RoomEndReason.PlayerRemoved) {
                // eslint-disable-next-line no-console
                console.log('[WaitingRoomPage] Player was removed by admin, showing notification and redirecting');
            }

            // Show notification and navigate to home
            this.notificationService.showRoomEndedNotificationAndNavigate(roomEndReason, ROUTES.home);
        }
    });

    ngOnInit(): void {
        this.detectRefresh();
    }

    ngOnDestroy(): void {
        // Clean up the effect when component is destroyed
        this.roomEndedEffect.destroy();
    }

    private async detectRefresh(): Promise<void> {
        if (sessionStorage.getItem(this.pageVisitedFlag)) {
            // Page was refreshed - leave the room before redirecting
            sessionStorage.removeItem(this.pageVisitedFlag);

            try {
                // Send leave room event before redirecting
                await firstValueFrom(this.waitingRoomService.leaveRoom());
            } catch (error) {
                // If error occurs during leave room, log it but continue with redirect
                // eslint-disable-next-line no-console
                console.error('Error leaving room during refresh:', error);
            } finally {
                // Always redirect to home, even if leave room fails
                this.router.navigate([ROUTES.home]);
            }
        } else {
            // First time visit
            sessionStorage.setItem(this.pageVisitedFlag, 'true');
        }
    }
}
