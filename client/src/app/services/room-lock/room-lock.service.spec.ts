/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { DestroyRef, provideZoneChangeDetection } from '@angular/core';

import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { WAITING_ROOM_NOTIFICATIONS } from '@app/constants/notification.constants';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import {
    CompleteLobbyParticipantDto,
    LobbyPlayersChangedEventDto,
    RoomLockStatusChangedDto,
    ToggleRoomLockResponseDto,
} from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Subject, of, throwError } from 'rxjs';
import { RoomLockService } from './room-lock.service';

fdescribe('RoomLockService', () => {
    let service: RoomLockService;
    let mockLobbyFacade: jasmine.SpyObj<LobbyFacadeService>;
    let mockWaitingRoomSocket: jasmine.SpyObj<WaitingRoomSocketService>;
    let mockNotificationService: jasmine.SpyObj<NotificationNavigationService>;
    let mockDestroyRef: jasmine.SpyObj<DestroyRef>;

    // Subjects for emitting events to test subscription handlers
    let roomLockStatusChangedSubject: Subject<RoomLockStatusChangedDto>;
    let playersChangedSubject: Subject<LobbyPlayersChangedEventDto>;

    beforeEach(() => {
        // Create mock subjects
        roomLockStatusChangedSubject = new Subject<RoomLockStatusChangedDto>();
        playersChangedSubject = new Subject<LobbyPlayersChangedEventDto>();

        // Create spy objects for all dependencies
        mockLobbyFacade = jasmine.createSpyObj('LobbyFacadeService', ['roomId']);

        mockWaitingRoomSocket = jasmine.createSpyObj('WaitingRoomSocketService', [
            'lockRoom',
            'unlockRoom',
            'onRoomLockStatusChanged',
            'onPlayersChanged',
        ]);

        mockNotificationService = jasmine.createSpyObj('NotificationNavigationService', ['showErrorAndNavigate']);

        mockDestroyRef = jasmine.createSpyObj('DestroyRef', ['onDestroy']);
        mockDestroyRef.onDestroy.and.callFake((callback: () => void) => callback);

        // Configure the mock waiting room socket to return our subjects as observables
        mockWaitingRoomSocket.onRoomLockStatusChanged.and.returnValue(roomLockStatusChangedSubject.asObservable());
        mockWaitingRoomSocket.onPlayersChanged.and.returnValue(playersChangedSubject.asObservable());

        // Default configuration for roomId
        mockLobbyFacade.roomId.and.returnValue('room-123');

        TestBed.configureTestingModule({
            providers: [
                RoomLockService,
                { provide: LobbyFacadeService, useValue: mockLobbyFacade },
                { provide: WaitingRoomSocketService, useValue: mockWaitingRoomSocket },
                { provide: NotificationNavigationService, useValue: mockNotificationService },
                { provide: DestroyRef, useValue: mockDestroyRef },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(RoomLockService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('initial state', () => {
        it('should initialize with default state values', () => {
            // Check all signals have their default values
            expect(service.isRoomLocked()).toBeFalse();
            expect(service.isTogglingLock()).toBeFalse();
            expect(service.playerCount()).toBe(0);
            expect(service.maxPlayers()).toBe(0);
            expect((service as any).isManuallyLocked()).toBeFalse();
            expect((service as any).isAtMaxCapacity()).toBeFalse();
        });

        it('should set up subscriptions for room lock status change and players changed', () => {
            expect(mockWaitingRoomSocket.onRoomLockStatusChanged).toHaveBeenCalled();
            expect(mockWaitingRoomSocket.onPlayersChanged).toHaveBeenCalled();
        });
    });

    describe('isUnlockButtonDisabled', () => {
        it('should return true when room is at max capacity and not manually locked', () => {
            // Set up the state
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 4,
                maxPlayers: 4,
                manuallyLocked: false,
            });

            expect(service.isUnlockButtonDisabled()).toBeTrue();
        });

        it('should return false when room is at max capacity but manually locked', () => {
            // Set up the state
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 4,
                maxPlayers: 4,
                manuallyLocked: true,
            });

            expect(service.isUnlockButtonDisabled()).toBeFalse();
        });

        it('should return false when room is not at max capacity', () => {
            // Set up the state
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 3,
                maxPlayers: 4,
                manuallyLocked: false,
            });

            expect(service.isUnlockButtonDisabled()).toBeFalse();
        });
    });

    describe('cleanup', () => {
        it('should reset all state to default values', () => {
            // First set the state to non-default values
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: true,
                playerCount: 3,
                maxPlayers: 4,
                manuallyLocked: true,
            });

            // Now call cleanup
            service.cleanup();

            // Verify state is reset
            expect(service.isRoomLocked()).toBeFalse();
            expect(service.isTogglingLock()).toBeFalse();
            expect(service.playerCount()).toBe(0);
            expect(service.maxPlayers()).toBe(0);
            expect((service as any).isManuallyLocked()).toBeFalse();
        });
    });

    describe('toggleRoomLock', () => {
        it('should throw error if room id is not available', async () => {
            // Configure mockLobbyFacade to return null room id
            mockLobbyFacade.roomId.and.returnValue(null);

            try {
                await service.toggleRoomLock();
                fail('Expected an error to be thrown');
            } catch (error) {
                expect(error).toEqual(new Error('Room not found'));
            }
        });

        it('should return early if validateRoomToggle returns falsy value', async () => {
            // Override the validateRoomToggle to return empty string
            spyOn<any>(service, 'validateRoomToggle').and.returnValue('');

            // Call the method
            await service.toggleRoomLock();

            // Verify no further actions were taken
            expect(service.isTogglingLock()).toBeFalse();
            expect(mockWaitingRoomSocket.lockRoom).not.toHaveBeenCalled();
            expect(mockWaitingRoomSocket.unlockRoom).not.toHaveBeenCalled();
        });

        it('should call handleRoomLock when room is not locked', fakeAsync(() => {
            // Set up the state - room not locked
            (service as any).state.set({
                isRoomLocked: false,
                isToggling: false,
                playerCount: 2,
                maxPlayers: 4,
                manuallyLocked: false,
            });

            // Configure mock response for lockRoom
            const successResponse: ToggleRoomLockResponseDto = {
                success: true,
                isLocked: true,
            };
            mockWaitingRoomSocket.lockRoom.and.returnValue(of(successResponse));

            // Call the method
            service.toggleRoomLock();
            tick();

            // Expectations
            expect(mockWaitingRoomSocket.lockRoom).toHaveBeenCalledWith('room-123');
            expect(service.isTogglingLock()).toBeFalse();
            expect((service as any).isManuallyLocked()).toBeTrue();
        }));

        it('should call handleRoomUnlock when room is locked', fakeAsync(() => {
            // Set up the state - room is locked
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 2,
                maxPlayers: 4,
                manuallyLocked: true,
            });

            // Configure mock response for unlockRoom
            const successResponse: ToggleRoomLockResponseDto = {
                success: true,
                isLocked: false,
            };
            mockWaitingRoomSocket.unlockRoom.and.returnValue(of(successResponse));

            // Call the method
            service.toggleRoomLock();
            tick();

            // Expectations
            expect(mockWaitingRoomSocket.unlockRoom).toHaveBeenCalledWith('room-123');
            expect(service.isTogglingLock()).toBeFalse();
        }));

        it('should show notification when locking room fails', fakeAsync(() => {
            // Set up the state - room not locked
            (service as any).state.set({
                isRoomLocked: false,
                isToggling: false,
                playerCount: 2,
                maxPlayers: 4,
                manuallyLocked: false,
            });

            // Configure mock response for lockRoom - failure
            const failureResponse: ToggleRoomLockResponseDto = {
                success: false,
                isLocked: false,
            };
            mockWaitingRoomSocket.lockRoom.and.returnValue(of(failureResponse));

            // Call the method
            service.toggleRoomLock();
            tick();

            // Expectations
            expect(mockWaitingRoomSocket.lockRoom).toHaveBeenCalledWith('room-123');
            expect(service.isTogglingLock()).toBeFalse();
            expect((service as any).isManuallyLocked()).toBeFalse();
            expect(mockNotificationService.showErrorAndNavigate).toHaveBeenCalledWith(
                WAITING_ROOM_NOTIFICATIONS.failedLockRoom.title,
                WAITING_ROOM_NOTIFICATIONS.failedLockRoom.message,
                '',
            );
        }));

        it('should show notification when unlocking room fails', fakeAsync(() => {
            // Set up the state - room is locked
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 2,
                maxPlayers: 4,
                manuallyLocked: true,
            });

            // Configure mock response for unlockRoom - failure
            const failureResponse: ToggleRoomLockResponseDto = {
                success: false,
                isLocked: true,
            };
            mockWaitingRoomSocket.unlockRoom.and.returnValue(of(failureResponse));

            // Call the method
            service.toggleRoomLock();
            tick();

            // Expectations
            expect(mockWaitingRoomSocket.unlockRoom).toHaveBeenCalledWith('room-123');
            expect(service.isTogglingLock()).toBeFalse();
            expect(mockNotificationService.showErrorAndNavigate).toHaveBeenCalledWith(
                WAITING_ROOM_NOTIFICATIONS.failedUnlockRoom.title,
                WAITING_ROOM_NOTIFICATIONS.failedUnlockRoom.message,
                '',
            );
        }));

        it('should handle errors during toggle operation', fakeAsync(() => {
            // Set up the state - room not locked
            (service as any).state.set({
                isRoomLocked: false,
                isToggling: false,
                playerCount: 2,
                maxPlayers: 4,
                manuallyLocked: false,
            });

            // Configure lockRoom to throw an error
            mockWaitingRoomSocket.lockRoom.and.returnValue(throwError(() => new Error('Network error')));

            // Call the method
            service.toggleRoomLock();
            tick();

            // Expectations
            expect(mockWaitingRoomSocket.lockRoom).toHaveBeenCalledWith('room-123');
            expect(service.isTogglingLock()).toBeFalse();
            expect(mockNotificationService.showErrorAndNavigate).toHaveBeenCalledWith(
                WAITING_ROOM_NOTIFICATIONS.toggleError.title,
                WAITING_ROOM_NOTIFICATIONS.toggleError.message,
                '',
            );
        }));
    });

    describe('private handleRoomLockStatusChange', () => {
        it('should update isRoomLocked state when lock status changes', () => {
            // Simulate room lock status change event
            roomLockStatusChangedSubject.next({
                roomId: 'room-123',
                isLocked: true,
            });

            // Verify isRoomLocked signal was updated
            expect(service.isRoomLocked()).toBeTrue();
        });

        it('should update isRoomLocked and reset manuallyLocked when room is unlocked', () => {
            // First set the state - room is manually locked
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 2,
                maxPlayers: 4,
                manuallyLocked: true,
            });

            // Simulate room lock status change event - unlocking
            roomLockStatusChangedSubject.next({
                roomId: 'room-123',
                isLocked: false,
            });

            // Verify isRoomLocked and manuallyLocked signals were updated
            expect(service.isRoomLocked()).toBeFalse();
            expect((service as any).isManuallyLocked()).toBeFalse();
        });
    });

    describe('private handlePlayerCountChange', () => {
        it('should update playerCount when players changed event is received', () => {
            // Create test participants data
            const participants: CompleteLobbyParticipantDto[] = [
                {
                    playerId: 'player1',
                    name: 'Player 1',
                    avatar: Avatar.BlueArcher,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
                {
                    playerId: 'player2',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Defense,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            // Simulate players changed event
            playersChangedSubject.next({
                roomId: 'room-123',
                participants,
            });

            // Verify playerCount was updated
            expect(service.playerCount()).toBe(2);
        });

        it('should adjust maxPlayers when a player leaves a locked room', () => {
            // Set up the state - room is locked but not manually
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 3,
                maxPlayers: 4,
                manuallyLocked: false,
            });

            // Create test participants data (one less than before)
            const participants: CompleteLobbyParticipantDto[] = [
                {
                    playerId: 'player1',
                    name: 'Player 1',
                    avatar: Avatar.BlueArcher,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
                {
                    playerId: 'player2',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Defense,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            // Simulate players changed event
            playersChangedSubject.next({
                roomId: 'room-123',
                participants,
            });

            // Verify playerCount and maxPlayers were updated
            expect(service.playerCount()).toBe(2);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(service.maxPlayers()).toBe(3); // maxPlayers should now be 3 (2 + 1)
        });

        it('should not adjust maxPlayers when a player leaves a manually locked room', () => {
            // Set up the state - room is locked manually
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 3,
                maxPlayers: 4,
                manuallyLocked: true,
            });

            // Create test participants data (one less than before)
            const participants: CompleteLobbyParticipantDto[] = [
                {
                    playerId: 'player1',
                    name: 'Player 1',
                    avatar: Avatar.BlueArcher,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
                {
                    playerId: 'player2',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Defense,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            // Simulate players changed event
            playersChangedSubject.next({
                roomId: 'room-123',
                participants,
            });

            // Verify playerCount was updated but maxPlayers unchanged
            expect(service.playerCount()).toBe(2);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(service.maxPlayers()).toBe(4); // Should remain 4
        });

        it('should set maxPlayers when locked room has maxPlayers=0', () => {
            // Set up the state - room is locked with maxPlayers=0 (not initialized)
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 0,
                maxPlayers: 0,
                manuallyLocked: false,
            });

            // Create test participants data
            const participants: CompleteLobbyParticipantDto[] = [
                {
                    playerId: 'player1',
                    name: 'Player 1',
                    avatar: Avatar.BlueArcher,
                    attributeModifier: Attribute.Attack,
                    attributes: {} as Record<Attribute, number>,
                },
                {
                    playerId: 'player2',
                    name: 'Player 2',
                    avatar: Avatar.RedWarrior,
                    attributeModifier: Attribute.Defense,
                    attributes: {} as Record<Attribute, number>,
                },
            ];

            // Simulate players changed event
            playersChangedSubject.next({
                roomId: 'room-123',
                participants,
            });

            // Verify playerCount and maxPlayers were updated
            expect(service.playerCount()).toBe(2);
            expect(service.maxPlayers()).toBe(2); // maxPlayers should now match playerCount
        });
    });

    describe('isAtMaxCapacity computed signal', () => {
        it('should be true when playerCount equals maxPlayers', () => {
            // Set up the state
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 4,
                maxPlayers: 4,
                manuallyLocked: false,
            });

            expect((service as any).isAtMaxCapacity()).toBeTrue();
        });

        it('should be true when playerCount exceeds maxPlayers', () => {
            // Set up the state
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 5,
                maxPlayers: 4,
                manuallyLocked: false,
            });

            expect((service as any).isAtMaxCapacity()).toBeTrue();
        });

        it('should be false when playerCount is less than maxPlayers', () => {
            // Set up the state
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 3,
                maxPlayers: 4,
                manuallyLocked: false,
            });

            expect((service as any).isAtMaxCapacity()).toBeFalse();
        });

        it('should be false when maxPlayers is 0', () => {
            // Set up the state
            (service as any).state.set({
                isRoomLocked: true,
                isToggling: false,
                playerCount: 3,
                maxPlayers: 0,
                manuallyLocked: false,
            });

            expect((service as any).isAtMaxCapacity()).toBeFalse();
        });
    });
});
