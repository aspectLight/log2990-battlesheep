import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class ClientRoomMappingService {
    private readonly logger = new Logger(ClientRoomMappingService.name);
    private readonly clientRoomMap = new Map<string, string>();
    private readonly intentionalDisconnects = new Set<string>();

    registerClientRoomMapping(clientId: string, roomId: string): void {
        this.clientRoomMap.set(clientId, roomId);
        this.logger.debug(`Registered client ${clientId} to room ${roomId}`);
    }

    removeClientRoomMapping(clientId: string): void {
        const roomId = this.clientRoomMap.get(clientId);
        this.clientRoomMap.delete(clientId);
        this.logger.debug(`Removed client ${clientId} from room ${roomId ?? 'unknown'}`);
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
        this.logger.debug(`Marked client ${clientId} as intentionally disconnecting`);
    }

    isIntentionalDisconnect(clientId: string): boolean {
        const isIntentional = this.intentionalDisconnects.has(clientId);
        if (isIntentional) {
            this.intentionalDisconnects.delete(clientId);
        }
        return isIntentional;
    }
}
