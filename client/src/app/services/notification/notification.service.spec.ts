// import { TestBed } from '@angular/core/testing';
// import { ROOM_ENDED_MESSAGES, ROOM_ENDED_NOTIFICATION_CONFIG } from '@app/constants/notification.constants';
// import { NotificationType } from '@app/enums/connection.enum';
// import { NotificationMessage } from '@app/interfaces/session.interface';
// import { RoomEndReason } from '@common/dtos/room-event.dto';
// import { NotificationService } from './notification.service';

// describe('NotificationService', () => {
//     let service: NotificationService;

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [NotificationService],
//         });
//         service = TestBed.inject(NotificationService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should initially have null notification signal', () => {
//         expect(service.notification()).toBeNull();
//     });

//     it('should set notification when showNotification is called', () => {
//         // Arrange
//         const mockNotification: NotificationMessage = {
//             title: 'Test Title',
//             message: 'Test Message',
//             type: NotificationType.Error,
//             dismissable: true,
//         };

//         // Act
//         service.showNotification(mockNotification);

//         // Assert
//         expect(service.notification()).toEqual(mockNotification);
//     });

//     it('should clear notification when clearNotification is called', () => {
//         // Arrange
//         const mockNotification: NotificationMessage = {
//             title: 'Test Title',
//             message: 'Test Message',
//             type: NotificationType.Error,
//             dismissable: true,
//         };
//         service.showNotification(mockNotification);
//         expect(service.notification()).toEqual(mockNotification);

//         // Act
//         service.clearNotification();

//         // Assert
//         expect(service.notification()).toBeNull();
//     });

//     it('should show room ended notification with correct message', () => {
//         // Arrange
//         // Using an actual enum value from the RoomEndReason
//         const reasonKey = Object.keys(RoomEndReason)[0] as keyof typeof RoomEndReason;
//         const reason = RoomEndReason[reasonKey];
//         const expectedMessage = ROOM_ENDED_MESSAGES[reason] ?? ROOM_ENDED_MESSAGES.default;

//         // Act
//         service.showRoomEndedNotification(reason);

//         // Assert
//         const notification = service.notification();
//         expect(notification).not.toBeNull();
//         expect(notification?.message).toBe(expectedMessage);
//         expect(notification?.type).toBe(ROOM_ENDED_NOTIFICATION_CONFIG.type);
//         expect(notification?.title).toBe(ROOM_ENDED_NOTIFICATION_CONFIG.title);
//     });

//     it('should use default message if room end reason is not found', () => {
//         // Arrange
//         const unknownReason = 'UNKNOWN_REASON' as RoomEndReason;
//         const expectedMessage = ROOM_ENDED_MESSAGES.default;

//         // Act
//         service.showRoomEndedNotification(unknownReason);

//         // Assert
//         const notification = service.notification();
//         expect(notification).not.toBeNull();
//         expect(notification?.message).toBe(expectedMessage);
//     });

//     it('should handle undefined message in room ended notification', () => {
//         // Arrange - mock ROOM_ENDED_MESSAGES to return undefined
//         const originalMessages = { ...ROOM_ENDED_MESSAGES };
//         // Using an actual enum value from the RoomEndReason
//         const reasonKey = Object.keys(RoomEndReason)[0] as keyof typeof RoomEndReason;
//         const reason = RoomEndReason[reasonKey];

//         // Mock implementation
//         (ROOM_ENDED_MESSAGES as unknown)[reason] = undefined;
//         (ROOM_ENDED_MESSAGES as unknown).default = undefined;

//         // Act
//         service.showRoomEndedNotification(reason);

//         // Assert
//         const notification = service.notification();
//         expect(notification).not.toBeNull();
//         expect(notification?.message).toBe('');

//         // Restore original messages
//         Object.assign(ROOM_ENDED_MESSAGES, originalMessages);
//     });
// });
