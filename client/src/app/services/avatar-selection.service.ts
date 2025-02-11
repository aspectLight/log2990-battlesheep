import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_PATHS } from '@common/constants/api-paths';
import { CharacterAvatarDto } from '@common/dto/character-avatar.dto';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class AvatarSelectionService {
    private baseUrl = `${environment.serverUrl}${API_PATHS.avatars}`;

    constructor(private http: HttpClient) {}

    getAvailableAvatars(): Observable<CharacterAvatarDto[]> {
        return this.http.get<CharacterAvatarDto[]>(this.baseUrl);
    }
}
