import { CharacterCreationParams } from '@app/modules/live-session/models/character';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { BasicLobbyParticipant, CompleteLobbyParticipant, isCompleteParticipant } from '@app/modules/live-session/models/participants';
import { Avatar } from '@common/enums/avatar.enum';
import { Injectable, Logger } from '@nestjs/common';
import { AvatarManagerService } from './avatar-manager.service';
import { NameManagerService } from './name-manager.service';
import { SessionFactoryService } from './session-factory.service';
import { SessionRegistryService } from './session-registry.service';

/**
 * Service dedicated to waiting room management
 */
@Injectable()
export class WaitingRoomService {
    private readonly logger = new Logger(WaitingRoomService.name);

    constructor(
        private readonly avatarManager: AvatarManagerService,
        private readonly nameManager: NameManagerService,
        private readonly sessionRegistry: SessionRegistryService,
        private readonly sessionFactory: SessionFactoryService,
    ) {}

    /**
     * Create a new game lobby
     * @param params Lobby creation parameters with a complete participant
     * @returns The created lobby or null if creation failed
     */
    async createLobby(params: LobbyCreationParams): Promise<GameLobby | null> {
        try {
            const hostId = params.participant.id;
            this.logger.log(`Creating lobby for host ${hostId}`);

            // Create the lobby first to get the channel ID
            const lobby = await this.sessionFactory.createLobby(params);
            const channelId = lobby.channelId;

            // Register the session FIRST before reserving resources
            this.logger.log(`Registering lobby ${channelId} in session registry`);
            this.sessionRegistry.registerSession(channelId, lobby);

            // Now that the session is registered, we can reserve resources
            if (!this.avatarManager.isAvatarAvailable(channelId, params.participant.avatar)) {
                this.logger.warn(`Avatar ${params.participant.avatar} is already in use in room ${channelId}`);
                return null;
            }

            this.avatarManager.claimAvatar(channelId, params.participant.avatar);

            // This will now succeed since the session is registered
            this.nameManager.reserveName(channelId, params.participant.name);

            this.logger.log(`Created lobby ${channelId} for host ${hostId}`);
            return lobby;
        } catch (error) {
            this.logger.error(`Failed to create lobby: ${error instanceof Error ? error.message : String(error)}`);
            return null;
        }
    }

    /**
     * Add a player to a game lobby (initial join, no character details yet)
     * @param channelId The ID of the lobby to add the player to
     * @param participant The basic participant to add
     * @returns True if the player was added successfully, false otherwise
     */
    addPlayer(channelId: string, participant: BasicLobbyParticipant): boolean {
        const lobby = this.sessionRegistry.getSession(channelId);
        if (!lobby) {
            this.logger.warn(`Cannot add player to ${channelId}: lobby not found`);
            return false;
        }

        if (lobby.players.length >= lobby.maxPlayers) {
            this.logger.warn(`Cannot add player to ${channelId}: lobby is full`);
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

        this.logger.log(`Added player ${participant.id} to lobby ${channelId}`);
        return true;
    }

    /**
     * Complete character creation for a player
     * @param params The character creation parameters
     * @returns True if character creation was completed successfully, false otherwise
     */
    completeCharacterCreation(params: CharacterCreationParams): boolean {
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

        if (!this.avatarManager.isAvatarAvailable(channelId, params.avatar)) {
            this.logger.warn(`Avatar ${params.avatar} already in use in lobby ${channelId}`);
            return false;
        }

        const uniqueName = this.nameManager.suggestUniqueName(channelId, params.name);

        const avatarClaimed = this.avatarManager.claimAvatar(channelId, params.avatar);
        if (!avatarClaimed) {
            this.logger.warn(`Failed to claim avatar ${params.avatar} for player ${params.playerId}`);
            return false;
        }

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

    /**
     * Remove a player from a lobby
     * @param participant The participant to remove
     * @returns True if the player was successfully removed, false otherwise
     */
    removePlayer(participant: BasicLobbyParticipant): boolean {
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

        lobby.players.splice(playerIndex, 1);

        this.logger.log(`Removed player ${participant.id} from lobby ${channelId}`);

        if (lobby.players.length === 0) {
            this.sessionRegistry.deleteSession(channelId);
            this.logger.log(`Deleted empty lobby ${channelId}`);
        }

        return true;
    }

    /**
     * Get the lobby a player is in
     * @param participant The participant to look up
     * @returns The GameLobby object if the player is in a lobby, or null if not found
     */
    getPlayerLobby(participant: BasicLobbyParticipant): GameLobby | null {
        return this.findPlayerLobby(participant.id);
    }

    /**
     * Get all available avatars for a lobby
     * @param channelId The ID of the lobby
     * @returns An array of available avatars
     */
    getAvailableAvatars(channelId: string): Avatar[] {
        return this.avatarManager.getAvailableAvatars(channelId);
    }

    /**
     * Find a player's lobby by searching through all registered sessions
     * @param playerId The ID of the player to find
     * @returns The player's lobby or null if not found
     */
    private findPlayerLobby(playerId: string): GameLobby | null {
        const allLobbies = this.sessionRegistry.getAllSessions();
        return allLobbies.find((lobby) => lobby.players.some((player) => player.id === playerId)) || null;
    }
}
