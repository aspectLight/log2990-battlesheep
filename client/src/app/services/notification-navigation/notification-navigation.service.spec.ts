// import { signal, WritableSignal } from '@angular/core';
// import { fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
// import { Router } from '@angular/router';
// import {
//     ERROR_NOTIFICATION_CONFIG,
//     NOTIFICATION_TEXT,
//     NOTIFICATION_TIMING,
//     ROOM_ENDED_MESSAGES,
//     ROOM_ENDED_NOTIFICATION_CONFIG,
//     WARNING_NOTIFICATION_CONFIG,
// } from '@app/constants/notification.constants';
// import { NotificationType } from '@app/enums/connection.enum';
// import { NotificationMessage } from '@app/interfaces/session.interface';
// import { RoomEndReason } from '@common/dtos/room-event.dto';
// import { NotificationNavigationService } from './notification-navigation.service';
// import { NotificationService } from './notification.service';

// describe('NotificationNavigationService', () => {
//     let service: NotificationNavigationService;
//     let notificationService: jasmine.SpyObj<NotificationService>;
//     let router: jasmine.SpyObj<Router>;
//     let notificationWritableSignal: WritableSignal<NotificationMessage | null>;

//     beforeEach(() => {
//         notificationWritableSignal = signal<NotificationMessage | null>(null);

//         const notificationServiceSpy = jasmine.createSpyObj('NotificationService', ['showNotification', 'clearNotification']);

//         Object.defineProperty(notificationServiceSpy, 'notification', {
//             get: () => notificationWritableSignal,
//             configurable: true,
//         });

//         const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

//         TestBed.configureTestingModule({
//             providers: [
//                 NotificationNavigationService,
//                 { provide: NotificationService, useValue: notificationServiceSpy },
//                 { provide: Router, useValue: routerSpy },
//             ],
//         });

//         service = TestBed.inject(NotificationNavigationService);
//         notificationService = TestBed.inject(NotificationService) as jasmine.SpyObj<NotificationService>;
//         router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('showErrorAndNavigate', () => {
//         it('should call showNotificationAndNavigate with error config', () => {
//             const title = 'Error Title';
//             const message = 'Error Message';
//             const targetRoute = '/error-route';
//             const expectedNotification = {
//                 ...ERROR_NOTIFICATION_CONFIG,
//                 title,
//                 message,
//             };

//             const showNotificationSpy = spyOn<unknown>(service, 'showNotificationAndNavigate');

//             service.showErrorAndNavigate(title, message, targetRoute);

//             expect(showNotificationSpy).toHaveBeenCalledWith(expectedNotification, targetRoute);
//         });
//     });

//     describe('showWarningAndNavigate', () => {
//         it('should call showNotificationAndNavigate with warning config', () => {
//             const title = 'Warning Title';
//             const message = 'Warning Message';
//             const targetRoute = '/warning-route';
//             const expectedNotification = {
//                 ...WARNING_NOTIFICATION_CONFIG,
//                 title,
//                 message,
//             };

//             const showNotificationSpy = spyOn<unknown>(service, 'showNotificationAndNavigate');

//             service.showWarningAndNavigate(title, message, targetRoute);

//             expect(showNotificationSpy).toHaveBeenCalledWith(expectedNotification, targetRoute);
//         });
//     });

//     describe('showRoomEndedNotificationAndNavigate', () => {
//         it('should call showNotificationAndNavigate with room ended config', () => {
//             const reasonKey = Object.keys(RoomEndReason)[0] as keyof typeof RoomEndReason;
//             const reason = RoomEndReason[reasonKey];
//             const targetRoute = '/room-ended-route';
//             const expectedMessage = ROOM_ENDED_MESSAGES[reason] ?? ROOM_ENDED_MESSAGES.default;
//             const expectedNotification = {
//                 ...ROOM_ENDED_NOTIFICATION_CONFIG,
//                 message: expectedMessage,
//             };

//             const showNotificationSpy = spyOn<unknown>(service, 'showNotificationAndNavigate');

//             service.showRoomEndedNotificationAndNavigate(reason, targetRoute);

//             expect(showNotificationSpy).toHaveBeenCalledWith(
//                 jasmine.objectContaining({
//                     message: expectedNotification.message,
//                     type: expectedNotification.type,
//                     title: expectedNotification.title,
//                 }),
//                 targetRoute,
//             );
//         });

//         it('should use empty string when both message and default message are undefined', () => {
//             const reason = 'UNKNOWN_REASON' as RoomEndReason;
//             const targetRoute = '/room-ended-route';

//             const originalMessages = { ...ROOM_ENDED_MESSAGES };

//             (ROOM_ENDED_MESSAGES as unknown)[reason] = undefined;
//             (ROOM_ENDED_MESSAGES as unknown).default = undefined;

//             const showNotificationSpy = spyOn<unknown>(service, 'showNotificationAndNavigate');

//             service.showRoomEndedNotificationAndNavigate(reason, targetRoute);

//             expect(showNotificationSpy).toHaveBeenCalledWith(
//                 jasmine.objectContaining({
//                     message: '',
//                     type: ROOM_ENDED_NOTIFICATION_CONFIG.type,
//                     title: ROOM_ENDED_NOTIFICATION_CONFIG.title,
//                 }),
//                 targetRoute,
//             );

//             Object.assign(ROOM_ENDED_MESSAGES, originalMessages);
//         });
//     });

