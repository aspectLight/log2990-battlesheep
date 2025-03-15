import { TimerUpdateEventDto } from './events/timer.event.dto';

export enum TimerEvent {
    Updated = 'timer:updated',
}

export type TimerEventMap = {
    [TimerEvent.Updated]: TimerUpdateEventDto;
};
