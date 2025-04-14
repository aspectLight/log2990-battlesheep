import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { RoomFailureReason } from '@common/dtos/room-event.dto';

export interface LobbyCreationParams {
    readonly gameTemplateId: string;
    readonly participant: CompleteLobbyParticipant;
}

export interface BaseLobbyState {
    readonly players: CompleteLobbyParticipant[];
    readonly currentPlayerId: string | null;
    readonly hostId: string | null;
}

export interface LobbyState extends BaseLobbyState {
    readonly roomId: string | null;
    readonly isConnected: boolean;
    readonly accessCode: string | null;
    readonly errorCode: RoomFailureReason | null;
}
