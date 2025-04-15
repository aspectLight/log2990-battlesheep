import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { RoomValidationDetails } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Injectable } from '@nestjs/common';

@Injectable()
export class RoomCreationValidator {
    static validateAccessCode(lobby: GameLobby | null): RoomValidationDetails {
        if (!lobby) {
            return { isValid: false, reason: RoomFailureReason.RoomNotFound };
        }

        const completedPlayerCount = countCompletedParticipants(lobby.players);
        const isFull = completedPlayerCount >= lobby.maxPlayers;
        const isLocked = !!lobby.isLocked;

        if (isLocked) {
            return {
                isValid: false,
                reason: RoomFailureReason.RoomLocked,
                roomState: { isLocked, isFull, completedPlayerCount },
            };
        }

        if (isFull) {
            return {
                isValid: false,
                reason: RoomFailureReason.RoomFull,
                roomState: { isLocked, isFull, completedPlayerCount },
            };
        }

        return {
            isValid: true,
            roomState: { isLocked, isFull, completedPlayerCount },
        };
    }
}
