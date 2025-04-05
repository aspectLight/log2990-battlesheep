import { CommonModule } from '@angular/common';
import { Component, Signal, inject } from '@angular/core';
import { WaitingRoomPlayerCardComponent } from '@app/components/waiting-room-player-card/waiting-room-player-card.component';
import { PLAYER_LABELS } from '@app/constants/game-ui.constants';
import { PLAYER_NOTIFICATIONS } from '@app/constants/notification.constants';
import { isCompleteParticipant } from '@app/guards/participant.guard';
import { CompleteLobbyParticipant } from '@app/interfaces/player.interface';
import { NotificationMessage } from '@app/interfaces/session.interface';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { firstValueFrom } from 'rxjs';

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

    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly notificationService = inject(NotificationService);

    constructor() {
        this.players = this.lobbyFacade.players;
        this.isHost = this.lobbyFacade.isHost;
        this.currentPlayerId = this.lobbyFacade.currentPlayerId;
        this.hostId = this.lobbyFacade.hostId;
    }

    isMe(player: CompleteLobbyParticipant): boolean {
        return player.id === this.currentPlayerId();
    }

    async handleRemovePlayer(playerId: string): Promise<void> {
        if (!this.isHost()) return;

        const roomId = this.lobbyFacade.roomId();
        if (!roomId) {
            this.showNotification(PLAYER_NOTIFICATIONS.serverError());
            return;
        }

        const playerName = this.findPlayerNameById(playerId);

        this.notificationService.showConfirmation(PLAYER_NOTIFICATIONS.confirmRemoval(playerName), async () => {
            try {
                await firstValueFrom(this.lobbyFacade.kickPlayer(playerId));
            } catch (error) {
                this.showNotification(PLAYER_NOTIFICATIONS.removalError(playerName));
            }
        });
    }

    private showNotification(config: NotificationMessage): void {
        this.notificationService.showNotification(config);
    }

    private findPlayerNameById(playerId: string): string {
        const player = this.players().find((p) => p.id === playerId);
        if (!player || !isCompleteParticipant(player)) {
            return PLAYER_LABELS.unknownPlayer;
        }
        return player.name;
    }
}
