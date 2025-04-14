/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { NotificationType } from '@app/enums/notification.enum';
import { NotificationMessage } from '@app/interfaces/ui/notification.interface';
import { NotificationService } from './notification.service';

fdescribe('NotificationService', () => {
    let service: NotificationService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [NotificationService],
        });
        service = TestBed.inject(NotificationService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initially have null notification signal', () => {
        expect(service.notification()).toBeNull();
    });

    it('should set notification when showNotification is called', () => {
        // Arrange
        const mockNotification: NotificationMessage = {
            title: 'Test Title',
            message: 'Test Message',
            type: NotificationType.Error,
            dismissable: true,
        };

        // Act
        service.showNotification(mockNotification);

        // Assert
        expect(service.notification()).toEqual(mockNotification);
    });

    it('should clear notification when clearNotification is called', () => {
        // Arrange
        const mockNotification: NotificationMessage = {
            title: 'Test Title',
            message: 'Test Message',
            type: NotificationType.Error,
            dismissable: true,
        };
        service.showNotification(mockNotification);
        expect(service.notification()).toEqual(mockNotification);

        // Act
        service.clearNotification();

        // Assert
        expect(service.notification()).toBeNull();
    });

    it('should add confirmable property when showConfirmation is called', () => {
        // Arrange
        const mockNotification: NotificationMessage = {
            title: 'Test Title',
            message: 'Test Message',
            type: NotificationType.Error,
            dismissable: true,
        };
        const onConfirm = jasmine.createSpy('onConfirm');

        // Act
        service.showConfirmation(mockNotification, onConfirm);

        // Assert
        const notification = service.notification();
        expect(notification).not.toBeNull();
        expect(notification?.confirmable).toBeTrue();
        expect(notification?.onConfirm).toBeDefined();
    });

    it('should use provided onCancel when showConfirmation is called with onCancel', () => {
        // Arrange
        const mockNotification: NotificationMessage = {
            title: 'Test Title',
            message: 'Test Message',
            type: NotificationType.Error,
            dismissable: true,
        };
        const onConfirm = jasmine.createSpy('onConfirm');
        const onCancel = jasmine.createSpy('onCancel');

        // Act
        service.showConfirmation(mockNotification, onConfirm, onCancel);

        // Assert
        const notification = service.notification();
        expect(notification).not.toBeNull();
        expect(notification?.onCancel).toBe(onCancel);
    });

    it('should call onConfirm when confirmAction is called', () => {
        // Arrange
        const mockNotification: NotificationMessage = {
            title: 'Test Title',
            message: 'Test Message',
            type: NotificationType.Error,
            dismissable: true,
        };
        const onConfirm = jasmine.createSpy('onConfirm');
        service.showConfirmation(mockNotification, onConfirm);

        // Act
        service.confirmAction();

        // Assert
        expect(onConfirm).toHaveBeenCalled();
        expect(service.notification()).toBeNull();
    });

    it('should call onCancel when cancelAction is called', () => {
        // Arrange
        const mockNotification: NotificationMessage = {
            title: 'Test Title',
            message: 'Test Message',
            type: NotificationType.Error,
            dismissable: true,
        };
        const onConfirm = jasmine.createSpy('onConfirm');
        const onCancel = jasmine.createSpy('onCancel');
        service.showConfirmation(mockNotification, onConfirm, onCancel);

        // Act
        service.cancelAction();

        // Assert
        expect(onCancel).toHaveBeenCalled();
        expect(service.notification()).toBeNull();
    });

    it('should not throw error when confirmAction is called with no onConfirm', () => {
        // Arrange
        const mockNotification: NotificationMessage = {
            title: 'Test Title',
            message: 'Test Message',
            type: NotificationType.Error,
            dismissable: true,
        };
        service.showNotification(mockNotification);

        // Act & Assert
        expect(() => service.confirmAction()).not.toThrow();
        expect(service.notification()).toBeNull();
    });

    it('should not throw error when cancelAction is called with no onCancel', () => {
        // Arrange
        const mockNotification: NotificationMessage = {
            title: 'Test Title',
            message: 'Test Message',
            type: NotificationType.Error,
            dismissable: true,
        };
        service.showNotification(mockNotification);

        // Act & Assert
        expect(() => service.cancelAction()).not.toThrow();
        expect(service.notification()).toBeNull();
    });

    it('should use default onCancel (clearNotification) when cancelAction is called and no onCancel was provided', () => {
        // Arrange
        const mockNotification: NotificationMessage = {
            title: 'Test Confirmation',
            message: 'Confirm this action?',
            type: NotificationType.Warning,
        };
        const onConfirm = jasmine.createSpy('onConfirm');
        // Note: onCancel is intentionally omitted
        service.showConfirmation(mockNotification, onConfirm);
        expect(service.notification()).not.toBeNull(); // Ensure notification is set

        // Act
        service.cancelAction();

        // Assert
        expect(onConfirm).not.toHaveBeenCalled();
        expect(service.notification()).toBeNull(); // Verify notification was cleared by the default onCancel
    });
});
