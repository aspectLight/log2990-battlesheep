import { Injectable, OnDestroy, signal } from '@angular/core';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import { WaitingRoomGateway } from '@app/services/gateway/waiting-room.gateway';
import { UserRoleService } from '@app/services/user/user-role.service';
import { DEFAULT_CHARACTER } from '@app/shared/constants/avatars.constant';
import { CharacterSessionBuilder, GameSessionBuilder } from '@app/shared/interfaces/sprint2';
import { JoinRoomRequest, RoomCreatedResult, RoomFailureReason, RoomJoinedResult } from '@common/dto/events/waiting-room-events';
import { Attribute } from '@common/enums/attribute.enum';
import { Observable, catchError, map, of, tap, throwError } from 'rxjs';

export interface SessionResult {
    success: boolean;
    error?: string;
    roomId?: string;
}

@Injectable({
    providedIn: 'root',
})
export class GameSessionService implements OnDestroy {
    private readonly gameSessionSignal = signal<GameSessionBuilder>({
        gameId: '',
        accessCode: '',
        characterCreation: DEFAULT_CHARACTER,
    });

    private readonly defaultSession: GameSessionBuilder = {
        gameId: '',
        accessCode: '',
        characterCreation: DEFAULT_CHARACTER,
    };

    private isRoomCreationInProgress = false;

    constructor(
        private readonly socketClient: SocketClientService,
        private readonly waitingRoomGateway: WaitingRoomGateway,
        private readonly userRoleService: UserRoleService,
    ) {}

    connect(): void {
        this.socketClient.connect();
    }

    disconnect(): void {
        this.socketClient.disconnect();
    }

    isConnected(): boolean {
        return this.socketClient.isSocketAlive();
    }

    getGameId(): string {
        return this.gameSessionSignal().gameId ?? '';
    }

    getAccessCode(): string {
        return this.gameSessionSignal().accessCode ?? '';
    }

    setGameId(gameId: string): void {
        const currentSession = this.gameSessionSignal();
        this.gameSessionSignal.set({ ...currentSession, gameId });
    }

    setAccessCode(accessCode: string): void {
        const currentSession = this.gameSessionSignal();
        this.gameSessionSignal.set({ ...currentSession, accessCode });
    }

    setCharacterCreation(characterCreation: CharacterSessionBuilder): void {
        const currentSession = this.gameSessionSignal();
        this.gameSessionSignal.set({ ...currentSession, characterCreation });
    }

    resetCharacterCreation(): void {
        const currentSession = this.gameSessionSignal();
        this.gameSessionSignal.set({ ...currentSession, characterCreation: DEFAULT_CHARACTER });
    }

    resetSession(): void {
        this.gameSessionSignal.set({ ...this.defaultSession });
        this.disconnect();
    }

    createRoom(): Observable<RoomCreatedResult> {
        // Prevent multiple simultaneous room creation attempts
        if (this.isRoomCreationInProgress) {
            // eslint-disable-next-line no-console
            console.log('[GameSessionService] Room creation already in progress, skipping duplicate request');
            return throwError(() => new Error('Room creation already in progress'));
        }

        this.isRoomCreationInProgress = true;

        const gameId = this.getGameId();
        const characterCreation = this.gameSessionSignal().characterCreation;

        if (!characterCreation.attributeModifier) {
            this.isRoomCreationInProgress = false;
            return throwError(() => new Error('Attribute modifier must be selected before creating a room'));
        }

        // eslint-disable-next-line no-console
        console.log('[GameSessionService] Creating room with game ID:', gameId);

        return this.waitingRoomGateway
            .createRoom({
                gameId,
                hostName: characterCreation.name,
                hostAvatar: characterCreation.avatar,
                attributeModifier: characterCreation.attributeModifier,
                attributes: characterCreation.attributes,
            })
            .pipe(
                tap((result) => {
                    // Set access code directly here, not in the component
                    this.setAccessCode(result.roomId);
                    // eslint-disable-next-line no-console
                    console.log('[GameSessionService] Room created, access code set:', result.roomId);
                }),
                map((result) => {
                    this.isRoomCreationInProgress = false;
                    return result;
                }),
                catchError((error) => {
                    this.isRoomCreationInProgress = false;
                    return throwError(() => error);
                }),
            );
    }

    handleSessionBasedOnRole(): Observable<SessionResult> {
        console.log('handleSessionBasedOnRole', this.userRoleService.isCreator());
        if (this.userRoleService.isCreator()) {
            // eslint-disable-next-line no-console
            console.log('handleSessionCreation');
            return this.handleSessionCreation();
        } else if (this.userRoleService.isParticipant()) {
            // eslint-disable-next-line no-console
            console.log('handleSessionJoining');
            return this.handleSessionJoining();
        }
        return of({ success: false, error: 'No valid user role assigned' });
    }

    ngOnDestroy(): void {
        this.disconnect();
    }

    private handleSessionCreation(): Observable<SessionResult> {
        return this.createRoom().pipe(
            map((result: RoomCreatedResult) => {
                if (result.roomId) {
                    this.setAccessCode(result.roomId);
                    return { success: true, roomId: result.roomId };
                }
                return { success: false, error: 'Failed to create room: No room ID returned' };
            }),
            catchError((error) => {
                return of({
                    success: false,
                    error: `Failed to create room: ${error.message || 'Unknown error'}`,
                });
            }),
        );
    }

    private handleSessionJoining(): Observable<SessionResult> {
        const accessCode = this.getAccessCode();
        if (!accessCode) {
            return of({ success: false, error: 'No access code provided for joining a session' });
        }

        const characterCreation = this.gameSessionSignal().characterCreation;
        const attributeModifier = characterCreation.attributeModifier as Attribute;

        const request: JoinRoomRequest = {
            roomId: accessCode,
            playerName: characterCreation.name,
            playerAvatar: characterCreation.avatar,
            attributeModifier,
            attributes: characterCreation.attributes,
        };

        // eslint-disable-next-line no-console
        console.log('[GameSessionService] Attempting to join room with access code:', accessCode);

        return this.waitingRoomGateway.joinRoom(request).pipe(
            map((result: RoomJoinedResult) => {
                // eslint-disable-next-line no-console
                console.log('[GameSessionService] Room join result:', result);

                if (result.isJoined) {
                    return { success: true, roomId: accessCode };
                }

                let errorMessage = 'Failed to join session';
                if (result.reason === RoomFailureReason.RoomNotFound) {
                    errorMessage = 'Room not found. Please check the access code.';
                } else if (result.reason === RoomFailureReason.RoomFull) {
                    errorMessage = 'Room is full. Please try another session.';
                }

                return { success: false, error: errorMessage };
            }),
            catchError((error) => {
                // eslint-disable-next-line no-console
                console.error('[GameSessionService] Error joining room:', error);
                return of({
                    success: false,
                    error: `Failed to join room: ${error.message || 'Connection error'}`,
                });
            }),
        );
    }
}
