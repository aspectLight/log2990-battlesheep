import { PlayerAbandonmentEventDto, PlayerAttributeUpdatedEventDto, PlayerPositionEventDto, PlayerPossibleMovesDto } from './events/player.event.dto';
import { PlayerAbandonmentRequestDto, PlayerEndTurnRequestDto, PlayerMovementRequestDto } from './requests/player-action.request.dto';
import { MovementCompletionDto } from './responses/player-action.response.dto';

export enum PlayerSocketEvent {
    Abandon = 'player:action:abandon',
    EndTurn = 'player:action:endTurn',
    PositionUpdated = 'player:position:updated',
    AbandonmentUpdated = 'player:abandonment:stateUpdated',
    PossibleMoves = 'player:possibleMoves',
    MoveToPosition = 'player:action:moveToPosition',
    MovementComplete = 'player:movement:complete',
    AttributeUpdated = 'player:attribute:updated',
}

export type PlayerSocketEventMap = {
    [PlayerSocketEvent.Abandon]: PlayerAbandonmentRequestDto;
    [PlayerSocketEvent.EndTurn]: PlayerEndTurnRequestDto;
    [PlayerSocketEvent.PositionUpdated]: PlayerPositionEventDto;
    [PlayerSocketEvent.AbandonmentUpdated]: PlayerAbandonmentEventDto;
    [PlayerSocketEvent.MoveToPosition]: PlayerMovementRequestDto;
    [PlayerSocketEvent.MovementComplete]: MovementCompletionDto;
    [PlayerSocketEvent.AttributeUpdated]: PlayerAttributeUpdatedEventDto;
    [PlayerSocketEvent.PossibleMoves]: PlayerPossibleMovesDto;
};
