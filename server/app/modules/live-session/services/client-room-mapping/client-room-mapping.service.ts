import { Injectable } from '@nestjs/common';

@Injectable()
export class ClientRoomMappingService {
    private readonly clientRoomMap = new Map<string, string>();
    private readonly intentionalDisconnects = new Set<string>();

    registerClientRoomMapping(clientId: string, roomId: string): void {
        this.clientRoomMap.set(clientId, roomId);
    }

    removeClientRoomMapping(clientId: string): void {
        this.clientRoomMap.delete(clientId);
    }

    getClientRoom(clientId: string): string | undefined {
        return this.clientRoomMap.get(clientId);
    }

    getClientSocketId(clientId: string): string | undefined {
        if (!this.clientRoomMap.has(clientId)) {
            return undefined;
        }
        return clientId;
    }

    markIntentionalDisconnect(clientId: string): void {
        this.intentionalDisconnects.add(clientId);
    }

    isIntentionalDisconnect(clientId: string): boolean {
        const isIntentional = this.intentionalDisconnects.has(clientId);
        if (isIntentional) {
            this.intentionalDisconnects.delete(clientId);
        }
        return isIntentional;
    }
}
