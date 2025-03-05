import { Injectable } from '@angular/core';
import { SessionEvents } from '@common/constants/session-events';
import {
    CreateSessionDto,
    JoinSessionDto,
    SessionCreatedDto,
    SessionJoinedDto,
    SessionLeftDto,
    WsResponse,
} from '@common/dtos/session/join-session.dto';
import { fromEvent, Observable } from 'rxjs';
import { io, Socket } from 'socket.io-client';

@Injectable({
    providedIn: 'root',
})
export class SocketService {
    private socket: Socket;

    constructor() {
        this.socket = io('http://localhost:3000');
    }

    createSession(data: CreateSessionDto): void {
        this.socket.emit(SessionEvents.CreateSession, data);
    }

    onSessionCreated(): Observable<WsResponse<SessionCreatedDto>> {
        return fromEvent<WsResponse<SessionCreatedDto>>(this.socket, SessionEvents.SessionCreated);
    }

    joinSession(data: JoinSessionDto): void {
        this.socket.emit(SessionEvents.JoinSession, data);
    }

    onSessionJoined(): Observable<WsResponse<SessionJoinedDto>> {
        return fromEvent<WsResponse<SessionJoinedDto>>(this.socket, SessionEvents.SessionJoined);
    }

    leaveSession(sessionId: string): void {
        this.socket.emit(SessionEvents.LeaveSession, { sessionId });
    }

    onSessionLeft(): Observable<WsResponse<SessionLeftDto>> {
        return fromEvent<WsResponse<SessionLeftDto>>(this.socket, SessionEvents.SessionLeft);
    }
}
