// import { Injectable } from '@angular/core';
// import { SocketClientService } from '@app/services/communication/socket-client.service';
// import { Position } from '@app/shared/interfaces/position.interface';
// import { DoorStateChangeEvent } from '@common/interfaces/socket-events/door-state-change.interface';

// @Injectable({
//     providedIn: 'root',
// })
// export class BoardSocketService {
//     constructor(private readonly socket: SocketClientService) {}

//     onDoorChanged(callback: (event: DoorStateChangeEvent) => void): void {
//         this.socket.on('doorStateChanged', callback);
//     }

//     toggleDoor(position: Position): void {
//         this.socket.send('toggleDoor', position);
//     }
// }
