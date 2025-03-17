import { Injectable, inject } from '@angular/core';
import { CharacterCreationService } from './character-creation.service';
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

    cleanupGameState(): void {
        const socketId = this.socketClientService.getSocketId();

        this.gameMetadataService.reset();
        this.lobbyFacadeService.cleanup();
        this.characterCreationService.cleanup();
        this.joinSessionService.clearErrorMessage();

        if (socketId) {
            this.lobbyStateService.updateCurrentPlayerId(socketId);
        }
    }
}
