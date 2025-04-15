import { CharacterCreationParams } from '@app/modules/live-session/interfaces/player.interfaces';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby.model';
import { BasicLobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { LobbyManagementService } from '@app/modules/live-session/services/lobby-management/lobby-management.service';
import { PlayerWaitingService } from '@app/modules/live-session/services/player-waiting/player-waiting.service';
import { Avatar } from '@common/enums/avatar.enum';
import { Injectable } from '@nestjs/common';

@Injectable()
export class WaitingRoomService {
    constructor(
        private readonly lobbyManagement: LobbyManagementService,
        private readonly playerWaiting: PlayerWaitingService,
    ) {}

    async createLobby(params: LobbyCreationParams): Promise<GameLobby | null> {
        return this.lobbyManagement.createLobby(params);
    }

    addPlayer(channelId: string, participant: BasicLobbyParticipant): boolean {
        return this.playerWaiting.addPlayer(channelId, participant);
    }

    completeCharacterCreation(params: CharacterCreationParams): boolean {
        return this.playerWaiting.completeCharacterCreation(params);
    }

    removePlayer(participant: BasicLobbyParticipant): boolean {
        return this.playerWaiting.removePlayer(participant);
    }

    getPlayerLobby(participant: BasicLobbyParticipant): GameLobby | null {
        return this.playerWaiting.getPlayerLobby(participant);
    }

    getAvailableAvatars(channelId: string): Avatar[] {
        return this.lobbyManagement.getAvailableAvatars(channelId);
    }

    lockLobby(roomId: string): boolean {
        return this.lobbyManagement.lockLobby(roomId);
    }

    unlockLobby(roomId: string): boolean {
        return this.lobbyManagement.unlockLobby(roomId);
    }

    isLobbyLocked(roomId: string): boolean {
        return this.lobbyManagement.isLobbyLocked(roomId);
    }
}
