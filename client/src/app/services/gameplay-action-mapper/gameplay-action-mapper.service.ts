import { Injectable } from '@angular/core';
import { GameplayAction, GridCoordinate, PerformActionRequest } from '@app/interfaces/gameplay-action.interface';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { AvailableActionsResponseDto, GameplayActionType, GameplayRequestActionDto, PerformActionRequestDto } from '@common/dtos/gameplay-action.dto';

@Injectable({
    providedIn: 'root',
})
export class GameplayActionMapperService {
    /**
     * Maps DTO position to domain position
     */
    mapPosition(dto: GridCoordinateDto): GridCoordinate {
        return {
            row: dto.row,
            col: dto.col,
        };
    }

    /**
     * Maps domain position to DTO position
     */
    mapPositionToDto(position: GridCoordinate): GridCoordinateDto {
        return {
            row: position.row,
            col: position.col,
        };
    }

    /**
     * Maps DTO action to domain action
     */
    mapAction(dto: GameplayRequestActionDto): GameplayAction {
        return {
            type: dto.type,
            targetPosition: this.mapPosition(dto.targetPosition),
        };
    }

    /**
     * Maps domain action to DTO action
     */
    mapToDto(action: GameplayAction): GameplayRequestActionDto {
        return {
            type: action.type,
            targetPosition: this.mapPositionToDto(action.targetPosition),
        };
    }

    /**
     * Maps available actions response DTO to domain model
     */
    mapAvailableActionsResponse(dto: AvailableActionsResponseDto): GameplayAction[] {
        if (!dto?.actions || !Array.isArray(dto.actions)) {
            return [];
        }
        return dto.actions.map((action) => this.mapAction(action));
    }

    /**
     * Maps domain perform action request to DTO
     */
    mapPerformActionRequestToDto(request: PerformActionRequest): PerformActionRequestDto {
        return {
            actionId: request.actionId,
            channelId: request.channelId,
            targetPosition: this.mapPositionToDto(request.targetPosition),
            actionType: request.actionType,
        };
    }

    /**
     * Creates a perform action request
     */
    createPerformActionRequest(
        actionId: string,
        playerId: string,
        channelId: string,
        targetPosition: GridCoordinate,
        actionType: GameplayActionType,
    ): PerformActionRequest {
        return {
            actionId,
            playerId,
            channelId,
            targetPosition,
            actionType,
        };
    }
}
