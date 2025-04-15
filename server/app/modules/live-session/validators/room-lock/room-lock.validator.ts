import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { RoomLockValidationResult } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Injectable } from '@nestjs/common';

@Injectable()
export class RoomLockValidator {
    static validateLockOperation(lobby: GameLobby | null, clientId: string, isLocking: boolean): RoomLockValidationResult {
        if (!lobby) {
            return { isValid: false, reason: RoomFailureReason.RoomNotFound, currentLockState: false };
        }

        if (lobby.hostId !== clientId) {
            return { isValid: false, reason: RoomFailureReason.NotAdmin, currentLockState: !!lobby.isLocked };
        }

        if (!isLocking) {
            const completedPlayersCount = countCompletedParticipants(lobby.players);
            if (completedPlayersCount >= lobby.maxPlayers) {
                return { isValid: false, reason: RoomFailureReason.RoomFull, currentLockState: true };
            }
        }

        return { isValid: true, currentLockState: !!lobby.isLocked };
    }
}
