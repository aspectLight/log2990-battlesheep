import { SocketClientService } from '@app/services/communication/socket-client.service';
import { PlayerCommands } from './player-commands';

export class GameCommandsFactory {
    private readonly playerCommands: PlayerCommands;

    constructor(socketClient: SocketClientService) {
        this.playerCommands = new PlayerCommands(socketClient);
    }

    get player(): PlayerCommands {
        return this.playerCommands;
    }
}
