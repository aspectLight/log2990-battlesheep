import { Injectable } from '@angular/core';
import { GameplayAction, GridCoordinate, PerformActionRequest } from '@app/interfaces/gameplay-action.interface';
import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { AvailableActionsResponseDto, GameplayActionType, GameplayRequestActionDto, PerformActionRequestDto } from '@common/dtos/gameplay-action.dto';

@Injectable({
    providedIn: 'root',
})
export class GameplayActionMapperService {
    mapPosition(dto: GridCoordinateDto): GridCoordinate {
        return {
            row: dto.row,
            col: dto.col,
        };
    }

    mapPositionToDto(position: GridCoordinate): GridCoordinateDto {
        return {
            row: position.row,
            col: position.col,
        };
    }

    mapAction(dto: GameplayRequestActionDto): GameplayAction {
        return {
            type: dto.type,
            targetPosition: this.mapPosition(dto.targetPosition),
        };
    }

    mapToDto(action: GameplayAction): GameplayRequestActionDto {
        return {
            type: action.type,
            targetPosition: this.mapPositionToDto(action.targetPosition),
        };
    }

    mapAvailableActionsResponse(dto: AvailableActionsResponseDto): GameplayAction[] {
        if (!dto?.actions || !Array.isArray(dto.actions)) {
            return [];
        }
        return dto.actions.map((action) => this.mapAction(action));
    }

    mapPerformActionRequestToDto(request: PerformActionRequest): PerformActionRequestDto {
        return {
            actionId: request.actionId,
            channelId: request.channelId,
            targetPosition: this.mapPositionToDto(request.targetPosition),
            actionType: request.actionType,
        };
    }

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
