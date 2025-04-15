import { GameStartValidationResult } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { StartGameFailureReason } from '@common/dtos/room-event.dto';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SessionTransitionValidator {
    static validateLobby(lobby: GameLobby | null, clientId: string): GameStartValidationResult {
        if (!lobby) {
            return { isValid: false, reason: StartGameFailureReason.RoomNotFound };
        }

        if (lobby.hostId !== clientId) {
            return { isValid: false, reason: StartGameFailureReason.NotAdmin };
        }

        return { isValid: true };
    }

    static validatePlayerCount(completedPlayers: number, minPlayers: number, maxPlayers: number): GameStartValidationResult {
        if (completedPlayers < minPlayers) {
            return { isValid: false, reason: StartGameFailureReason.NotEnoughPlayers };
        }

        if (completedPlayers > maxPlayers) {
            return { isValid: false, reason: StartGameFailureReason.TooManyPlayers };
        }

        return { isValid: true };
    }
}
