import { countCompletedParticipants } from '@app/modules/live-session/guards/participant-completion.guard';
import { RoomValidationResult } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Injectable } from '@nestjs/common';

@Injectable()
export class RoomJoinValidator {
    static validateRoomForJoining(lobby: GameLobby | null, clientId: string): RoomValidationResult {
        if (!lobby) {
            return { isValid: false, reason: RoomFailureReason.RoomNotFound };
        }

        if (this.isGameAlreadyStarted(lobby)) {
            return { isValid: false, reason: RoomFailureReason.GameAlreadyStarted };
        }

        if (this.isRoomFull(lobby)) {
            return { isValid: false, reason: RoomFailureReason.RoomFull };
        }

        if (this.isRoomLocked(lobby, clientId)) {
            return { isValid: false, reason: RoomFailureReason.RoomLocked };
        }

        return { isValid: true };
    }

    private static isGameAlreadyStarted(lobby: GameLobby): boolean {
        return !!lobby.isInLiveMode;
    }

    private static isRoomLocked(lobby: GameLobby, clientId: string): boolean {
        return lobby.isLocked && clientId !== lobby.hostId;
    }

    private static isRoomFull(lobby: GameLobby): boolean {
        const completedPlayersCount = countCompletedParticipants(lobby.players);
        return completedPlayersCount >= lobby.maxPlayers;
    }
}
