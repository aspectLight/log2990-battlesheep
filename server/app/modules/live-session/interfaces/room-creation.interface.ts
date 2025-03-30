import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { SessionConfig, SessionState } from '@app/modules/live-session/models/session.model';
import { WorldMap } from '@app/modules/live-session/models/world-map.model';

export interface RoomCreationContext {
    roomId: string;
    gameTemplateId: string;
    hostId: string;
}

export interface SessionComponents {
    readonly channelId: string;
    readonly hostId: string;
    readonly config: SessionConfig;
    readonly state: SessionState;
    readonly participants: SessionParticipant[];
    readonly worldMap: WorldMap;
    readonly unusedSpawnPoints: number;
}

export interface RoomAccessCodeResponse {
    readonly roomId: string;
    readonly playerCount: number;
    readonly pendingPlayerCount: number;
    readonly maxPlayers: number;
    readonly isLocked: boolean;
    readonly isFull: boolean;
}
