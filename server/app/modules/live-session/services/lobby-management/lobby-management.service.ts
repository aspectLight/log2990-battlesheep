import { RoomEventType } from '@app/modules/live-session/events/event-types';
import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { AvatarManagerService } from '@app/modules/live-session/services/avatar-manager/avatar-manager.service';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { NameManagerService } from '@app/modules/live-session/services/name-manager/name-manager.service';
import { SessionFactoryService } from '@app/modules/live-session/services/session-factory/session-factory.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { tryCatch, tryCatchSync } from '@app/modules/live-session/utils/async-utils';
import { Avatar } from '@common/enums/avatar.enum';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class LobbyManagementService {
    private readonly logger = new Logger(LobbyManagementService.name);

    constructor(
        private readonly avatarManager: AvatarManagerService,
        private readonly nameManager: NameManagerService,
        private readonly sessionRegistry: SessionRegistryService,
        private readonly sessionFactory: SessionFactoryService,
        private readonly eventBus: EventBusService,
    ) {}

    async createLobby(params: LobbyCreationParams): Promise<GameLobby | null> {
        const result = await tryCatch(this.executeCreateLobby(params));

        if (result.error) {
            this.logger.error(`Failed to create lobby: ${result.error.message}`);
            return null;
        }

        return result.data;
    }

    getAvailableAvatars(channelId: string): Avatar[] {
        return this.avatarManager.getAvailableAvatars(channelId);
    }

    lockLobby(roomId: string): boolean {
        const result = tryCatchSync(() => this.executeLockLobby(roomId));

        if (result.error) {
            this.logger.error(`Failed to lock lobby ${roomId}: ${result.error.message}`);
            return false;
        }

        return result.data;
    }

    unlockLobby(roomId: string): boolean {
        const result = tryCatchSync(() => this.executeUnlockLobby(roomId));

        if (result.error) {
            this.logger.error(`Failed to unlock lobby ${roomId}: ${result.error.message}`);
            return false;
        }

        return result.data;
    }

    isLobbyLocked(roomId: string): boolean {
        const result = tryCatchSync(() => this.executeIsLobbyLocked(roomId));

        if (result.error) {
            this.logger.error(`Failed to check if lobby ${roomId} is locked: ${result.error.message}`);
            return false;
        }

        return result.data;
    }

    emitRoomLockChanged(roomId: string, isLocked: boolean): void {
        this.eventBus.emit(RoomEventType.RoomLockChanged, {
            channelId: roomId,
            isLocked,
        });

        this.logger.log(`Emitted ${RoomEventType.RoomLockChanged} event for room ${roomId}, locked=${isLocked}`);
    }

    private async executeCreateLobby(params: LobbyCreationParams): Promise<GameLobby | null> {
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
    }

    private executeLockLobby(roomId: string): boolean {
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

    private executeUnlockLobby(roomId: string): boolean {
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

    private executeIsLobbyLocked(roomId: string): boolean {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) return false;

        return !!lobby.isLocked;
    }
}
