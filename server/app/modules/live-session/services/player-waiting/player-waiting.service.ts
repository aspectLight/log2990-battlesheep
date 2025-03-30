import { countCompletedParticipants, isCompleteParticipant } from '@app/modules/live-session/guards/participant-completion.guard';
import { CharacterCreationParams } from '@app/modules/live-session/interfaces/character.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby';
import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager/avatar-manager.service';
import { LobbyManagementService } from '@app/modules/live-session/services/lobby-management/lobby-management.service';
import { NameManagerService } from '@app/modules/live-session/services/name-manager/name-manager.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class PlayerWaitingService {
    private readonly logger = new Logger(PlayerWaitingService.name);

    constructor(
        private readonly avatarManager: AvatarManagerService,
        private readonly nameManager: NameManagerService,
        private readonly sessionRegistry: SessionRegistryService,
        private readonly lobbyManagement: LobbyManagementService,
    ) {}

    addPlayer(channelId: string, participant: BasicLobbyParticipant): boolean {
        const result = tryCatchSync(() => this.executeAddPlayer(channelId, participant));

        if (result.error) {
            this.logger.error(`Failed to add player ${participant.id} to lobby ${channelId}: ${result.error.message}`);
            return false;
        }

        return result.data;
    }

    completeCharacterCreation(params: CharacterCreationParams): boolean {
        const result = tryCatchSync(() => this.executeCompleteCharacterCreation(params));

        if (result.error) {
            this.logger.error(`Failed to complete character creation for player ${params.playerId}: ${result.error.message}`);
            return false;
        }

        return result.data;
    }

    removePlayer(participant: BasicLobbyParticipant): boolean {
        const result = tryCatchSync(() => this.executeRemovePlayer(participant));

        if (result.error) {
            this.logger.error(`Failed to remove player ${participant.id}: ${result.error.message}`);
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
        const lobby = this.sessionRegistry.getSession(channelId);
        if (!lobby) {
            this.logger.warn(`Cannot add player to ${channelId}: lobby not found`);
            return false;
        }

        const completedPlayersCount = countCompletedParticipants(lobby.players);
        if (completedPlayersCount >= lobby.maxPlayers) {
            this.logger.warn(`Cannot add player to ${channelId}: lobby has maximum completed players (${completedPlayersCount}/${lobby.maxPlayers})`);
            return false;
        }

        if (lobby.isLocked && participant.id !== lobby.hostId) {
            this.logger.warn(`Cannot add player to ${channelId}: lobby is locked`);
            return false;
        }

        if (lobby.players.some((p) => p.id === participant.id)) {
            this.logger.log(`Player ${participant.id} is already in lobby ${channelId}`);
            return true;
        }

        const existingLobby = this.findPlayerLobby(participant.id);
        if (existingLobby && existingLobby.channelId !== channelId) {
            this.logger.warn(`Player ${participant.id} is already in lobby ${existingLobby.channelId}`);
            return false;
        }

        lobby.players.push(participant);

        if (isCompleteParticipant(participant) && countCompletedParticipants(lobby.players) >= lobby.maxPlayers) {
            const previousLockState = !!lobby.isLocked;
            lobby.isLocked = true;
            this.logger.log(
                `Auto-locking lobby ${channelId}: max completed players (${countCompletedParticipants(lobby.players)}/${lobby.maxPlayers})`,
            );

            if (!previousLockState) {
                this.lobbyManagement.emitRoomLockChanged(channelId, true);
            }
        }

        this.logger.log(`Added player ${participant.id} to lobby ${channelId}`);
        return true;
    }

    private executeCompleteCharacterCreation(params: CharacterCreationParams): boolean {
        const lobby = this.findPlayerLobby(params.playerId);
        if (!lobby) {
            this.logger.warn(`Cannot complete character creation: player ${params.playerId} not in any lobby`);
            return false;
        }

        const channelId = lobby.channelId;

        const playerIndex = lobby.players.findIndex((p) => p.id === params.playerId);
        if (playerIndex === -1) {
            this.logger.warn(`Cannot complete character creation: player ${params.playerId} not found in lobby ${channelId}`);
            return false;
        }

        const player = lobby.players[playerIndex];

        if (isCompleteParticipant(player)) {
            this.logger.warn(`Character creation already completed for player ${params.playerId}`);
            return false;
        }

        const uniqueName = this.nameManager.suggestUniqueName(channelId, params.name);

        const nameReserved = this.nameManager.reserveName(channelId, uniqueName);
        if (!nameReserved) {
            this.avatarManager.releaseAvatar(channelId, params.avatar);
            this.logger.warn(`Failed to reserve name ${uniqueName} for player ${params.playerId}`);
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

        this.logger.log(`Completed character creation for player ${params.playerId} in lobby ${channelId}`);
        return true;
    }

    private executeRemovePlayer(participant: BasicLobbyParticipant): boolean {
        const lobby = this.findPlayerLobby(participant.id);
        if (!lobby) {
            this.logger.warn(`Cannot remove player ${participant.id}: not in any lobby`);
            return false;
        }

        const channelId = lobby.channelId;

        const playerIndex = lobby.players.findIndex((p) => p.id === participant.id);
        if (playerIndex === -1) {
            this.logger.warn(`Cannot remove player ${participant.id}: not found in lobby ${channelId}`);
            return false;
        }

        const isHost = participant.id === lobby.hostId;

        if (isHost) {
            this.logger.log(`Host ${participant.id} is leaving lobby ${channelId}, disbanding the lobby`);

            for (const player of lobby.players) {
                if (isCompleteParticipant(player)) {
                    this.avatarManager.releaseAvatar(channelId, player.avatar);
                    this.nameManager.releaseName(channelId, player.name);
                    this.logger.log(`Released resources for player ${player.id} in disbanded lobby ${channelId}`);
                }
            }

            this.sessionRegistry.deleteSession(channelId);
            this.logger.log(`Deleted lobby ${channelId} because host left`);
            return true;
        }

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
            this.logger.log(`Auto-unlocking lobby ${channelId}: no longer at maximum completed players`);

            if (previousLockState) {
                this.lobbyManagement.emitRoomLockChanged(channelId, false);
            }
        }

        this.logger.log(`Removed player ${participant.id} from lobby ${channelId}`);

        if (lobby.players.length === 0) {
            this.sessionRegistry.deleteSession(channelId);
            this.logger.log(`Deleted empty lobby ${channelId}`);
        }

        return true;
    }
}
