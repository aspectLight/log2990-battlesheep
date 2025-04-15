import { RoomValidationResult } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Injectable } from '@nestjs/common';

@Injectable()
export class RoomValidator {
    static validate(room: GameLobby | null, playerId: string, isFull: boolean, isLocked: boolean): RoomValidationResult {
        if (!room) {
            return { isValid: false, reason: RoomFailureReason.RoomNotFound };
        }

        const isPlayerInRoom = room.players.some((p) => p.id === playerId);
        if (!isPlayerInRoom) {
            return { isValid: false, reason: RoomFailureReason.PlayerAlreadyInRoom };
        }

        if (isFull) {
            return { isValid: false, reason: RoomFailureReason.RoomFull };
        }

        if (isLocked) {
            return { isValid: false, reason: RoomFailureReason.RoomLocked };
        }

        return { isValid: true };
    }
}
