import { RoomValidationResult } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Injectable } from '@nestjs/common';

@Injectable()
export class RoomManagementValidator {
    static validateKickOperation(lobby: GameLobby | null, adminId: string): RoomValidationResult {
        if (!lobby) {
            return { isValid: false, reason: RoomFailureReason.RoomNotFound };
        }

        if (lobby.hostId !== adminId) {
            return { isValid: false, reason: RoomFailureReason.NotAdmin };
        }

        return { isValid: true };
    }
}
