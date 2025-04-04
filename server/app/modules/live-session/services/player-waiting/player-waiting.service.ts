import { countCompletedParticipants, isCompleteParticipant } from '@app/modules/live-session/guards/participant-completion.guard';
import { CharacterCreationParams } from '@app/modules/live-session/interfaces/character.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager/avatar-manager.service';
import { LobbyManagementService } from '@app/modules/live-session/services/lobby-management/lobby-management.service';
import { NameManagerService } from '@app/modules/live-session/services/name-manager/name-manager.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PlayerWaitingService {
    constructor(
        private readonly avatarManager: AvatarManagerService,
        private readonly nameManager: NameManagerService,
        private readonly sessionRegistry: SessionRegistryService,
        private readonly lobbyManagement: LobbyManagementService,
    ) {}

    addPlayer(channelId: string, participant: BasicLobbyParticipant): boolean {
        const result = tryCatchSync(() => this.executeAddPlayer(channelId, participant));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    completeCharacterCreation(params: CharacterCreationParams): boolean {
        const result = tryCatchSync(() => this.executeCompleteCharacterCreation(params));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    removePlayer(participant: BasicLobbyParticipant): boolean {
        const result = tryCatchSync(() => this.executeRemovePlayer(participant));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    getPlayerLobby(participant: BasicLobbyParticipant): GameLobby | null {
        return this.findPlayerLobby(participant.id);
    }

    findPlayerLobby(playerId: string): GameLobby | null {
        const allLobbies = this.sessionRegistry.getAllSessions();
        return allLobbies.find((lobby) => lobby.players.some((player) => player.id === playerId)) || null;
    }

    private executeAddPlayer(channelId: string, participant: BasicLobbyParticipant): boolean {
        const validationResult = this.validateAddPlayer(channelId, participant);
        if (!validationResult) {
            return false;
        }

        return this.performAddPlayer(channelId, participant);
    }

    private validateAddPlayer(channelId: string, participant: BasicLobbyParticipant): boolean {
        const lobby = this.sessionRegistry.getSession(channelId);
        if (!lobby) {
            return false;
        }

        const completedPlayersCount = countCompletedParticipants(lobby.players);
        if (completedPlayersCount >= lobby.maxPlayers) {
            return false;
        }

        if (lobby.isLocked && participant.id !== lobby.hostId) {
            return false;
        }

        if (lobby.players.some((p) => p.id === participant.id)) {
            return true;
        }

        const existingLobby = this.findPlayerLobby(participant.id);
        if (existingLobby && existingLobby.channelId !== channelId) {
            return false;
        }

        return true;
    }

    private performAddPlayer(channelId: string, participant: BasicLobbyParticipant): boolean {
        const lobby = this.sessionRegistry.getSession(channelId);
        if (!lobby) {
            return false;
        }

        if (lobby.players.some((p) => p.id === participant.id)) {
            return true;
        }

        lobby.players.push(participant);

        if (isCompleteParticipant(participant) && countCompletedParticipants(lobby.players) >= lobby.maxPlayers) {
            const previousLockState = !!lobby.isLocked;
            lobby.isLocked = true;

            if (!previousLockState) {
                this.lobbyManagement.emitRoomLockChanged(channelId, true);
            }
        }

        return true;
    }

    private executeCompleteCharacterCreation(params: CharacterCreationParams): boolean {
        const validationResult = this.validateCharacterCreation(params);
        if (!validationResult) {
            return false;
        }

        return this.performCharacterCreation(params, validationResult);
    }

    private validateCharacterCreation(params: CharacterCreationParams): GameLobby | false {
        const lobby = this.findPlayerLobby(params.playerId);
        if (!lobby) {
            return false;
        }

        const playerIndex = lobby.players.findIndex((p) => p.id === params.playerId);
        if (playerIndex === -1) {
            return false;
        }

        const player = lobby.players[playerIndex];
        if (isCompleteParticipant(player)) {
            return false;
        }

        return lobby;
    }

    private performCharacterCreation(params: CharacterCreationParams, lobby: GameLobby): boolean {
        const channelId = lobby.channelId;
        const playerIndex = lobby.players.findIndex((p) => p.id === params.playerId);
        const player = lobby.players[playerIndex];

        const uniqueName = this.nameManager.suggestUniqueName(channelId, params.name);

        const nameReserved = this.nameManager.reserveName(channelId, uniqueName);
        if (!nameReserved) {
            this.avatarManager.releaseAvatar(channelId, params.avatar);
            return false;
        }

        const completePlayer: CompleteLobbyParticipant = {
            id: player.id,
            name: uniqueName,
            avatar: params.avatar,
            attributeModifier: params.attributeModifier,
            attributes: params.attributes,
        };

        lobby.players[playerIndex] = completePlayer;

        return true;
    }

    private executeRemovePlayer(participant: BasicLobbyParticipant): boolean {
        const validationResult = this.validateRemovePlayer(participant);
        if (!validationResult) {
            return false;
        }

        const [lobby, playerIndex] = validationResult;
        const isHost = participant.id === lobby.hostId;

        if (isHost) {
            return this.handleHostRemoval(lobby);
        } else {
            return this.handlePlayerRemoval(lobby, playerIndex);
        }
    }

    private validateRemovePlayer(participant: BasicLobbyParticipant): [GameLobby, number] | false {
        const lobby = this.findPlayerLobby(participant.id);
        if (!lobby) {
            return false;
        }

        const playerIndex = lobby.players.findIndex((p) => p.id === participant.id);
        if (playerIndex === -1) {
            return false;
        }

        return [lobby, playerIndex];
    }

    private handleHostRemoval(lobby: GameLobby): boolean {
        const channelId = lobby.channelId;

        for (const player of lobby.players) {
            if (isCompleteParticipant(player)) {
                this.avatarManager.releaseAvatar(channelId, player.avatar);
                this.nameManager.releaseName(channelId, player.name);
            }
        }

        this.sessionRegistry.deleteSession(channelId);
        return true;
    }

    private handlePlayerRemoval(lobby: GameLobby, playerIndex: number): boolean {
        const channelId = lobby.channelId;
        const playerToRemove = lobby.players[playerIndex];

        if (isCompleteParticipant(playerToRemove)) {
            this.avatarManager.releaseAvatar(channelId, playerToRemove.avatar);
            this.nameManager.releaseName(channelId, playerToRemove.name);
        }

        const wasAtMaxCapacity = countCompletedParticipants(lobby.players) >= lobby.maxPlayers;
        const previousLockState = !!lobby.isLocked;

        lobby.players.splice(playerIndex, 1);

        if (wasAtMaxCapacity && countCompletedParticipants(lobby.players) < lobby.maxPlayers && lobby.isLocked) {
            lobby.isLocked = false;

            if (previousLockState) {
                this.lobbyManagement.emitRoomLockChanged(channelId, false);
            }
        }

        if (lobby.players.length === 0) {
            this.sessionRegistry.deleteSession(channelId);
        }

        return true;
    }
}
