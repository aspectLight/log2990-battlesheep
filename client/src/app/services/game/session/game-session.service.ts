import { Injectable, OnDestroy, signal } from '@angular/core';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import { PlayerGateway } from '@app/services/gateway/player.gateway';
import { WaitingRoomGateway } from '@app/services/gateway/waiting-room.gateway';
import { UserRoleService } from '@app/services/user/user-role.service';
import { DEFAULT_CHARACTER } from '@app/shared/constants/avatars.constant';
import { CharacterSessionBuilder, GameSessionBuilder } from '@app/shared/interfaces/sprint2';
import { CreateRoomRequest, JoinRoomRequest, RoomCreatedResult, RoomFailureReason, RoomJoinedResult } from '@common/dto/events/waiting-room-events';
import { Attribute } from '@common/enums/attribute.enum';
import { Observable, catchError, finalize, map, of, switchMap, tap, throwError } from 'rxjs';

const errorMessages = {
    roomCreationInProgress: 'Room creation already in progress',
    missingAttributeModifier: 'Attribute modifier must be selected before creating a room',
    noRoomId: 'Failed to create room: No room ID returned',
    unknownError: 'Unknown error',
    noValidRole: 'No valid user role assigned',
    noAccessCode: 'No access code provided for joining a session',
    connectionError: 'Connection error',
    joinFailure: 'Failed to join session',
    roomNotFound: 'Room not found. Please check the access code.',
    roomFull: 'Room is full. Please try another session.',
    avatarTaken: 'Cet avatar est déjà utilisé par un autre joueur',
};

