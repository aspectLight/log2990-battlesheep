import { Injectable, OnDestroy } from '@angular/core';
import { UserRole } from '@app/enums/connection.enum';
import { BehaviorSubject, Observable, map } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UserRoleService implements OnDestroy {
    readonly role$: Observable<UserRole>;
    readonly isCreator$: Observable<boolean>;
    readonly isParticipant$: Observable<boolean>;

    private readonly roleSubject: BehaviorSubject<UserRole>;

    constructor() {
        this.roleSubject = new BehaviorSubject<UserRole>(UserRole.Participant);
        this.role$ = this.roleSubject.asObservable();
        this.isCreator$ = this.role$.pipe(map((role) => role === UserRole.Creator));
        this.isParticipant$ = this.role$.pipe(map((role) => role === UserRole.Participant));
    }

    ngOnDestroy(): void {
        this.roleSubject.complete();
    }

    setCreator(): void {
        this.roleSubject.next(UserRole.Creator);
    }

    setParticipant(): void {
        this.roleSubject.next(UserRole.Participant);
    }

    isCreator(): boolean {
        return this.roleSubject.value === UserRole.Creator;
    }

    isParticipant(): boolean {
        return this.roleSubject.value === UserRole.Participant;
    }

    hasRole(role: UserRole): boolean {
        return this.roleSubject.value === role;
    }

    hasRole$(role: UserRole): Observable<boolean> {
        return this.role$.pipe(map((currentRole) => currentRole === role));
    }
}
