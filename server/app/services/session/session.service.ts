import { ACCESS_CODE_LENGTH, ACCESS_CODE_PADDING, ACCESS_CODE_RANGE } from '@app/shared/constants/session/session-service.constants';
import { CreateRoomRequest, JoinRoomRequest, WaitingRoomPlayerDto, WaitingRoomStateDto } from '@common/dto/events/waiting-room-events';
import { Avatar } from '@common/enums/avatar.enum';
import { Injectable, Logger } from '@nestjs/common';

interface WaitingRoom {
    hostId: string;
    adminId: string;
    maxPlayers: number;
    players: WaitingRoomPlayerDto[];
    gameId: string;
    usedNames: Record<string, number>;
    usedAvatars: Set<Avatar>;
}

const INITIAL_NAME_COUNT = 1;

@Injectable()
export class SessionService {
    private readonly sessions = new Map<string, WaitingRoom>();

    constructor(private readonly logger: Logger) {}

    createSession(hostId: string, data: CreateRoomRequest, maxPlayers: number): string {
        const sessionId = this.getUniqueAccessCode();
        const usedNames: Record<string, number> = {
            [data.hostName]: INITIAL_NAME_COUNT,
        };
        const usedAvatars = new Set<Avatar>([data.hostAvatar]);

        this.sessions.set(sessionId, {
            hostId,
            adminId: hostId,
            maxPlayers,
            gameId: data.gameId,
            usedNames,
            usedAvatars,
            players: [
                {
                    id: hostId,
                    name: data.hostName,
                    avatar: data.hostAvatar,
                    attributeModifier: data.attributeModifier,
                    attributes: data.attributes,
                },
            ],
        });
        return sessionId;
    }

    endSession(sessionId: string): void {
        this.sessions.delete(sessionId);
    }

    joinSession(playerId: string, data: JoinRoomRequest): boolean {
        const session = this.getSession(data.roomId);
        if (!session) {
            this.logger.warn(`Attempted to join non-existing session: ${data.roomId}`);
            return false;
        }

        if (session.usedAvatars.has(data.playerAvatar)) {
            this.logger.warn(`Avatar ${data.playerAvatar} is already taken in session ${data.roomId}`);
            return false;
        }

        if (session.players.some((player) => player.id === playerId)) {
            this.logger.warn(`Player ${playerId} already exists in session ${data.roomId}`);
            return true;
        }

        const uniqueName = this.generateUniqueName(session, data.playerName);
        session.usedAvatars.add(data.playerAvatar);

        const newPlayer: WaitingRoomPlayerDto = {
            id: playerId,
            name: uniqueName,
            avatar: data.playerAvatar,
            attributeModifier: data.attributeModifier,
            attributes: data.attributes,
        };

        session.usedAvatars.add(data.playerAvatar);
        const updatedPlayers = [...session.players, newPlayer];
        this.sessions.set(data.roomId, {
            ...session,
            players: updatedPlayers,
        });

        this.logger.log(`Player ${uniqueName} with id:${playerId} joined session ${data.roomId}`);
        return true;
    }

    leaveSession(sessionId: string, playerId: string): void {
        const session = this.getSession(sessionId);
        if (!session) return;

        const leavingPlayer = session.players.find((p) => p.id === playerId);
        if (leavingPlayer) {
            session.usedAvatars.delete(leavingPlayer.avatar);
        }

        const updatedPlayers = session.players.filter((player) => player.id !== playerId);
        this.sessions.set(sessionId, {
            ...session,
            players: updatedPlayers,
        });
    }

    removePlayerFromSession(sessionId: string, playerId: string, adminId: string): boolean {
        const session = this.getSession(sessionId);
        if (!session) {
            this.logger.warn(`Attempted to remove player from non-existing session: ${sessionId}`);
            return false;
        }

        if (session.adminId !== adminId) {
            this.logger.warn(`Non-admin user ${adminId} attempted to remove player ${playerId} from session ${sessionId}`);
            return false;
        }

        if (playerId === adminId) {
            this.logger.warn(`Admin ${adminId} attempted to remove themselves from session ${sessionId}`);
            return false;
        }

        const playerExists = session.players.some((player) => player.id === playerId);
        if (!playerExists) {
            this.logger.warn(`Player ${playerId} does not exist in session ${sessionId}`);
            return false;
        }

        const updatedPlayers = session.players.filter((player) => player.id !== playerId);
        this.sessions.set(sessionId, {
            ...session,
            players: updatedPlayers,
        });

        this.logger.log(`Admin ${adminId} removed player ${playerId} from session ${sessionId}`);
        return true;
    }

    getSession(id: string): WaitingRoom | undefined {
        return this.sessions.get(id);
    }

    getPlayersCount(sessionId: string): number {
        const session = this.getSession(sessionId);
        return session?.players.length ?? 0;
    }

    getPlayerSessionId(playerId: string): string | null {
        for (const [sessionId, session] of this.sessions.entries()) {
            const found = session.players.some((player) => player.id === playerId);
            if (found) {
                return sessionId;
            }
        }
        return null;
    }

    getPlayersSession(sessionId: string): WaitingRoomPlayerDto[] {
        this.logger.log(`[getPlayersSession] sessionId: ${sessionId}`);
        const session = this.getSession(sessionId);
        return session?.players ?? [];
    }

    getSessionState(sessionId: string, playerId: string): WaitingRoomStateDto | undefined {
        const session = this.getSession(sessionId);
        if (!session) return undefined;

        return {
            roomId: sessionId,
            players: session.players,
            isHost: session.hostId === playerId,
            hostId: session.hostId,
        };
    }

    private getUniqueAccessCode(): string {
        let accessCode: string;
        do {
            accessCode = this.generateAccessCode();
        } while (this.isSessionIdInUse(accessCode));
        return accessCode;
    }

    private generateAccessCode(): string {
        return Math.floor(Math.random() * ACCESS_CODE_RANGE)
            .toString()
            .padStart(ACCESS_CODE_LENGTH, ACCESS_CODE_PADDING);
    }

    private isSessionIdInUse(sessionId: string): boolean {
        return this.sessions.has(sessionId);
    }

    private isNameInUse(session: WaitingRoom, baseName: string): boolean {
        return session.usedNames[baseName] !== undefined;
    }

    private generateUniqueName(session: WaitingRoom, baseName: string): string {
        if (!this.isNameInUse(session, baseName)) {
            session.usedNames[baseName] = INITIAL_NAME_COUNT;
            return baseName;
        }

        const currentCount = session.usedNames[baseName];
        const newCount = currentCount + INITIAL_NAME_COUNT;
        session.usedNames[baseName] = newCount;

        const newName = `${baseName}-${newCount}`;
        session.usedNames[newName] = INITIAL_NAME_COUNT;
        return newName;
    }
}
