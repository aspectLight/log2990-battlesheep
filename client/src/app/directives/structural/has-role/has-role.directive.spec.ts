import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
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
    let fixture: ComponentFixture<TestHostComponent>;
    let component: TestHostComponent;
    let userRoleServiceMock: jasmine.SpyObj<UserRoleService>;
    let roleSubject: BehaviorSubject<UserRole>;

    beforeEach(() => {
        roleSubject = new BehaviorSubject<UserRole>(UserRole.Participant);
        userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['isCreator', 'isParticipant'], { role$: roleSubject.asObservable() });

        TestBed.configureTestingModule({
            declarations: [HasRoleDirective, TestHostComponent],
            providers: [{ provide: UserRoleService, useValue: userRoleServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        component = fixture.componentInstance;
    });

    it('should show content when user has Creator role', () => {
        component.role = UserRole.Creator;

        userRoleServiceMock.isCreator.and.returnValue(true);
        userRoleServiceMock.isParticipant.and.returnValue(false);

        fixture.detectChanges();

        const divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).not.toBeNull();
        expect(divElement.textContent).toContain('Content to show when user has role');
    });

    it('should handle unknown role type', () => {
        component.role = 'unknown_role' as UserRole;

        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(false);

        fixture.detectChanges();

        const divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).toBeNull();
    });

    it('should update view when role changes via input', () => {
        component.role = UserRole.Creator;
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(false);
        fixture.detectChanges();

        let divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).toBeNull();

        component.role = UserRole.Participant;
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(true);

        fixture.detectChanges();

        divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).not.toBeNull();
    });
});
