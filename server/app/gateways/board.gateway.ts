// import { DoorStateChangeEvent } from '@common/interfaces/socket-events/door-state-change.interface';
// import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
// import { Server } from 'socket.io';

// @WebSocketGateway({ cors: true })
// export class BoardGateway {
//     @WebSocketServer() private readonly server: Server;

//     emitDoorStateChange(event: DoorStateChangeEvent) {
//         this.server.emit('doorStateChanged', event);
//     }
// }
