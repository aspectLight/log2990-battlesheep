import { Injectable, inject } from '@angular/core';
import { STORAGE_KEYS, STORAGE_VALUES } from '@app/constants/game-ui.constants';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { LobbyFacadeService } from './lobby/lobby-facade.service';

@Injectable({
    providedIn: 'root',
})
export class PageRefreshService {
    private readonly lobbyFacade = inject(LobbyFacadeService);

    isPageRefreshed(): boolean {
        return sessionStorage.getItem(STORAGE_KEYS.pageVisited) === STORAGE_VALUES.visited;
    }

    markPageAsVisited(): void {
        sessionStorage.setItem(STORAGE_KEYS.pageVisited, STORAGE_VALUES.visited);
    }

    removePageVisitedFlag(): void {
        sessionStorage.removeItem(STORAGE_KEYS.pageVisited);
    }

    handlePageRefresh(): Observable<void> {
        this.removePageVisitedFlag();
        return this.leaveRoom();
    }

    private leaveRoom(): Observable<void> {
        const roomId = this.lobbyFacade.roomId();
        if (!roomId) {
            return of(void 0);
        }

        return this.lobbyFacade.leaveRoom(roomId).pipe(catchError(() => of(void 0)));
    }
}
