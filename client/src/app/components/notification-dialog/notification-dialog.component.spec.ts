import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NOTIFICATION_CONTEXT_CLASSES, NOTIFICATION_ICONS } from '@app/constants/notification.constants';
import { NotificationContextType, NotificationType } from '@app/enums/notification.enum';
import { NotificationMessage } from '@app/interfaces/ui/notification.interface';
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
            providers: [{ provide: NotificationService, useValue: mockNotificationService }],
        }).compileComponents();

        fixture = TestBed.createComponent(NotificationDialogComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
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

    it('should call the confirmAction method on the notification service when confirmAction is called', () => {
        // Call the component method
        component.confirmAction();

        // Verify the service method was called
        expect(mockNotificationService.confirmAction).toHaveBeenCalledTimes(1);
    });

    it('should call the cancelAction method on the notification service when cancelAction is called', () => {
        // Call the component method
        component.cancelAction();

        // Verify the service method was called
        expect(mockNotificationService.cancelAction).toHaveBeenCalledTimes(1);
    });

    it('should show confirm and cancel buttons when notification is confirmable', () => {
        // Create a confirmable notification
        const confirmableNotification: NotificationMessage = {
            ...mockNotification,
            confirmable: true,
            confirmText: 'Yes',
            cancelText: 'No',
        };

        // Set the notification
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(confirmableNotification);
        fixture.detectChanges();

        // Find the buttons
        const confirmButton = fixture.nativeElement.querySelector('.confirm-button');
        const cancelButton = fixture.nativeElement.querySelector('.cancel-button');

        // Verify they exist and have the right text
        expect(confirmButton).not.toBeNull();
        expect(cancelButton).not.toBeNull();
        expect(confirmButton.textContent.trim()).toBe('Yes');
        expect(cancelButton.textContent.trim()).toBe('No');

        // Test the click actions
        confirmButton.click();
        expect(mockNotificationService.confirmAction).toHaveBeenCalledTimes(1);

        cancelButton.click();
        expect(mockNotificationService.cancelAction).toHaveBeenCalledTimes(1);
    });

    it('should use default text for confirm and cancel buttons when not provided', () => {
        // Create a confirmable notification without custom button text
        const confirmableNotification: NotificationMessage = {
            ...mockNotification,
            confirmable: true,
        };

        // Set the notification
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(confirmableNotification);
        fixture.detectChanges();

        // Find the buttons
        const confirmButton = fixture.nativeElement.querySelector('.confirm-button');
        const cancelButton = fixture.nativeElement.querySelector('.cancel-button');

        // Verify default text
        expect(confirmButton.textContent.trim()).toBe('Confirmer');
        expect(cancelButton.textContent.trim()).toBe('Annuler');
    });

    it('should properly identify victory notifications', () => {
        // Test with a non-victory notification
        expect(component.isVictoryNotification()).toBeFalse();

        // Create a victory notification
        const victoryNotification: NotificationMessage = {
            ...mockNotification,
            contextType: NotificationContextType.Victory,
        };

        // Set the notification
        (mockNotificationService.notification as unknown as WritableSignal<NotificationMessage>).set(victoryNotification);
        fixture.detectChanges();

        // Test with a victory notification
        expect(component.isVictoryNotification()).toBeTrue();
    });

    describe('getHeaderIcon method', () => {
        it('should return icon for confirmable notification', () => {
            const confirmableNotification: NotificationMessage = {
                ...mockNotification,
                confirmable: true,
                contextType: null,
            };

            const result = component.getHeaderIcon(confirmableNotification);
            const expectedIcon = NOTIFICATION_ICONS[NotificationContextType.Confirmation];

            // Should return confirmation icon regardless of contextType
            expect(result).toBe(expectedIcon);
        });

        it('should return icon for non-confirmable notification with contextType', () => {
            const victoryNotification: NotificationMessage = {
                ...mockNotification,
                confirmable: false,
                contextType: NotificationContextType.Victory,
            };

            const result = component.getHeaderIcon(victoryNotification);
            const expectedIcon = NOTIFICATION_ICONS[NotificationContextType.Victory];

            expect(result).toBe(expectedIcon);
        });

        it('should return empty string for undefined contextType', () => {
            const noContextNotification: NotificationMessage = {
                ...mockNotification,
                confirmable: false,
                contextType: undefined,
            };

            const result = component.getHeaderIcon(noContextNotification);

            expect(result).toBe('');
        });

        it('should return empty string for contextType not in NOTIFICATION_ICONS', () => {
            const invalidContextNotification: NotificationMessage = {
                ...mockNotification,
                confirmable: false,
                contextType: -1 as any, // Using -1 instead of 999 to avoid magic number
            };

            const result = component.getHeaderIcon(invalidContextNotification);

            // Should use fallback empty string for unknown context
            expect(result).toBe('');
        });
    });

    describe('getContextClass method', () => {
        it('should return correct class for valid contextType', () => {
            // Use a context type we know exists in the constants
            const contextType = NotificationContextType.Victory;
            const result = component.getContextClass(contextType);

            // Get the expected value directly from the constants
            const expectedClass = NOTIFICATION_CONTEXT_CLASSES[contextType] || '';

            // Ensure the method returns what we expect
            expect(result).toBe(expectedClass);
        });

        it('should return empty string for null contextType', () => {
            const result = component.getContextClass(null);

            expect(result).toBe('');
        });

        it('should return empty string for undefined contextType', () => {
            const result = component.getContextClass(undefined);

            expect(result).toBe('');
        });

        it('should return empty string for contextType not in NOTIFICATION_CONTEXT_CLASSES', () => {
            const invalidContextType = -1 as any; // Using -1 instead of 999
            const result = component.getContextClass(invalidContextType);

            // Should use fallback empty string for unknown context
            expect(result).toBe('');
        });
    });
});
