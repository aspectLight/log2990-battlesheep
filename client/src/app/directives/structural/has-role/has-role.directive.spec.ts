import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UserRole } from '@app/enums/connection.enum';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { BehaviorSubject } from 'rxjs';
import { HasRoleDirective } from './has-role.directive';

@Component({
    template: `
        <div *appHasRole="role">Content to show when user has role</div>
        <ng-template #noRoleRef>No access content</ng-template>
    `,
})
class TestHostComponent {
    role: UserRole | null | string = UserRole.Creator;
}

describe('HasRoleDirective', () => {
    let userRoleServiceMock: jasmine.SpyObj<UserRoleService>;
    let roleSubject: BehaviorSubject<UserRole>;

    beforeEach(() => {
        roleSubject = new BehaviorSubject<UserRole>(UserRole.Participant);
        userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['isCreator', 'isParticipant'], { role$: roleSubject.asObservable() });

        TestBed.configureTestingModule({
            declarations: [HasRoleDirective, TestHostComponent],
            providers: [{ provide: UserRoleService, useValue: userRoleServiceMock }],
        }).compileComponents();
    });
});
