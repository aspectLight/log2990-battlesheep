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
        // Créer les mocks pour les dépendances injectées
        roleSubject = new BehaviorSubject<UserRole>(UserRole.Participant);
        userRoleServiceMock = jasmine.createSpyObj('UserRoleService', ['isCreator', 'isParticipant'], { role$: roleSubject.asObservable() });

        TestBed.configureTestingModule({
            declarations: [HasRoleDirective, TestHostComponent],
            providers: [{ provide: UserRoleService, useValue: userRoleServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        component = fixture.componentInstance;
    });

    it('should create an instance via component', () => {
        fixture.detectChanges();
        const directive = fixture.debugElement.injector.get(HasRoleDirective);
        expect(directive).toBeTruthy();
    });

    it('should show content when user has Creator role', () => {
        // Set up the role in the component
        component.role = UserRole.Creator;

        // Mock the service response
        userRoleServiceMock.isCreator.and.returnValue(true);
        userRoleServiceMock.isParticipant.and.returnValue(false);

        // Detect changes
        fixture.detectChanges();

        // Verify the content is visible
        const divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).not.toBeNull();
        expect(divElement.textContent).toContain('Content to show when user has role');
    });

    it('should hide content when user does not have Creator role', () => {
        // Set up the role in the component
        component.role = UserRole.Creator;

        // Mock the service response
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(false);

        // Detect changes
        fixture.detectChanges();

        // Verify the content is not visible
        const divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).toBeNull();
    });

    it('should show content when user has Participant role', () => {
        // Set up the role in the component
        component.role = UserRole.Participant;

        // Mock the service response
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(true);

        // Detect changes
        fixture.detectChanges();

        // Verify the content is visible
        const divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).not.toBeNull();
        expect(divElement.textContent).toContain('Content to show when user has role');
    });

    it('should hide content when user does not have Participant role', () => {
        // Set up the role in the component
        component.role = UserRole.Participant;

        // Mock the service response
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(false);

        // Detect changes
        fixture.detectChanges();

        // Verify the content is not visible
        const divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).toBeNull();
    });

    it('should handle role as a string input', () => {
        // Set up the role in the component as string
        component.role = 'creator' as UserRole;

        // Mock the service response
        userRoleServiceMock.isCreator.and.returnValue(true);
        userRoleServiceMock.isParticipant.and.returnValue(false);

        // Detect changes
        fixture.detectChanges();

        // Verify the content is visible
        const divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).not.toBeNull();
    });

    it('should update view when role changes through subscription', () => {
        // Set up initial state
        component.role = UserRole.Creator;
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(false);
        fixture.detectChanges();

        // Verify content is hidden initially
        let divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).toBeNull();

        // Change the service response
        userRoleServiceMock.isCreator.and.returnValue(true);
        userRoleServiceMock.isParticipant.and.returnValue(false);

        // Emit new role value to trigger subscription
        roleSubject.next(UserRole.Creator);
        fixture.detectChanges();

        // Verify content is now visible
        divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).not.toBeNull();
    });

    it('should clean up subscription on destroy', () => {
        // Create the component initially
        fixture.detectChanges();

        // Create a spy on the subscription's unsubscribe method
        const directive = fixture.debugElement.injector.get(HasRoleDirective);
        const unsubscribeSpy = spyOn<any>(directive['subscription'], 'unsubscribe');

        // Trigger component destruction
        fixture.destroy();

        // Verify unsubscribe was called
        expect(unsubscribeSpy).toHaveBeenCalled();
    });

    // Test pour le cas où updateView() est appelé avec le même état
    it('should not change view if access state remains the same', () => {
        // Configuration initiale - avec accès
        component.role = UserRole.Creator;
        userRoleServiceMock.isCreator.and.returnValue(true);
        userRoleServiceMock.isParticipant.and.returnValue(false);
        fixture.detectChanges();

        // Espionner viewContainer.createEmbeddedView
        const directive = fixture.debugElement.injector.get(HasRoleDirective);
        const createSpy = spyOn<any>(directive['viewContainer'], 'createEmbeddedView').and.callThrough();

        // Appeler à nouveau updateView() sans changer l'état
        roleSubject.next(UserRole.Creator);
        fixture.detectChanges();

        // Vérifier que createEmbeddedView n'a pas été appelé une seconde fois
        expect(createSpy).not.toHaveBeenCalled();
    });

    // Test pour le cas où la vue est déjà cachée et reste cachée
    it('should not change view if access is already denied', () => {
        // Configuration initiale - sans accès
        component.role = UserRole.Creator;
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(false);
        fixture.detectChanges();

        // Espionner viewContainer.clear
        const directive = fixture.debugElement.injector.get(HasRoleDirective);
        const clearSpy = spyOn<any>(directive['viewContainer'], 'clear').and.callThrough();

        // Appeler à nouveau updateView() sans changer l'état
        roleSubject.next(UserRole.Creator);
        fixture.detectChanges();

        // Vérifier que clear n'a pas été appelé une seconde fois
        expect(clearSpy).not.toHaveBeenCalled();
    });

    // Test pour le cas où updateView est appelé avec un rôle inconnu
    it('should handle unknown role type', () => {
        // Définir un rôle qui n'est ni Creator ni Participant
        component.role = 'unknown_role' as UserRole;

        // S'assurer que les méthodes de vérification retournent false
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(false);

        // Detect changes and trigger updateView
        fixture.detectChanges();

        // Verify the content is not visible (hasAccess should be false)
        const divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).toBeNull();
    });

    // Test avec null
    it('should handle null input gracefully', () => {
        // Assign null value
        component.role = null;

        // Detect changes
        fixture.detectChanges();

        // Verify the content is not visible
        const divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).toBeNull();
    });

    // Test pour le changement de rôle après l'initialisation
    it('should update view when role changes via input', () => {
        // Initial role
        component.role = UserRole.Creator;
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(false);
        fixture.detectChanges();

        // Verify content is hidden initially
        let divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).toBeNull();

        // Change role and allow access
        component.role = UserRole.Participant;
        userRoleServiceMock.isCreator.and.returnValue(false);
        userRoleServiceMock.isParticipant.and.returnValue(true);

        // Detect changes to trigger updateView via input setter
        fixture.detectChanges();

        // Verify content is now visible
        divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).not.toBeNull();
    });

    // Test pour vérifier le changement d'état de visible à caché
    it('should hide view when access is revoked', () => {
        // Initial state - with access
        component.role = UserRole.Creator;
        userRoleServiceMock.isCreator.and.returnValue(true);
        userRoleServiceMock.isParticipant.and.returnValue(false);
        fixture.detectChanges();

        // Verify content is visible initially
        let divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).not.toBeNull();

        // Revoke access
        userRoleServiceMock.isCreator.and.returnValue(false);

        // Emit role change to trigger update
        roleSubject.next(UserRole.Creator);
        fixture.detectChanges();

        // Verify content is now hidden
        divElement = fixture.nativeElement.querySelector('div');
        expect(divElement).toBeNull();
    });
});
