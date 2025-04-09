import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { RoomFailureReason } from '@common/dtos/room-event.dto';

export interface LobbyCreationParams {
    readonly gameTemplateId: string;
    readonly participant: CompleteLobbyParticipant;
}

export interface LobbyState {
    readonly players: CompleteLobbyParticipant[];
    readonly currentPlayerId: string | null;
    readonly hostId: string | null;
    readonly roomId: string | null;
    readonly isConnected: boolean;
    readonly accessCode: string | null;
    readonly errorCode: RoomFailureReason | null;
}
