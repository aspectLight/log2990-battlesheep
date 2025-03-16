import { RoomLockChangedPayload } from '@app/modules/live-session/events/event-payloads';
import { RoomEventType } from '@app/modules/live-session/events/event-types';
import { countCompletedParticipants, isCompleteParticipant } from '@app/modules/live-session/guards/participant-completion.guard';
import { CharacterCreationParams } from '@app/modules/live-session/interfaces/character.interface';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { Avatar } from '@common/enums/avatar.enum';
import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AvatarManagerService } from './avatar-manager.service';
import { NameManagerService } from './name-manager.service';
import { SessionFactoryService } from './session-factory.service';
import { SessionRegistryService } from './session-registry.service';

@Injectable()
export class WaitingRoomService {
    private readonly logger = new Logger(WaitingRoomService.name);

    constructor(
        private readonly avatarManager: AvatarManagerService,
        private readonly nameManager: NameManagerService,
        private readonly sessionRegistry: SessionRegistryService,
        private readonly sessionFactory: SessionFactoryService,
        private readonly eventEmitter: EventEmitter2,
    ) {}

    async createLobby(params: LobbyCreationParams): Promise<GameLobby | null> {
        try {
            const hostId = params.participant.id;
            this.logger.log(`Creating lobby for host ${hostId}`);

            const lobby = await this.sessionFactory.createLobby(params);
            const channelId = lobby.channelId;

            this.logger.log(`Registering lobby ${channelId} in session registry`);
            this.sessionRegistry.registerSession(channelId, lobby);

            if (!this.avatarManager.isAvatarAvailable(channelId, params.participant.avatar)) {
                this.logger.warn(`Avatar ${params.participant.avatar} is already in use in room ${channelId}`);
                return null;
            }

            this.avatarManager.claimAvatar(channelId, params.participant.avatar);

            this.nameManager.reserveName(channelId, params.participant.name);

            this.logger.log(`Created lobby ${channelId} for host ${hostId}`);
            return lobby;
        } catch (error) {
            this.logger.error(`Failed to create lobby: ${error instanceof Error ? error.message : String(error)}`);
            return null;
        }
    }

    addPlayer(channelId: string, participant: BasicLobbyParticipant): boolean {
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
                this.emitRoomLockChanged(channelId, true);
            }
        }

        this.logger.log(`Added player ${participant.id} to lobby ${channelId}`);
        return true;
    }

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

        const wasAtMaxCapacity = countCompletedParticipants(lobby.players) >= lobby.maxPlayers;
        const previousLockState = !!lobby.isLocked;

        lobby.players.splice(playerIndex, 1);

        if (wasAtMaxCapacity && countCompletedParticipants(lobby.players) < lobby.maxPlayers && lobby.isLocked) {
            lobby.isLocked = false;
            this.logger.log(`Auto-unlocking lobby ${channelId}: no longer at maximum completed players`);

            if (previousLockState) {
                this.emitRoomLockChanged(channelId, false);
            }
        }

        this.logger.log(`Removed player ${participant.id} from lobby ${channelId}`);

        if (lobby.players.length === 0) {
            this.sessionRegistry.deleteSession(channelId);
            this.logger.log(`Deleted empty lobby ${channelId}`);
        }

        return true;
    }

    getPlayerLobby(participant: BasicLobbyParticipant): GameLobby | null {
        return this.findPlayerLobby(participant.id);
    }

    getAvailableAvatars(channelId: string): Avatar[] {
        return this.avatarManager.getAvailableAvatars(channelId);
    }

    lockLobby(roomId: string): boolean {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) return false;

        const previousLockState = !!lobby.isLocked;
        lobby.isLocked = true;
        this.logger.log(`Locked lobby ${roomId}`);

        if (!previousLockState) {
            this.emitRoomLockChanged(roomId, true);
        }

        return true;
    }

    unlockLobby(roomId: string): boolean {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) return false;

        const completedPlayersCount = countCompletedParticipants(lobby.players);
        if (completedPlayersCount >= lobby.maxPlayers) {
            this.logger.log(`Cannot unlock lobby ${roomId}: already at max completed players (${completedPlayersCount}/${lobby.maxPlayers})`);
            return false;
        }

        const previousLockState = !!lobby.isLocked;
        lobby.isLocked = false;
        this.logger.log(`Unlocked lobby ${roomId}`);

        if (previousLockState) {
            this.emitRoomLockChanged(roomId, false);
        }

        return true;
    }

    isLobbyLocked(roomId: string): boolean {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) return false;

        return !!lobby.isLocked;
    }

    private emitRoomLockChanged(roomId: string, isLocked: boolean): void {
        const payload: RoomLockChangedPayload = {
            type: RoomEventType.RoomLockChanged,
            channelId: roomId,
            isLocked,
        };

        this.eventEmitter.emit(RoomEventType.RoomLockChanged, payload);
        this.logger.log(`Emitted ${RoomEventType.RoomLockChanged} event for room ${roomId}, locked=${isLocked}`);
    }

    private findPlayerLobby(playerId: string): GameLobby | null {
        const allLobbies = this.sessionRegistry.getAllSessions();
        return allLobbies.find((lobby) => lobby.players.some((player) => player.id === playerId)) || null;
    }
}
