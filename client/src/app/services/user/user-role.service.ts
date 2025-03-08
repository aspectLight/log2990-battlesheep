import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';

export enum UserRole {
    Creator = 'creator',
    Participant = 'participant',
    Admin = 'admin',
}

@Injectable({
    providedIn: 'root',
})
export class UserRoleService {
    readonly role$: Observable<UserRole>;
    readonly isCreator$: Observable<boolean>;
    readonly isParticipant$: Observable<boolean>;
    readonly isAdmin$: Observable<boolean>;

    private readonly roleSubject: BehaviorSubject<UserRole>;

    constructor() {
        this.roleSubject = new BehaviorSubject<UserRole>(UserRole.Participant);
        this.role$ = this.roleSubject.asObservable();
        this.isCreator$ = this.role$.pipe(map((role) => role === UserRole.Creator));
        this.isParticipant$ = this.role$.pipe(map((role) => role === UserRole.Participant));
        this.isAdmin$ = this.role$.pipe(map((role) => role === UserRole.Admin));
    }

    setCreator(): void {
        this.roleSubject.next(UserRole.Creator);
    }

    setParticipant(): void {
        this.roleSubject.next(UserRole.Participant);
    }

    setAdmin(): void {
        this.roleSubject.next(UserRole.Admin);
    }

    isCreator(): boolean {
        return this.roleSubject.value === UserRole.Creator;
    }

    isParticipant(): boolean {
        return this.roleSubject.value === UserRole.Participant;
    }

    isAdmin(): boolean {
        return this.roleSubject.value === UserRole.Admin;
    }

    hasRole(role: UserRole): boolean {
        return this.roleSubject.value === role;
    }

    hasRole$(role: UserRole): Observable<boolean> {
        return this.role$.pipe(map((currentRole) => currentRole === role));
    }
}
