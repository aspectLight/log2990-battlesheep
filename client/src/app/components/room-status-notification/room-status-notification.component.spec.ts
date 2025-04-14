/* eslint-disable @typescript-eslint/no-explicit-any */
import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';

import { NOTIFICATION_TIMEOUT_MS } from '@app/constants/notification.constants';
import { ROOM_STATUS_MESSAGES, ROOM_STATUS_TITLES } from '@app/constants/room-status.constants';
import { RoomStatusType } from '@app/enums/session.enum';
import { CharacterCreationService } from '@app/services/character-creation/character-creation.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { LobbyPlayersChangedEventDto, RoomFullEventDto, RoomLockStatusChangedDto } from '@common/dtos/room-event.dto';
import { RoomStatusNotificationComponent } from './room-status-notification.component';

fdescribe('RoomStatusNotificationComponent', () => {
    let component: RoomStatusNotificationComponent;
    let fixture: ComponentFixture<RoomStatusNotificationComponent>;
    let mockWaitingRoomSocket: jasmine.SpyObj<WaitingRoomSocketService>;
    let mockCharacterCreationService: jasmine.SpyObj<CharacterCreationService>;

    // Subjects for the socket service observables
    let roomLockStatusSubject: Subject<RoomLockStatusChangedDto>;
    let roomFullSubject: Subject<RoomFullEventDto>;
    let playersChangedSubject: Subject<LobbyPlayersChangedEventDto>;

    beforeEach(async () => {
        // Create subjects for mock observables
        roomLockStatusSubject = new Subject<RoomLockStatusChangedDto>();
        roomFullSubject = new Subject<RoomFullEventDto>();
        playersChangedSubject = new Subject<LobbyPlayersChangedEventDto>();

        // Create mock services
        mockWaitingRoomSocket = jasmine.createSpyObj('WaitingRoomSocketService', ['onRoomLockStatusChanged', 'onRoomFull', 'onPlayersChanged']);

        mockCharacterCreationService = jasmine.createSpyObj('CharacterCreationService', ['setRoomStatus', 'clearRoomStatus']);

        // Setup mock return values
        mockWaitingRoomSocket.onRoomLockStatusChanged.and.returnValue(roomLockStatusSubject.asObservable());
        mockWaitingRoomSocket.onRoomFull.and.returnValue(roomFullSubject.asObservable());
        mockWaitingRoomSocket.onPlayersChanged.and.returnValue(playersChangedSubject.asObservable());

        await TestBed.configureTestingModule({
            imports: [RoomStatusNotificationComponent],
            providers: [
                { provide: WaitingRoomSocketService, useValue: mockWaitingRoomSocket },
                { provide: CharacterCreationService, useValue: mockCharacterCreationService },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(RoomStatusNotificationComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with visible set to false and statusType set to null', () => {
        expect(component.isVisible()).toBeFalse();
        expect(component.statusType()).toBeNull();
    });

    it('should set up room status listeners on initialization', () => {
        expect(mockWaitingRoomSocket.onRoomLockStatusChanged).toHaveBeenCalled();
        expect(mockWaitingRoomSocket.onRoomFull).toHaveBeenCalled();
        expect(mockWaitingRoomSocket.onPlayersChanged).toHaveBeenCalled();
    });

    describe('showNotification method', () => {
        it('should show notification and set status type', () => {
            component.showNotification(RoomStatusType.Locked);

            expect(component.isVisible()).toBeTrue();
            expect(component.statusType()).toBe(RoomStatusType.Locked);
            expect(mockCharacterCreationService.setRoomStatus).toHaveBeenCalledWith(RoomStatusType.Locked);
        });

        it('should not overwrite Full status with Locked status', () => {
            component.showNotification(RoomStatusType.Full);
            component.showNotification(RoomStatusType.Locked);

            expect(component.statusType()).toBe(RoomStatusType.Full);
        });

        it('should auto-dismiss notification after timeout when autoDismiss is true', fakeAsync(() => {
            spyOn(window, 'setTimeout').and.callThrough();
            spyOn(component, 'dismissNotification');

            component.showNotification(RoomStatusType.Locked, true);

            expect(setTimeout).toHaveBeenCalledWith(jasmine.any(Function), NOTIFICATION_TIMEOUT_MS);

            tick(NOTIFICATION_TIMEOUT_MS);

            expect(component.dismissNotification).toHaveBeenCalled();
        }));

        it('should clear existing timeout when showing a new notification with autoDismiss', fakeAsync(() => {
            spyOn(window, 'clearTimeout').and.callThrough();

            component.showNotification(RoomStatusType.Locked, true);
            component.showNotification(RoomStatusType.Full, true);

            expect(clearTimeout).toHaveBeenCalled();
        }));
    });

    describe('dismissNotification method', () => {
        it('should hide notification and reset status type', () => {
            component.showNotification(RoomStatusType.Locked);
            component.dismissNotification();

            expect(component.isVisible()).toBeFalse();
            expect(component.statusType()).toBeNull();
            expect(mockCharacterCreationService.clearRoomStatus).toHaveBeenCalled();
        });
    });

    describe('UI interaction', () => {
        it('should not render notification when isVisible is false', () => {
            expect(fixture.debugElement.query(By.css('.room-status-notification-container'))).toBeNull();
        });

        it('should render notification when isVisible is true', () => {
            component.showNotification(RoomStatusType.Locked);
            fixture.detectChanges();

            expect(fixture.debugElement.query(By.css('.room-status-notification-container'))).not.toBeNull();
        });

        it('should display correct icon for locked status', () => {
            component.showNotification(RoomStatusType.Locked);
            fixture.detectChanges();

            const icon = fixture.debugElement.query(By.css('.material-icons'));
            expect(icon.nativeElement.textContent).toBe('lock');
        });

        it('should display correct icon for full status', () => {
            component.showNotification(RoomStatusType.Full);
            fixture.detectChanges();

            const icon = fixture.debugElement.query(By.css('.material-icons'));
            expect(icon.nativeElement.textContent).toBe('people');
        });

        it('should apply correct CSS class based on status type', () => {
            component.showNotification(RoomStatusType.Locked);
            fixture.detectChanges();

            const notification = fixture.debugElement.query(By.css('.room-status-notification'));
            expect(notification.classes[RoomStatusType.Locked]).toBeTrue();
        });

        it('should display correct title and message', () => {
            component.showNotification(RoomStatusType.Locked);
            fixture.detectChanges();

            const title = fixture.debugElement.query(By.css('.room-status-notification-title'));
            const message = fixture.debugElement.query(By.css('.room-status-notification-text'));

            expect(title.nativeElement.textContent).toBe(ROOM_STATUS_TITLES[RoomStatusType.Locked]);
            expect(message.nativeElement.textContent).toBe(ROOM_STATUS_MESSAGES[RoomStatusType.Locked]);
        });

        it('should call dismissNotification when close button is clicked', () => {
            component.showNotification(RoomStatusType.Locked);
            fixture.detectChanges();

            spyOn(component, 'dismissNotification');

            const closeButton = fixture.debugElement.query(By.css('.room-status-notification-close'));
            closeButton.triggerEventHandler('click', null);

            expect(component.dismissNotification).toHaveBeenCalled();
        });
    });

    describe('getStatusMessage and getStatusTitle methods', () => {
        it('should return correct message for a given status type', () => {
            component.showNotification(RoomStatusType.Locked);
            expect(component.getStatusMessage()).toBe(ROOM_STATUS_MESSAGES[RoomStatusType.Locked]);

            component.showNotification(RoomStatusType.Full);
            expect(component.getStatusMessage()).toBe(ROOM_STATUS_MESSAGES[RoomStatusType.Full]);
        });

        it('should return empty string when status type is null', () => {
            component.dismissNotification();
            expect(component.getStatusMessage()).toBe('');
        });

        it('should return correct title for a given status type', () => {
            component.showNotification(RoomStatusType.Locked);
            expect(component.getStatusTitle()).toBe(ROOM_STATUS_TITLES[RoomStatusType.Locked]);

            component.showNotification(RoomStatusType.Full);
            expect(component.getStatusTitle()).toBe(ROOM_STATUS_TITLES[RoomStatusType.Full]);
        });

        it('should return empty string when status type is null', () => {
            component.dismissNotification();
            expect(component.getStatusTitle()).toBe('');
        });
    });

    describe('Socket event handling', () => {
        it('should show locked notification when room lock status changes to locked', () => {
            spyOn(component, 'showNotification');

            roomLockStatusSubject.next({ roomId: 'room1', isLocked: true });

            expect(component.showNotification).toHaveBeenCalledWith(RoomStatusType.Locked);
        });

        it('should dismiss notification when room lock status changes to unlocked and current status is locked', () => {
            component.showNotification(RoomStatusType.Locked);
            spyOn(component, 'dismissNotification');

            roomLockStatusSubject.next({ roomId: 'room1', isLocked: false });

            expect(component.dismissNotification).toHaveBeenCalled();
        });

        it('should not dismiss notification when room lock status changes to unlocked but current status is not locked', () => {
            component.showNotification(RoomStatusType.Full);
            spyOn(component, 'dismissNotification');

            roomLockStatusSubject.next({ roomId: 'room1', isLocked: false });

            expect(component.dismissNotification).not.toHaveBeenCalled();
        });

        it('should show full notification when room full event is received', () => {
            spyOn(component, 'showNotification');

            roomFullSubject.next({ roomId: 'room1', maxPlayers: 4, currentPlayers: 4 });

            expect(component.showNotification).toHaveBeenCalledWith(RoomStatusType.Full);
        });

        it('should store maxPlayers when room full event is received', () => {
            roomFullSubject.next({ roomId: 'room1', maxPlayers: 4, currentPlayers: 4 });

            // Access private property
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect((component as any).maxPlayers).toBe(4);
        });

        it('should dismiss full notification when players changed and room is no longer full', () => {
            component.showNotification(RoomStatusType.Full);
            roomFullSubject.next({ roomId: 'room1', maxPlayers: 4, currentPlayers: 4 });
            spyOn(component, 'dismissNotification');

            const participants = [
                { playerId: '1', name: 'Player 1', avatar: 0, attributeModifier: 0, attributes: {} },
                { playerId: '2', name: 'Player 2', avatar: 1, attributeModifier: 1, attributes: {} },
            ] as any[];

            playersChangedSubject.next({ roomId: 'room1', participants, socketIds: {} });

            expect(component.dismissNotification).toHaveBeenCalled();
        });

        it('should not dismiss full notification if players equal max players', () => {
            component.showNotification(RoomStatusType.Full);
            roomFullSubject.next({ roomId: 'room1', maxPlayers: 2, currentPlayers: 2 });
            spyOn(component, 'dismissNotification');

            const participants = [
                { playerId: '1', name: 'Player 1', avatar: 0, attributeModifier: 0, attributes: {} },
                { playerId: '2', name: 'Player 2', avatar: 1, attributeModifier: 1, attributes: {} },
            ] as any[];

            playersChangedSubject.next({ roomId: 'room1', participants, socketIds: {} });

            expect(component.dismissNotification).not.toHaveBeenCalled();
        });

        it('should not act on players changed if status is not full', () => {
            component.showNotification(RoomStatusType.Locked);
            spyOn(component, 'dismissNotification');

            const participants = [{ playerId: '1', name: 'Player 1', avatar: 0, attributeModifier: 0, attributes: {} }] as any[];

            playersChangedSubject.next({ roomId: 'room1', participants, socketIds: {} });

            expect(component.dismissNotification).not.toHaveBeenCalled();
        });
    });

    describe('ngOnDestroy', () => {
        it('should clean up subscriptions and timeouts', () => {
            spyOn(component['destroy$'], 'next');
            spyOn(component['destroy$'], 'complete');
            spyOn(window, 'clearTimeout');

            component.showNotification(RoomStatusType.Locked, true);
            component.ngOnDestroy();

            expect(component['destroy$'].next).toHaveBeenCalled();
            expect(component['destroy$'].complete).toHaveBeenCalled();
            expect(window.clearTimeout).toHaveBeenCalled();
        });
    });
});
