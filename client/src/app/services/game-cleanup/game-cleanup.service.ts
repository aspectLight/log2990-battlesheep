import { Injectable, inject } from '@angular/core';
import { CharacterCreationService } from '@app/services/character-creation/character-creation.service';
import { GameBoardService } from '@app/services/game-board/game-board.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { JoinSessionService } from '@app/services/join-session/join-session.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
@Injectable({
    providedIn: 'root',
})
export class GameCleanupService {
    private readonly gameMetadataService = inject(GameMetadataService);
    private readonly lobbyFacadeService = inject(LobbyFacadeService);
    private readonly characterCreationService = inject(CharacterCreationService);
    private readonly joinSessionService = inject(JoinSessionService);
    private readonly socketClientService = inject(SocketClientService);
    private readonly lobbyStateService = inject(LobbyStateService);
    private readonly gameInitSocketService = inject(GameInitializationSocketService);
    private readonly gameBoardService = inject(GameBoardService);

    cleanupGameState(): void {
        const socketId = this.socketClientService.getSocketId();
        const isSocketConnected = this.socketClientService.isSocketAlive();

        this.resetGameServices();
        this.resetConnectionServices();
        this.handleSocketReconnection(isSocketConnected);
        this.updatePlayerId(socketId);
    }

    private resetGameServices(): void {
        this.gameMetadataService.reset();
        this.lobbyFacadeService.cleanup();
        this.characterCreationService.cleanup();
        this.joinSessionService.clearErrorMessage();
    }

    private resetConnectionServices(): void {
        this.gameInitSocketService.reset();
        this.gameBoardService.reset();
    }

    private handleSocketReconnection(wasSocketConnected: boolean): void {
        if (!this.socketClientService.isSocketAlive() && wasSocketConnected) {
            this.socketClientService.connect();
        }
    }

    private updatePlayerId(socketId: string | undefined): void {
        if (socketId) {
            this.lobbyStateService.updateCurrentPlayerId(socketId);
        }
    }
}
