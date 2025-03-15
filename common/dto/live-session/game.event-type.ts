import { CurrentPlayerChangedEventDto, GameEndedEventDto, NextPlayerChangedEventDto } from './events/game-state.event.dto';
import { GameInitializationRequestDto } from './requests/game-init.request.dto';
import { GameInitializationResponseDto } from './responses/game-init.response.dto';

export enum GameSocketEvent {
    Initialize = 'game:action:initialize',
    TurnTransition = 'game:state:turnTransition',
    CurrentPlayerChanged = 'game:state:currentPlayerChanged',
    InitializeResponse = 'game:initialize:response',
    NextPlayerChanged = 'game:state:nextPlayerChanged',
    GameEnded = 'game:state:gameEnded',
}

export type GameSocketEventMap = {
    [GameSocketEvent.Initialize]: GameInitializationRequestDto;
    [GameSocketEvent.CurrentPlayerChanged]: CurrentPlayerChangedEventDto;
    [GameSocketEvent.InitializeResponse]: GameInitializationResponseDto;
    [GameSocketEvent.NextPlayerChanged]: NextPlayerChangedEventDto;
    [GameSocketEvent.GameEnded]: GameEndedEventDto;
};
