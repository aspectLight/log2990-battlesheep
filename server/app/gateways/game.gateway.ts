import { DoorState } from '@app/shared/enums/tile.enum';
import { Position } from '@app/shared/interfaces/position.interface';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({ cors: true })
export class GameGateway {
    @WebSocketServer() private readonly server: Server;

    emitDoorStateChange(position: Position, newDoorState: DoorState) {
        this.server.emit('doorStateChanged', { position, newDoorState });
    }
}
