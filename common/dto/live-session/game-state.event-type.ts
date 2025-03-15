import { CurrentPlayerChangedEventDto } from './events/game-state.event.dto';
import { TimerUpdateEventDto } from './events/timer.event.dto';

export enum GameStateSocketEvent {
    TimerUpdated = 'game-state:timer:updated',
    ActivePlayerCountUpdated = 'game-state:active-player-count:updated',
    AdminIdUpdated = 'game-state:admin-id:updated',
    CurrentPlayerIdUpdated = 'game-state:current-player-id:updated',
}

export interface GameStateEventMap {
    [GameStateSocketEvent.TimerUpdated]: TimerUpdateEventDto;
    [GameStateSocketEvent.ActivePlayerCountUpdated]: CurrentPlayerChangedEventDto;
    [GameStateSocketEvent.AdminIdUpdated]: CurrentPlayerChangedEventDto;
    [GameStateSocketEvent.CurrentPlayerIdUpdated]: CurrentPlayerChangedEventDto;
}
