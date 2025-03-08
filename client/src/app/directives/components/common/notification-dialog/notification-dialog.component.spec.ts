import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationService } from '@app/services/notification/notification.service';
import { NotificationDialogComponent } from './notification-dialog.component';

describe('NotificationDialogComponent', () => {
    let component: NotificationDialogComponent;
    let fixture: ComponentFixture<NotificationDialogComponent>;
    let mockNotificationService: jasmine.SpyObj<NotificationService>;

    beforeEach(async () => {
        mockNotificationService = jasmine.createSpyObj('NotificationService', ['clearNotification'], {
            notification: jasmine.createSpy('notification').and.returnValue(null),
        });

        await TestBed.configureTestingModule({
            imports: [NotificationDialogComponent],
            providers: [{ provide: NotificationService, useValue: mockNotificationService }],
        }).compileComponents();

        fixture = TestBed.createComponent(NotificationDialogComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should call clearNotification when dismissNotification is called', () => {
        component.dismissNotification();
        expect(mockNotificationService.clearNotification).toHaveBeenCalled();
    });
});
