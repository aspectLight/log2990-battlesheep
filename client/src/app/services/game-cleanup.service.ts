import { Injectable, inject } from '@angular/core';
import { CharacterCreationService } from './character-creation/character-creation.service';
import { GameBoardService } from './game-board.service';
import { GameInitializationSocketService } from './game-initialization-socket.service';
import { GameMetadataService } from './game-metadata.service';
import { JoinSessionService } from './join-session.service';
import { LobbyFacadeService } from './lobby-facade.service';
import { LobbyStateService } from './lobby-state.service';
import { SocketClientService } from './socket-client.service';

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

        this.gameMetadataService.reset();
        this.lobbyFacadeService.cleanup();
        this.characterCreationService.cleanup();
        this.joinSessionService.clearErrorMessage();

        this.gameInitSocketService.reset();
        this.gameBoardService.reset();

        if (!this.socketClientService.isSocketAlive() && isSocketConnected) {
            this.socketClientService.connect();
        }

        if (socketId) {
            this.lobbyStateService.updateCurrentPlayerId(socketId);
        }
    }
}
