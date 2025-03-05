import { SocketClientService } from '@app/services/communication/socket-client.service';
import { COMBAT_ACTION_TYPES, CombatActionPayload, MovementActionPayload, PLAYER_ACTION_EVENTS } from '@app/shared/events';
import { Position } from '@shared/interfaces/common/position.interface';

export class PlayerCommands {
    constructor(private readonly socketClient: SocketClientService) {}

    endTurn(): void {
        this.socketClient.send(PLAYER_ACTION_EVENTS.endTurn);
    }

    performAction(): void {
        this.socketClient.send(PLAYER_ACTION_EVENTS.perform);
    }

    abandonGame(): void {
        this.socketClient.send(PLAYER_ACTION_EVENTS.abandon);
    }

    leaveRoom(): void {
        if (this.socketClient.isSocketAlive()) {
            this.socketClient.send(PLAYER_ACTION_EVENTS.leaveRoom);
        }
    }

    movePlayer(position: Position): void {
        const payload: MovementActionPayload = { position };
        this.socketClient.send(PLAYER_ACTION_EVENTS.move, payload);
    }

    attackInCombat(): void {
        const payload: CombatActionPayload = { actionType: COMBAT_ACTION_TYPES.attack };
        this.socketClient.send(PLAYER_ACTION_EVENTS.attack, payload);
    }

    escapeFromCombat(): void {
        const payload: CombatActionPayload = { actionType: COMBAT_ACTION_TYPES.escape };
        this.socketClient.send(PLAYER_ACTION_EVENTS.escape, payload);
    }
}
