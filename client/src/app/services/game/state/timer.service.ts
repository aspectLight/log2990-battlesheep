import { Injectable, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { GameStateGateway } from '@app/services/gateway/game-state.gateway';

@Injectable({
    providedIn: 'root',
})
export class TimerService {
    readonly timer: Signal<number>;

    constructor(private readonly gameStateGateway: GameStateGateway) {
        this.timer = toSignal(this.gameStateGateway.timer$, { initialValue: 0 });
    }
}
