import { Injectable } from '@angular/core';
import { SocketClientService } from '@app/services/communication/socket-client.service';
import { PLAYER_ACTION_EVENTS, PlayerActionMovePayload, PlayerActionToggleDoorPayload } from '@app/shared/events';
import { Position } from '@shared/interfaces/common/position.interface';

@Injectable({
    providedIn: 'root',
})
export class PlayerGateway {
    constructor(private readonly socketClient: SocketClientService) {}

    endTurn(): void {
        this.socketClient.send(PLAYER_ACTION_EVENTS.endTurn);
    }

    abandonGame(): void {
        this.socketClient.send(PLAYER_ACTION_EVENTS.abandon);
    }

    move(newPosition: Position): void {
        const payload: PlayerActionMovePayload = { newPosition };
        this.socketClient.send(PLAYER_ACTION_EVENTS.move, payload);
    }

    toggleDoor(position: Position): void {
        const payload: PlayerActionToggleDoorPayload = { position };
        this.socketClient.send(PLAYER_ACTION_EVENTS.toggleDoor, payload);
    }
}
