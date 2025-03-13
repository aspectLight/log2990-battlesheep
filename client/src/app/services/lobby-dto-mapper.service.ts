import { Injectable } from '@angular/core';
import { HostCreationParams, LeaveRoomParams, RoomCreationParams, StartGameResult } from '@app/interfaces/dto-mapper.interfaces';
import { LeaveRoomRequestDto } from '@common/dto/live-session/requests/leave-room.request.dto';

import { CreateRoomRequestDto } from '@common/dto/session/requests/create-room.request';
import { RoomCreatedResponse } from '@common/dto/session/responses/room-created.response';
import { StartLiveSessionResponse } from '@common/dto/session/responses/start-live-session.response';
import { StartGameFailureReason } from '@common/dto/session/waiting-room.event-type';

/**
 * Service responsible for mapping between domain models and DTOs
 * for waiting room and lobby operations
 */
@Injectable({
    providedIn: 'root',
})
export class LobbyDtoMapperService {
    /**
     * Maps domain parameters to create room request DTO
     * @param params Room creation parameters
     * @returns Formatted request DTO
     */
    toCreateRoomRequestDto(params: RoomCreationParams): CreateRoomRequestDto {
        return {
            hostName: params.hostName,
            hostAvatar: params.hostAvatar,
            attributeModifier: params.attributeModifier,
            attributes: params.attributes,
            gameTemplateId: params.gameId,
        };
    }

    /**
     * Maps domain parameters to leave room request DTO
     * @param params Leave room parameters
     * @returns Formatted request DTO
     */
    toLeaveRoomRequestDto(params: LeaveRoomParams): LeaveRoomRequestDto {
        return {
            roomId: params.roomId,
            playerId: params.playerId,
        };
    }

    /**
     * Maps host parameters from room creation params
     * @param params Room creation parameters
     * @returns Host creation parameters
     */
    toHostCreationParams(params: RoomCreationParams): HostCreationParams {
        return {
            name: params.hostName,
            avatar: params.hostAvatar,
            attributeModifier: params.attributeModifier,
            attributes: params.attributes,
        };
    }

    /**
     * Maps start game response to domain result
     * @param response Response from the start game request
     * @returns Domain model of the start game result
     */
    toStartGameResult(response: StartLiveSessionResponse): StartGameResult {
        return {
            success: response.success,
            reason: response.success ? undefined : response.reason,
        };
    }

    /**
     * Creates a fallback start game result for error cases
     * @param reason The failure reason
     * @returns Failed start game result
     */
    createFailedStartGameResult(reason: StartGameFailureReason): StartGameResult {
        return {
            success: false,
            reason,
        };
    }

    /**
     * Extracts room ID from response
     * @param response Room created response
     * @returns Room ID or null if not available
     */
    extractRoomId(response: RoomCreatedResponse | null): string | null {
        return response?.roomId ?? null;
    }
}
