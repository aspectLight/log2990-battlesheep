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
import { Injectable } from '@nestjs/common';

@Injectable()
export class LobbyManagementService {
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
            return false;
        }

        return result.data;
    }

    unlockLobby(roomId: string): boolean {
        const result = tryCatchSync(() => this.executeUnlockLobby(roomId));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    isLobbyLocked(roomId: string): boolean {
        const result = tryCatchSync(() => this.executeIsLobbyLocked(roomId));

        if (result.error) {
            return false;
        }

        return result.data;
    }

    emitRoomLockChanged(roomId: string, isLocked: boolean): void {
        this.eventBus.emit(RoomEventType.RoomLockChanged, {
            channelId: roomId,
            isLocked,
        });
    }

    private async executeCreateLobby(params: LobbyCreationParams): Promise<GameLobby | null> {
        const lobby = await this.sessionFactory.createLobby(params);
        const channelId = lobby.channelId;

        this.sessionRegistry.registerSession(channelId, lobby);

        if (!this.avatarManager.isAvatarAvailable(channelId, params.participant.avatar)) {
            return null;
        }

        this.avatarManager.claimAvatar(channelId, params.participant.avatar);

        this.nameManager.reserveName(channelId, params.participant.name);

        return lobby;
    }

    private executeLockLobby(roomId: string): boolean {
        const lobby = this.sessionRegistry.getSession(roomId);
        if (!lobby) return false;

        const previousLockState = !!lobby.isLocked;
        lobby.isLocked = true;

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
            return false;
        }

        const previousLockState = !!lobby.isLocked;
        lobby.isLocked = false;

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
