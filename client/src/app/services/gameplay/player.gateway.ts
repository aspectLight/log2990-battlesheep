import { Injectable } from '@angular/core';
import { SocketClientService } from '@app/services/communication/socket-client.service';
import { Position } from '@shared/interfaces/common/position.interface';
import { GameCommandsFactory } from './commands';

@Injectable({
    providedIn: 'root',
})
export class PlayerGateway {
    private readonly commands: GameCommandsFactory;

    constructor(socketClient: SocketClientService) {
        this.commands = new GameCommandsFactory(socketClient);
    }

    endTurn(): void {
        this.commands.player.endTurn();
    }

    performAction(): void {
        this.commands.player.performAction();
    }

    abandonGame(): void {
        this.commands.player.abandonGame();
    }

    leaveRoom(): void {
        this.commands.player.leaveRoom();
    }

    movePlayer(position: Position): void {
        this.commands.player.movePlayer(position);
    }

    attackInCombat(): void {
        this.commands.player.attackInCombat();
    }

    escapeFromCombat(): void {
        this.commands.player.escapeFromCombat();
    }
}
