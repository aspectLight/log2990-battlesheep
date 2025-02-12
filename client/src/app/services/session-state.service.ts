import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CharacterCreationHelper } from '@app/classes/character-creation-helper';
import { Character } from '@app/interfaces/character.interface';
import { CreateSessionDto } from '@app/interfaces/create-session.interface';
import { API_PATHS } from '@common/constants/api-paths';
import { AccessCodeDto } from '@common/dto/access-code.dto';
import { Observable, of, switchMap } from 'rxjs';
import { environment } from 'src/environments/environment';
@Injectable({
    providedIn: 'root',
})
export class SessionStateService {
    private session: CreateSessionDto | null = null;
    private CODE_PADDING_LENGTH = 4;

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
        return this.http.get<AccessCodeDto>(`${this.baseUrl}${API_PATHS.accessCode}`).pipe(
            switchMap((response) => {
                const formattedCode = String(response.code).padStart(this.CODE_PADDING_LENGTH, '0');
                this.setSessionToken(formattedCode);
                return of(formattedCode);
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
