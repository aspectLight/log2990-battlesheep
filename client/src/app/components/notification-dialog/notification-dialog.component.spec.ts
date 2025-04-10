/* import { provideZoneChangeDetection, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationType } from '@app/enums/connection.enum';
import { NotificationContextType } from '@app/enums/notification.enum';
import { NotificationMessage } from '@app/interfaces/session.interface';
import { NotificationService } from '@app/services/notification/notification.service';
import { NotificationDialogComponent } from './notification-dialog.component';

fdescribe('NotificationDialogComponent', () => {
    let component: NotificationDialogComponent;
    let fixture: ComponentFixture<NotificationDialogComponent>;
    let mockNotificationService: jasmine.SpyObj<NotificationService>;

    const mockNotification: NotificationMessage = {
        title: 'Test Title',
        message: 'Test Message',
        type: NotificationType.Info,
        dismissable: true,
        modal: false,
    };

    beforeEach(async () => {
        mockNotificationService = jasmine.createSpyObj('NotificationService', ['clearNotification', 'confirmAction', 'cancelAction'], {
            notification: signal(mockNotification),
        });

        await TestBed.configureTestingModule({
            imports: [NotificationDialogComponent],
            providers: [{ provide: NotificationService, useValue: mockNotificationService }, provideZoneChangeDetection({ eventCoalescing: false })],
        }).compileComponents();

        fixture = TestBed.createComponent(NotificationDialogComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should have access to the notification service', () => {
        expect(component.notificationService).toBe(mockNotificationService);
    });

    it('should display the notification from the service', () => {
        const titleElement = fixture.nativeElement.querySelector('#notification-title');
        const messageElement = fixture.nativeElement.querySelector('#notification-content');

        expect(titleElement.textContent).toContain(mockNotification.title);
        expect(messageElement.textContent).toContain(mockNotification.message);
    });

    it('should call clearNotification when dismiss button is clicked', () => {
        const dismissButton = fixture.nativeElement.querySelector('.dismiss-button');
        dismissButton.click();

        expect(mockNotificationService.clearNotification).toHaveBeenCalledTimes(1);
    });

    it('should call dismissNotification method when dismiss button is clicked', () => {
        spyOn(component, 'dismissNotification');

        const dismissButton = fixture.nativeElement.querySelector('.dismiss-button');
        dismissButton.click();

        expect(component.dismissNotification).toHaveBeenCalledTimes(1);
    });

    it('should not display notification when notification is null', () => {
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage | null>).set(null);
        fixture.detectChanges();

        const notificationElement = fixture.nativeElement.querySelector('.notification-overlay');
        expect(notificationElement).toBeNull();
    });

    it('should apply the correct CSS class based on notification type', () => {
        // Info type
        const infoNotification: NotificationMessage = { ...mockNotification, type: NotificationType.Info };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(infoNotification);
        fixture.detectChanges();

        let notificationElement = fixture.nativeElement.querySelector('.notification-type-info');
        expect(notificationElement).not.toBeNull();

        // Error type
        const errorNotification: NotificationMessage = { ...mockNotification, type: NotificationType.Error };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(errorNotification);
        fixture.detectChanges();

        notificationElement = fixture.nativeElement.querySelector('.notification-type-error');
        expect(notificationElement).not.toBeNull();

        // Warning type
        const warningNotification: NotificationMessage = { ...mockNotification, type: NotificationType.Warning };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(warningNotification);
        fixture.detectChanges();

        notificationElement = fixture.nativeElement.querySelector('.notification-type-warning');
        expect(notificationElement).not.toBeNull();
    });

    it('should not show dismiss button when notification is not dismissable', () => {
        const nonDismissableNotification: NotificationMessage = { ...mockNotification, dismissable: false };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(nonDismissableNotification);
        fixture.detectChanges();

        const dismissButton = fixture.nativeElement.querySelector('.dismiss-button');
        expect(dismissButton).toBeNull();
    });

    it('should apply modal class when notification.modal is true', () => {
        const modalNotification: NotificationMessage = { ...mockNotification, modal: true };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(modalNotification);
        fixture.detectChanges();

        const dialogElement = fixture.nativeElement.querySelector('.modal');
        expect(dialogElement).not.toBeNull();

        const nonModalNotification: NotificationMessage = { ...mockNotification, modal: false };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(nonModalNotification);
        fixture.detectChanges();

        const nonModalDialog = fixture.nativeElement.querySelector('.modal');
        expect(nonModalDialog).toBeNull();
    });

    it('should dismiss notification when Escape key is pressed and notification is dismissable', () => {
        spyOn(component, 'dismissNotification');

        const dialogElement = fixture.nativeElement.querySelector('.notification-overlay');
        const event = new KeyboardEvent('keydown', { key: 'Escape' });
        dialogElement.dispatchEvent(event);

        expect(component.dismissNotification).toHaveBeenCalledTimes(1);
    });

    it('should not dismiss notification when Escape key is pressed and notification is not dismissable', () => {
        const nonDismissableNotification: NotificationMessage = { ...mockNotification, dismissable: false };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(nonDismissableNotification);
        fixture.detectChanges();

        spyOn(component, 'dismissNotification');

        const dialogElement = fixture.nativeElement.querySelector('.notification-overlay');
        const event = new KeyboardEvent('keydown', { key: 'Escape' });
        dialogElement.dispatchEvent(event);

        expect(component.dismissNotification).not.toHaveBeenCalled();
    });

    it('should not dismiss notification when a key other than Escape is pressed', () => {
        spyOn(component, 'dismissNotification');

        const dialogElement = fixture.nativeElement.querySelector('.notification-overlay');
        const event = new KeyboardEvent('keydown', { key: 'Enter' });
        dialogElement.dispatchEvent(event);

        expect(component.dismissNotification).not.toHaveBeenCalled();
    });

    it('should prevent click event propagation when clicking on notification container', () => {
        spyOn(component, 'dismissNotification');

        // First verify clicking on overlay calls dismissNotification
        const dialogElement = fixture.nativeElement.querySelector('.notification-overlay');
        dialogElement.click();
        expect(component.dismissNotification).toHaveBeenCalledTimes(1);

        // Reset spy
        (component.dismissNotification as jasmine.Spy).calls.reset();

        // Now verify clicking on container doesn't call dismissNotification
        const containerElement = fixture.nativeElement.querySelector('.notification-container');
        const event = new MouseEvent('click', { bubbles: true });
        containerElement.dispatchEvent(event);

        expect(component.dismissNotification).not.toHaveBeenCalled();
    });

    it('should call confirmAction when confirm button is clicked', () => {
        const confirmableNotification: NotificationMessage = {
            ...mockNotification,
            confirmable: true,
            confirmText: 'Yes',
            cancelText: 'No',
        };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(confirmableNotification);
        fixture.detectChanges();

        const confirmButton = fixture.nativeElement.querySelector('.confirm-button');
        confirmButton.click();

        expect(mockNotificationService.confirmAction).toHaveBeenCalledTimes(1);
    });

    it('should call cancelAction when cancel button is clicked', () => {
        const confirmableNotification: NotificationMessage = {
            ...mockNotification,
            confirmable: true,
            confirmText: 'Yes',
            cancelText: 'No',
        };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(confirmableNotification);
        fixture.detectChanges();

        const cancelButton = fixture.nativeElement.querySelector('.cancel-button');
        cancelButton.click();

        expect(mockNotificationService.cancelAction).toHaveBeenCalledTimes(1);
    });

    it('should display custom confirm and cancel text when provided', () => {
        const confirmableNotification: NotificationMessage = {
            ...mockNotification,
            confirmable: true,
            confirmText: 'Custom Confirm',
            cancelText: 'Custom Cancel',
        };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(confirmableNotification);
        fixture.detectChanges();

        const confirmButton = fixture.nativeElement.querySelector('.confirm-button');
        const cancelButton = fixture.nativeElement.querySelector('.cancel-button');

        expect(confirmButton.textContent.trim()).toBe('Custom Confirm');
        expect(cancelButton.textContent.trim()).toBe('Custom Cancel');
    });

    it('should correctly identify a victory notification', () => {
        const victoryNotification: NotificationMessage = {
            ...mockNotification,
            contextType: NotificationContextType.Victory,
        };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(victoryNotification);

        expect(component.isVictoryNotification()).toBeTrue();

        const nonVictoryNotification: NotificationMessage = {
            ...mockNotification,
            contextType: NotificationContextType.Game,
        };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(nonVictoryNotification);

        expect(component.isVictoryNotification()).toBeFalse();
    });

    it('should show confetti component when notification is victory type', () => {
        const victoryNotification: NotificationMessage = {
            ...mockNotification,
            contextType: NotificationContextType.Victory,
        };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(victoryNotification);
        fixture.detectChanges();

        const confettiComponent = fixture.nativeElement.querySelector('app-confetti');
        expect(confettiComponent.getAttribute('ng-reflect-active')).toBe('true');
    });

    it('should not show confetti when notification is not victory type', () => {
        const nonVictoryNotification: NotificationMessage = {
            ...mockNotification,
            contextType: NotificationContextType.Game,
        };
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(nonVictoryNotification);
        fixture.detectChanges();

        const confettiComponent = fixture.nativeElement.querySelector('app-confetti');
        expect(confettiComponent.getAttribute('ng-reflect-active')).toBe('false');
    });
});
*/
