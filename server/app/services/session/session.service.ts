import { CreateSessionDto } from '@app/model/dto/session/create-session.dto';
import { JoinSessionDto } from '@app/model/dto/session/join-session.dto';
import { ACCESS_CODE_LENGTH, ACCESS_CODE_PADDING, ACCESS_CODE_RANGE } from '@app/shared/constants/session/session-service.constants';
import { Injectable, Logger } from '@nestjs/common';

export interface WaitingRoomPlayer {
    id: string;
    name: string;
    avatar: string;
}

interface Session {
    adminId: string;
    players: WaitingRoomPlayer[];
}

@Injectable()
export class SessionService {
    private readonly sessions = new Map<string, Session>();

    constructor(private readonly logger: Logger) {}

    createSession(adminId: string, data: CreateSessionDto): string {
        const sessionId = this.getUniqueAccessCode();

        this.sessions.set(sessionId, {
            adminId,
            players: [{ id: adminId, name: data.adminName, avatar: data.adminAvatar }],
        });
        return sessionId;
    }

    endSession(sessionId: string): void {
        this.sessions.delete(sessionId);
    }

    joinSession(playerId: string, data: JoinSessionDto): void {
        this.getSession(data.sessionId).players.push({
            id: playerId,
            name: data.playerName,
            avatar: data.playerAvatar,
        });
    }

    leaveSession(sessionId: string, playerId: string): void {
        this.logger.log(`✅ Joueur ${playerId} retiré de la session ${sessionId}`);
        const session = this.getSession(sessionId);
        session.players = session.players.filter((player) => player.id !== playerId);
    }

    getSession(id: string): Session | undefined {
        return this.sessions.get(id);
    }

    getPlayersCount(sessionId: string): number {
        return this.getSession(sessionId).players.length;
    }

    getPlayerSessionId(playerId: string): string | null {
        for (const [sessionId, session] of this.sessions.entries()) {
            const found = [...session.players].some((player) => player.id === playerId);
            if (found) {
                return sessionId;
            }
        }
        return null;
    }

    getPlayersSession(sessionId: string): WaitingRoomPlayer[] {
        this.logger.log(`[getPlayersSession] sessionId: ${sessionId}`);
        return this.getSession(sessionId).players;
    }

    getPlayersData(sessionId: string): { name: string; avatar: string }[] {
        return this.sessions.get(sessionId).players.map((player) => ({
            name: player.name,
            avatar: player.avatar,
        }));
    }

    debugSessions(): void {
        this.logger.log('Current sessions content:');
        for (const [sessionId, session] of this.sessions.entries()) {
            this.logger.log(`Session ID: ${sessionId}`);
            this.logger.log(`- Admin ID: ${session.adminId}`);
            this.logger.log(`- Number of players: ${session.players.length}`);
            session.players.forEach((player) => {
                this.logger.log(`   Player socket: ${player.id}, name: ${player.name}, avatar: ${player.avatar}`);
            });
        }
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
}
