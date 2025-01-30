import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CharacterAvatar } from '@app/interfaces/character-avatar';
import { API_PATHS } from '@common/constants/api-paths';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class AvatarSelectionService {
    private baseUrl = `${environment.serverUrl}${API_PATHS.avatars}`;

    constructor(private http: HttpClient) {}

    getAvailableAvatars(): Observable<CharacterAvatar[]> {
        return this.http.get<CharacterAvatar[]>(this.baseUrl);
    }
}
