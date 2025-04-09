import { computed, inject, Injectable, OnDestroy, Signal, signal } from '@angular/core';
import { ROUTES } from '@app/constants/routes.constants';
import { UserRole } from '@app/enums/session.enum';
import { NavigationRequest } from '@app/interfaces/player/player-state.interface';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class SessionStateService implements OnDestroy {
    readonly hasRoom: Signal<boolean>;
    readonly sessionErrorMessage: Signal<string | null>;
    readonly sessionLoading: Signal<boolean>;
    readonly errorReason: Signal<RoomFailureReason | null>;
    readonly userRole: Signal<UserRole>;

    private readonly sessionErrorMessageSignal = signal<string | null>(null);
    private readonly sessionLoadingSignal = signal<boolean>(false);
    private readonly errorReasonSignal = signal<RoomFailureReason | null>(null);
    private readonly destroy$ = new Subject<void>();
    private readonly navigationRequest = new Subject<NavigationRequest>();

    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly userRoleService = inject(UserRoleService);

    constructor() {
        this.hasRoom = computed(() => this.lobbyFacade.roomId() !== null);
        this.sessionErrorMessage = computed(() => this.sessionErrorMessageSignal());
        this.sessionLoading = computed(() => this.sessionLoadingSignal());
        this.errorReason = computed(() => this.errorReasonSignal());
        this.userRole = computed(() => (this.userRoleService.isCreator() ? UserRole.Creator : UserRole.Participant));
    }

    getNavigationRequests(): Observable<NavigationRequest> {
        return this.navigationRequest.asObservable();
    }

    getReturnRoute(): string {
        return this.getTargetRouteBasedOnRole();
    }

    getWaitingRoomRoute(): string {
        return ROUTES.waitingRoom;
    }

    getRoomId(): string | null {
        return this.lobbyFacade.roomId();
    }

    getCurrentPlayerId(): string | null {
        return this.lobbyFacade.currentPlayerId();
    }

    setSessionLoading(isLoading: boolean): void {
        this.sessionLoadingSignal.set(isLoading);
    }

    setSessionError(errorMessage: string | null): void {
        this.sessionErrorMessageSignal.set(errorMessage);
    }

    setErrorReason(reason: RoomFailureReason | null): void {
        this.errorReasonSignal.set(reason);
    }

    processErrorReason(errorMessage: string): void {
        if (errorMessage.includes(RoomFailureReason.RoomFull)) {
            this.errorReasonSignal.set(RoomFailureReason.RoomFull);
        } else if (errorMessage.includes(RoomFailureReason.RoomLocked)) {
            this.errorReasonSignal.set(RoomFailureReason.RoomLocked);
        } else {
            this.errorReasonSignal.set(null);
        }
    }

    resetState(): void {
        this.sessionLoadingSignal.set(false);
        this.sessionErrorMessageSignal.set(null);
        this.errorReasonSignal.set(null);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private getTargetRouteBasedOnRole(): string {
        return this.userRoleService.isCreator() ? ROUTES.games : ROUTES.joinSession;
    }
}
