import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SocketService } from '@app/services/socket.service';
import { SessionJoinedDto } from '@common/dtos/session/session.dto';
import { of } from 'rxjs';

import { JoinSessionPageComponent } from './join-game-page.component';

describe('JoinGamePageComponent', () => {
    let component: JoinSessionPageComponent;
    let fixture: ComponentFixture<JoinSessionPageComponent>;
    let socketServiceMock: jasmine.SpyObj<SocketService>;
    let routerMock: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        socketServiceMock = jasmine.createSpyObj('SocketService', ['joinSession', 'onSessionJoined']);
        routerMock = jasmine.createSpyObj('Router', ['navigate']);

        // Mock successful response
        socketServiceMock.onSessionJoined.and.returnValue(
            of({
                success: true,
                playersData: [],
            } as SessionJoinedDto),
        );

        await TestBed.configureTestingModule({
            imports: [JoinSessionPageComponent, ReactiveFormsModule],
            providers: [
                { provide: SocketService, useValue: socketServiceMock },
                { provide: Router, useValue: routerMock },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(JoinSessionPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should have invalid form when access code is missing', () => {
        expect(component.joinForm.valid).toBeFalsy();
    });

    it('should have invalid form when access code format is incorrect', () => {
        component.joinForm.controls.accessCode.setValue('123');
        expect(component.joinForm.valid).toBeFalsy();

        component.joinForm.controls.accessCode.setValue('12345');
        expect(component.joinForm.valid).toBeFalsy();

        component.joinForm.controls.accessCode.setValue('abcd');
        expect(component.joinForm.valid).toBeFalsy();
    });

    it('should have valid form when access code format is correct', () => {
        component.joinForm.controls.accessCode.setValue('1234');
        expect(component.joinForm.valid).toBeTruthy();
    });

    it('should call joinSession and navigate when form is valid and submission succeeds', () => {
        component.joinForm.controls.accessCode.setValue('1234');
        component.submitForm();

        expect(socketServiceMock.joinSession).toHaveBeenCalled();
        expect(routerMock.navigate).toHaveBeenCalledWith(['/player-waiting-room', '1234']);
    });

    it('should set error message when session joining fails', () => {
        // Mock failed response
        socketServiceMock.onSessionJoined.and.returnValue(
            of({
                success: false,
                message: 'Error message',
            }),
        );

        component.joinForm.controls.accessCode.setValue('1234');
        component.submitForm();

        expect(socketServiceMock.joinSession).toHaveBeenCalled();
        expect(component.errorMessage$.getValue()).toBe('Error message');
    });
});