const SESSION_PROPS = {
    gameId: 'gameId',
    accessCode: 'accessCode',
    characterCreation: 'characterCreation',
} as const;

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
        private readonly playerGateway: PlayerGateway,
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
        this.updateSessionProperty(SESSION_PROPS.gameId, gameId);
    }

    setAccessCode(accessCode: string): void {
        this.updateSessionProperty(SESSION_PROPS.accessCode, accessCode);
    }

    setCharacterCreation(characterCreation: CharacterSessionBuilder): void {
        this.updateSessionProperty(SESSION_PROPS.characterCreation, characterCreation);
    }

    resetCharacterCreation(): void {
        this.updateSessionProperty(SESSION_PROPS.characterCreation, DEFAULT_CHARACTER);
    }

    resetSession(): void {
        this.gameSessionSignal.set({ ...this.defaultSession });
        this.disconnect();
    }

    createRoom(): Observable<RoomCreatedResult> {
        if (this.isRoomCreationInProgress) {
            return throwError(() => new Error(errorMessages.roomCreationInProgress));
        }

        this.isRoomCreationInProgress = true;

        const characterCreation = this.gameSessionSignal().characterCreation;

        if (!this.validateAttributeModifier(characterCreation)) {
            this.isRoomCreationInProgress = false;
            return throwError(() => new Error(errorMessages.missingAttributeModifier));
        }

        const createRoomPayload = this.buildCreateRoomRequest(characterCreation);

        return this.executeRoomCreation(createRoomPayload);
    }

    handleSessionBasedOnRole(): Observable<SessionResult> {
        if (this.userRoleService.isCreator()) {
            return this.handleSessionCreation();
        } else if (this.userRoleService.isParticipant()) {
            return this.handleSessionJoining();
        }
        return of({ success: false, error: errorMessages.noValidRole });
    }

    ngOnDestroy(): void {
        this.disconnect();
    }

    private validateAttributeModifier(character: CharacterSessionBuilder): boolean {
        return !!character.attributeModifier;
    }

    private buildCreateRoomRequest(character: CharacterSessionBuilder): CreateRoomRequest {
        return {
            gameId: this.getGameId(),
            hostName: character.name,
            hostAvatar: character.avatar,
            attributeModifier: character.attributeModifier as Attribute,
            attributes: character.attributes,
        };
    }

    private executeRoomCreation(payload: CreateRoomRequest): Observable<RoomCreatedResult> {
        return this.waitingRoomGateway.createRoom(payload).pipe(
            tap((result) => {
                if (result.roomId) {
                    this.updateSessionProperty('gameId', result.roomId);
                    this.playerGateway.setUserId(result.player.id);
                }
            }),
            map((result) => {
                this.setAccessCode(result.roomId);
                return result;
            }),
            finalize(() => {
                this.isRoomCreationInProgress = false;
            }),
        );
    }

    private updateSessionProperty<K extends keyof GameSessionBuilder>(key: K, value: GameSessionBuilder[K]): void {
        const currentSession = this.gameSessionSignal();
        this.gameSessionSignal.set({ ...currentSession, [key]: value });
    }

    private handleSessionCreation(): Observable<SessionResult> {
        return this.createRoom().pipe(map(this.processRoomCreationResult), catchError(this.handleRoomCreationError));
    }

    private processRoomCreationResult(result: RoomCreatedResult): SessionResult {
        if (result.roomId) {
            return { success: true, roomId: result.roomId };
        }
        return { success: false, error: errorMessages.noRoomId };
    }

    private handleRoomCreationError(error: Error): Observable<SessionResult> {
        return of({
            success: false,
            error: `Failed to create room: ${error.message || errorMessages.unknownError}`,
        });
    }

    private handleSessionJoining(): Observable<SessionResult> {
        const accessCode = this.getAccessCode();
        if (!accessCode) {
            return of({ success: false, error: errorMessages.noAccessCode });
        }

        const joinRoomPayload = this.buildJoinRoomRequest(accessCode);

        return this.executeRoomJoining(joinRoomPayload);
    }

    private buildJoinRoomRequest(accessCode: string): JoinRoomRequest {
        const characterCreation = this.gameSessionSignal().characterCreation;

        return {
            roomId: accessCode,
            playerName: characterCreation.name,
            playerAvatar: characterCreation.avatar,
            attributeModifier: characterCreation.attributeModifier as Attribute,
            attributes: characterCreation.attributes,
        };
    }

    private executeRoomJoining(payload: JoinRoomRequest): Observable<SessionResult> {
        return this.waitingRoomGateway.verifyAccessCode(payload.roomId).pipe(
            switchMap((verifyResult) => {
                if (!verifyResult.isValid) {
                    return of({
                        success: false,
                        error: this.getJoinFailureMessage(verifyResult.reason),
                    });
                }

                return this.waitingRoomGateway.getRoomPlayers(payload.roomId).pipe(
                    switchMap((playersInfo) => {
                        if (!playersInfo || !playersInfo.players) {
                            return of({
                                success: false,
                                error: errorMessages.roomNotFound,
                            });
                        }

                        const avatarTaken = playersInfo.players.some((player) => player.avatar === payload.playerAvatar);
                        if (avatarTaken) {
                            return of({
                                success: false,
                                error: errorMessages.avatarTaken,
                            });
                        }

                        return this.waitingRoomGateway.joinRoom(payload).pipe(
                            map((result) => {
                                if (result.isJoined && result.players && result.players.length > 0) {
                                    const myPlayer = result.players.find((p) => p.name === payload.playerName);
                                    if (myPlayer) {
                                        this.playerGateway.setUserId(myPlayer.id);
                                    }
                                }
                                return this.processJoinRoomResult(result, payload.roomId);
                            }),
                        );
                    }),
                    catchError(() =>
                        of({
                            success: false,
                            error: errorMessages.roomNotFound,
                        }),
                    ),
                );
            }),
            catchError(this.handleJoinRoomError),
        );
    }

    private processJoinRoomResult(result: RoomJoinedResult, roomId: string): SessionResult {
        if (result.isJoined) {
            return { success: true, roomId };
        }

        return {
            success: false,
            error: this.getJoinFailureMessage(result.reason),
        };
    }

    private getJoinFailureMessage(reason?: RoomFailureReason): string {
        if (reason === RoomFailureReason.RoomNotFound) {
            return errorMessages.roomNotFound;
        }

        if (reason === RoomFailureReason.RoomFull) {
            return errorMessages.roomFull;
        }

        return errorMessages.joinFailure;
    }

    private handleJoinRoomError(error: Error): Observable<SessionResult> {
        return of({
            success: false,
            error: `Failed to join room: ${error.message || errorMessages.connectionError}`,
        });
    }
}
