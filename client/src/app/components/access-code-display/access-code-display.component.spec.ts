import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionStateService } from '@app/services/session-state.service';
import { of } from 'rxjs';
import { AccessCodeDisplayComponent } from './access-code-display.component';

describe('AccessCodeDisplayComponent', () => {
    let component: AccessCodeDisplayComponent;
    let fixture: ComponentFixture<AccessCodeDisplayComponent>;
    let sessionStateService: jasmine.SpyObj<SessionStateService>;

    beforeEach(async () => {
        const spy = jasmine.createSpyObj('SessionStateService', ['fetchAndSaveSessionToken', 'submitSessionCreationRequest']);

        spy.fetchAndSaveSessionToken.and.returnValue(of('1234'));
        spy.submitSessionCreationRequest.and.stub();

        await TestBed.configureTestingModule({
            imports: [AccessCodeDisplayComponent],
            providers: [{ provide: SessionStateService, useValue: spy }],
        }).compileComponents();

        fixture = TestBed.createComponent(AccessCodeDisplayComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();

        sessionStateService = TestBed.inject(SessionStateService) as jasmine.SpyObj<SessionStateService>;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should call fetchAndSaveSessionToken and set accessCode', () => {
        expect(sessionStateService.fetchAndSaveSessionToken).toHaveBeenCalled();
        expect(component.accessCode).toBe('1234');
    });

    it('should call submitSessionCreationRequest', () => {
        expect(sessionStateService.submitSessionCreationRequest).toHaveBeenCalled();
    });

    it('should call navigator.clipboard.writeText with the accessCode when copyToClipboard is called', async () => {
        const mockClipboardWriteText = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());

        component.accessCode = '1234';
        component.copyToClipboard();

        expect(mockClipboardWriteText).toHaveBeenCalledWith('1234');
    });

    it('should not call navigator.clipboard.writeText if accessCode is null', async () => {
        const mockClipboardWriteText = spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());

        component.accessCode = null;
        component.copyToClipboard();

        expect(mockClipboardWriteText).not.toHaveBeenCalled();
    });
});