//     describe('showNotificationAndNavigate', () => {
//         it('should show notification via notification service', () => {
//             const notification: NotificationMessage = {
//                 title: 'Test',
//                 message: 'Test message',
//                 type: NotificationType.Info,
//                 dismissable: true,
//             };
//             const targetRoute = '/test-route';

//             (service as unknown).showNotificationAndNavigate(notification, targetRoute);

//             expect(notificationService.showNotification).toHaveBeenCalledWith(notification);
//         });

//         it('should navigate immediately for critical notifications', fakeAsync(() => {
//             const notification: NotificationMessage = {
//                 title: 'Critical',
//                 message: NOTIFICATION_TEXT.removedByAdmin,
//                 type: NotificationType.Error,
//                 dismissable: true,
//             };
//             const targetRoute = '/critical-route';

//             (service as unknown).showNotificationAndNavigate(notification, targetRoute);

//             tick(NOTIFICATION_TIMING.forcedNavigationDelay);

//             expect(router.navigate).toHaveBeenCalledWith([targetRoute]);

//             flush();
//         }));
//     });

//     describe('setupNavigationAfterNotificationDismiss', () => {
//         it('should navigate when notification is cleared', fakeAsync(() => {
//             const targetRoute = '/test-route';
//             const testNotification: NotificationMessage = {
//                 title: 'Test',
//                 message: 'Test message',
//                 type: NotificationType.Info,
//                 dismissable: true,
//             };

//             notificationWritableSignal.set(testNotification);

//             (service as unknown).setupNavigationAfterNotificationDismiss(targetRoute);

//             tick(NOTIFICATION_TIMING.displayDelay);

//             notificationWritableSignal.set(null);

//             tick(NOTIFICATION_TIMING.displayDelay);

//             expect(router.navigate).toHaveBeenCalledWith([targetRoute]);

//             flush();
//         }));

//         it('should handle case when notification remains active', fakeAsync(() => {
//             const targetRoute = '/test-route';
//             const testNotification: NotificationMessage = {
//                 title: 'Test',
//                 message: 'Test message',
//                 type: NotificationType.Info,
//                 dismissable: true,
//             };

//             notificationWritableSignal.set(testNotification);

//             (service as unknown).setupNavigationAfterNotificationDismiss(targetRoute);

//             tick(NOTIFICATION_TIMING.displayDelay);

//             // eslint-disable-next-line @typescript-eslint/no-magic-numbers
//             tick(NOTIFICATION_TIMING.displayDelay * 5);

//             tick(NOTIFICATION_TIMING.safetyTimeout);

//             expect(router.navigate).not.toHaveBeenCalled();

//             flush();
//         }));

//         it('should clear interval when safety timeout occurs', fakeAsync(() => {
//             const targetRoute = '/test-route';
//             const testNotification: NotificationMessage = {
//                 title: 'Test',
//                 message: 'Test message',
//                 type: NotificationType.Info,
//                 dismissable: true,
//             };

//             notificationWritableSignal.set(testNotification);

//             const clearIntervalSpy = spyOn(window, 'clearInterval').and.callThrough();

//             (service as unknown).setupNavigationAfterNotificationDismiss(targetRoute);

//             tick(NOTIFICATION_TIMING.displayDelay);

//             tick(NOTIFICATION_TIMING.safetyTimeout);

//             expect(clearIntervalSpy).toHaveBeenCalled();

//             flush();
//         }));

//         it('should handle the complete notification dismissal flow', fakeAsync(() => {
//             const targetRoute = '/test-route';
//             const testNotification: NotificationMessage = {
//                 title: 'Test',
//                 message: 'Test message',
//                 type: NotificationType.Info,
//                 dismissable: true,
//             };

//             // Show notification
//             notificationWritableSignal.set(testNotification);

//             // Setup navigation
//             (service as unknown).setupNavigationAfterNotificationDismiss(targetRoute);

//             // Wait for the initial delay
//             tick(NOTIFICATION_TIMING.displayDelay);

//             // User dismisses notification
//             notificationWritableSignal.set(null);

//             // Wait for check interval
//             tick(NOTIFICATION_TIMING.displayDelay);

//             // Navigation should have happened
//             expect(router.navigate).toHaveBeenCalledWith([targetRoute]);

//             flush();
//         }));

//         it('should handle multiple notifications during the dismissal process', fakeAsync(() => {
//             const targetRoute = '/test-route';
//             const testNotification1: NotificationMessage = {
//                 title: 'Test 1',
//                 message: 'Test message 1',
//                 type: NotificationType.Info,
//                 dismissable: true,
//             };

//             const testNotification2: NotificationMessage = {
//                 title: 'Test 2',
//                 message: 'Test message 2',
//                 type: NotificationType.Warning,
//                 dismissable: true,
//             };

//             // Show first notification
//             notificationWritableSignal.set(testNotification1);

//             // Setup navigation
//             (service as unknown).setupNavigationAfterNotificationDismiss(targetRoute);

//             // Wait for the initial delay
//             tick(NOTIFICATION_TIMING.displayDelay);

//             // Change to a different notification
//             notificationWritableSignal.set(testNotification2);

//             // Wait for check interval
//             tick(NOTIFICATION_TIMING.displayDelay);

//             // No navigation should have happened yet
//             expect(router.navigate).not.toHaveBeenCalled();

//             // User dismisses notification
//             notificationWritableSignal.set(null);

//             // Wait for check interval
//             tick(NOTIFICATION_TIMING.displayDelay);

//             // Navigation should have happened
//             expect(router.navigate).toHaveBeenCalledWith([targetRoute]);

//             flush();
//         }));
//     });
// });
