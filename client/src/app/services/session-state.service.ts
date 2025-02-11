import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CharacterCreationHelper } from '@app/classes/character-creation-helper';
import { API_PATHS } from '@common/constants/api-paths';
import { CreateSessionDto } from '@common/dto/session.dto';
import { Character } from '@common/interfaces/character';
import { Observable, of, switchMap } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class SessionStateService {
    private session: CreateSessionDto | null = null;

    private baseUrl = `${environment.serverUrl}${API_PATHS.sessions}`;

    constructor(
        private http: HttpClient,
        private characterCreationHelper: CharacterCreationHelper,
    ) {}

    resetSession(): void {
        this.session = null;
    }

    saveCharacter(character: Character): void {
        this.getSession().character = character;
    }

    getCharacter(): Character {
        return this.getSession().character;
    }

    resetCharacter(): void {
        this.getSession().character = this.initCharacter();
    }

    resetSessionGameId(): void {
        this.getSession().gameId = '';
    }

    saveSessionGameId(gameId: string): void {
        this.getSession().gameId = gameId;
    }

    submitSessionCreationRequest(): Observable<void> {
        return this.http.post<void>(this.baseUrl, this.getSession());
    }

    fetchAndSaveSessionToken(): Observable<string> {
        return this.http.get<{ token: string }>(`${this.baseUrl}${API_PATHS.accessCode}`).pipe(
            switchMap((response) => {
                this.setSessionToken(response.token);
                return of(response.token);
            }),
        );
    }

    private getSession(): CreateSessionDto {
        if (!this.session) {
            this.session = this.initSession();
        }
        return this.session;
    }

    private initSession(): CreateSessionDto {
        return {
            gameId: '',
            character: this.initCharacter(),
            sessionToken: '',
        };
    }

    private initCharacter(): Character {
        return this.characterCreationHelper.initCharacter();
    }

    private setSessionToken(sessionToken: string): void {
        this.getSession().sessionToken = sessionToken;
    }
}
