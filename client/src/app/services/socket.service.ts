import { Injectable, Signal, signal } from '@angular/core';
import { SessionEvents } from '@common/constants/session-events';
import { CreateSessionDto, JoinSessionDto, SessionCreatedDto, SessionJoinedDto, SessionLeftDto, WsResponse } from '@common/dtos/session/session.dto';
import { fromEvent, Observable } from 'rxjs';
import { io, Socket } from 'socket.io-client';

export interface Player {
    id: string;
    name: string;
    avatar: string;
}

@Injectable({
    providedIn: 'root',
})
export class SocketService {
    readonly players: Signal<Player[]>;
    private playersSignal = signal<Player[]>([]);
    private socket: Socket;

    constructor() {
        this.players = this.playersSignal.asReadonly();
        this.initSocket();
    }

    createSession(data: CreateSessionDto): void {
        this.socket.emit(SessionEvents.CreateSession, data);
    }

    joinSession(data: JoinSessionDto): void {
        this.socket.emit(SessionEvents.JoinSession, data);
    }

    leaveSession(sessionId: string): void {
        this.socket.emit(SessionEvents.LeaveSession, sessionId);
    }

    onSessionCreated(): Observable<SessionCreatedDto> {
        return fromEvent<SessionCreatedDto>(this.socket, SessionEvents.SessionCreated);
    }

    onSessionJoined(): Observable<WsResponse<SessionJoinedDto>> {
        return fromEvent<WsResponse<SessionJoinedDto>>(this.socket, SessionEvents.SessionJoined);
    }

    onSessionLeft(): Observable<WsResponse<SessionLeftDto>> {
        return fromEvent<WsResponse<SessionLeftDto>>(this.socket, SessionEvents.SessionLeft);
    }

    addPlayer(player: Player) {
        this.playersSignal.update((players) => [...players, player]);
    }

    removePlayer(playerId: string) {
        this.playersSignal.update((players) => players.filter((player) => player.id !== playerId));
    }

    private initSocket() {
        this.socket = io('http://localhost:3000');

        this.socket.on(SessionEvents.SessionCreated, (data: { sessionId: string; sessionPlayers: Player[] }) => {
            this.playersSignal.set(data.sessionPlayers);
        });

        this.socket.on(SessionEvents.SessionJoined, (data: { sessionPlayers: Player[] }) => {
            this.playersSignal.set(data.sessionPlayers);
        });

        this.socket.on(SessionEvents.SessionLeft, (data: { playerId: string }) => {
            this.playersSignal.update((players) => players.filter((player) => player.id !== data.playerId));
        });
    }
}
