import { Injectable, OnDestroy, signal } from '@angular/core';
import { SocketClientService } from '@app/services/communication/socket-client.service';
import { DEFAULT_CHARACTER } from '@app/shared/constants/avatars.constant';
import { CharacterCreation } from '@app/shared/interfaces/character.interface';
import { GameSessionBuilder } from '@app/shared/interfaces/game-session-builder.interface';

@Injectable({
    providedIn: 'root',
})
export class GameSessionService implements OnDestroy {
    private readonly gameSessionSignal = signal<GameSessionBuilder>({
        gameId: '',
        accessCode: '',
        characterCreation: DEFAULT_CHARACTER,
    });

    constructor(private readonly socketClient: SocketClientService) {}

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

    setCharacterCreation(characterCreation: CharacterCreation): void {
        const currentSession = this.gameSessionSignal();
        this.gameSessionSignal.set({ ...currentSession, characterCreation });
    }

    resetCharacterCreation(): void {
        const currentSession = this.gameSessionSignal();
        this.gameSessionSignal.set({ ...currentSession, characterCreation: DEFAULT_CHARACTER });
    }

    ngOnDestroy(): void {
        this.disconnect();
    }
}
