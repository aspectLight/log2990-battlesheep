import { Injectable } from '@angular/core';
import { PlayerGateway } from './player.gateway';

@Injectable({
    providedIn: 'root',
})
export class GameActionsService {
    constructor(private readonly playerGateway: PlayerGateway) {}

    endTurn(): void {
        this.playerGateway.endTurn();
    }

    performAction(): void {
        this.playerGateway.performAction();
    }

    abandonGame(): void {
        this.playerGateway.abandonGame();
    }
}
