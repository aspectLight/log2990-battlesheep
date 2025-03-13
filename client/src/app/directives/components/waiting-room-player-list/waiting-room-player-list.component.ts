import { CommonModule } from '@angular/common';
import { Component, Signal, inject } from '@angular/core';
import { WaitingRoomPlayerCardComponent } from '@app/directives/components/waiting-room-player-card/waiting-room-player-card.component';
import { CompleteLobbyParticipant, isCompleteParticipant } from '@app/model/participants';
import { NotificationService, NotificationType } from '@app/services/notification.service';
import { WaitingRoomStateManagerService } from '@app/services/waiting-room-state-manager.service';
import { WaitingRoomSocketService } from '@app/services/websockets/waiting-room-socket.service';
import { LeaveRoomRequestDto } from '@common/dto/session/requests/leave-room.request';

const NOTIFICATION_TEXTS = {
    success: {
        title: 'Joueur retiré',
        message: (playerName: string) => `${playerName} a été retiré de la salle d'attente.`,
    },
    error: {
        title: 'Erreur',
        removalFailed: (playerName: string) => `Impossible de retirer ${playerName} de la salle d'attente.`,
    },
    serverError: {
        title: 'Erreur de serveur',
        message: 'Une erreur est survenue lors de la tentative de retrait du joueur.',
    },
};

const DEFAULT_VALUES = {
    playerName: 'Participant inconnu',
};

@Component({
    selector: 'app-waiting-room-player-list',
    imports: [CommonModule, WaitingRoomPlayerCardComponent],
    templateUrl: './waiting-room-player-list.component.html',
    styleUrl: './waiting-room-player-list.component.scss',
})
export class WaitingRoomPlayerListComponent {
    readonly players: Signal<CompleteLobbyParticipant[]>;
    readonly isHost: Signal<boolean>;
    readonly currentPlayerId: Signal<string | null>;
    readonly hostId: Signal<string | null>;

    private readonly waitingRoomService = inject(WaitingRoomStateManagerService);
    private readonly notificationService = inject(NotificationService);
    private readonly waitingRoomSocketService = inject(WaitingRoomSocketService);

    constructor() {
        this.players = this.waitingRoomService.players;
        this.isHost = this.waitingRoomService.isHost;
        this.currentPlayerId = this.waitingRoomService.currentPlayerId;
        this.hostId = this.waitingRoomService.hostId;
    }

    isMe(player: CompleteLobbyParticipant): boolean {
        return player.id === this.currentPlayerId();
    }

    handleRemovePlayer(playerId: string): void {
        if (!this.isHost()) return;

        const roomId = this.waitingRoomService.roomId();
        if (!roomId) {
            this.showServerErrorNotification();
            return;
        }

        const playerName = this.findPlayerNameById(playerId);

        try {
            const request: LeaveRoomRequestDto = {
                roomId,
                playerId,
            };

            this.waitingRoomSocketService.leaveRoom(request);
            this.showSuccessNotification(playerName);
        } catch (error) {
            this.showErrorNotification(playerName);
        }
    }

    private showSuccessNotification(playerName: string): void {
        this.notificationService.showNotification({
            type: NotificationType.Success,
            title: NOTIFICATION_TEXTS.success.title,
            message: NOTIFICATION_TEXTS.success.message(playerName),
            dismissable: true,
        });
    }

    private showErrorNotification(playerName: string): void {
        this.notificationService.showNotification({
            type: NotificationType.Error,
            title: NOTIFICATION_TEXTS.error.title,
            message: NOTIFICATION_TEXTS.error.removalFailed(playerName),
            dismissable: true,
        });
    }

    private showServerErrorNotification(): void {
        this.notificationService.showNotification({
            type: NotificationType.Error,
            title: NOTIFICATION_TEXTS.serverError.title,
            message: NOTIFICATION_TEXTS.serverError.message,
            dismissable: true,
        });
    }

    private findPlayerNameById(playerId: string): string {
        const player = this.players().find((p) => p.id === playerId);
        if (!player || !isCompleteParticipant(player)) {
            return DEFAULT_VALUES.playerName;
        }
        return player.name;
    }
}
