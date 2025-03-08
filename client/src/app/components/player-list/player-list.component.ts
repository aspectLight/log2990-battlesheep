import { CommonModule } from '@angular/common';
import { Component, Signal, inject } from '@angular/core';
import { PlayerCardComponent } from '@app/components/player-card/player-card.component';
import { WaitingRoomPlayer, WaitingRoomService } from '@app/services/waiting-room/waiting-room.service';

@Component({
    selector: 'app-player-list',
    imports: [CommonModule, PlayerCardComponent],
    template: `
        <div class="player-list-container">
            <h2 class="player-list-title">Players</h2>

            @if (players().length === 0) {
            <div class="no-players-message">
                <p>Waiting for players to join...</p>
            </div>
            } @else {
            <div class="player-grid">
                @for (player of players(); track player.id) {
                <app-player-card
                    [playerData]="player"
                    [hostId]="hostId()"
                    [isMe]="isCurrentPlayer(player)"
                    [isAdmin]="isHost()"
                    (removePlayer)="handleRemovePlayer($event)"
                />
                }
            </div>
            }
        </div>
    `,
    styles: [
        `
            .player-list-container {
                padding: 16px;
                max-width: 800px;
                margin: 0 auto;
            }

            .player-list-title {
                margin-bottom: 16px;
                font-size: 24px;
                color: #333;
                text-align: center;
            }

            .no-players-message {
                text-align: center;
                padding: 32px;
                background-color: #f5f5f5;
                border-radius: 8px;
                color: #666;
            }

            .player-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
                gap: 16px;
                justify-content: center;
            }

            @media (max-width: 500px) {
                .player-grid {
                    grid-template-columns: 1fr;
                }
            }
        `,
    ],
})
export class PlayerListComponent {
    readonly players: Signal<WaitingRoomPlayer[]>;
    readonly isHost: Signal<boolean>;
    readonly currentPlayerId: Signal<string | null>;
    readonly hostId: Signal<string | null>;

    private readonly waitingRoomService: WaitingRoomService;

    constructor() {
        const waitingRoomService = inject(WaitingRoomService);

        this.players = waitingRoomService.players;
        this.isHost = waitingRoomService.isHost;
        this.currentPlayerId = waitingRoomService.currentPlayerId;
        this.hostId = waitingRoomService.hostId;

        this.waitingRoomService = waitingRoomService;
    }

    isCurrentPlayer(player: WaitingRoomPlayer): boolean {
        return this.waitingRoomService.isCurrentPlayer(player);
    }

    handleRemovePlayer(playerId: string): void {
        if (this.isHost()) {
            this.waitingRoomService.removePlayer(playerId).subscribe((success) => {
                if (success) {
                    // eslint-disable-next-line no-console
                    console.log(`Player ${playerId} was successfully removed`);
                } else {
                    // eslint-disable-next-line no-console
                    console.error(`Failed to remove player ${playerId}`);
                }
            });
        }
    }
}
