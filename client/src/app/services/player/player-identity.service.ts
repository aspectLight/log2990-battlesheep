// import { Injectable, signal } from '@angular/core';
// import { SocketClientService } from '@app/services/communication/socket-client.service';

// /**
//  * Service responsible for managing the current player's identity.
//  * Provides methods to get and set the current player ID.
//  */
// @Injectable({
//     providedIn: 'root',
// })
// export class PlayerIdentityService {
//     private readonly playerIdSignal = signal<string>('');

//     constructor(private readonly socketClient: SocketClientService) {
//         this.initializeFromSocket();
//     }

//     /**
//      * Gets the current player ID
//      * @returns The current player ID or empty string if not set
//      */
//     getCurrentPlayerId(): string {
//         return this.playerIdSignal();
//     }

//     /**
//      * Sets the current player ID
//      * @param playerId The player ID to set
//      */
//     setCurrentPlayerId(playerId: string): void {
//         this.playerIdSignal.set(playerId);
//     }

//     /**
//      * Resets the current player ID to an empty string
//      */
//     resetCurrentPlayerId(): void {
//         this.playerIdSignal.set('');
//     }

//     /**
//      * Initializes the player ID from the socket connection
//      * This assumes the socket connection provides the player ID
//      * in a connection event or similar
//      */
//     private initializeFromSocket(): void {
//         // This implementation depends on how the socket provides the player ID
//         // For now, this is a placeholder that should be implemented based on
//         // the actual socket implementation
//     }
// }
