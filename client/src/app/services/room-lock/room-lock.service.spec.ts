/* eslint-disable max-lines */
import { DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, of, throwError } from 'rxjs';

import { WAITING_ROOM_NOTIFICATIONS } from '@app/constants/notification.constants';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { CompleteLobbyParticipantDto, LobbyPlayersChangedEventDto, RoomLockStatusChangedDto } from '@common/dtos/room-event.dto';
import { RoomLockService } from './room-lock.service';

import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

describe('RoomLockService', () => {
    let service: RoomLockService;
    let mockLobbyFacade: jasmine.SpyObj<LobbyFacadeService>;
    let mockWaitingRoomSocket: jasmine.SpyObj<WaitingRoomSocketService>;
    let mockNotificationService: jasmine.SpyObj<NotificationNavigationService>;
    let mockDestroyRef: DestroyRef;

    // Subjects to control observable emissions in tests
    let lockStatusSubject: BehaviorSubject<RoomLockStatusChangedDto>;
    let playersChangedSubject: BehaviorSubject<LobbyPlayersChangedEventDto>;

    beforeEach(() => {
        // Create mock for DestroyRef
        mockDestroyRef = {
            onDestroy: jasmine.createSpy('onDestroy'),
        } as unknown as DestroyRef;

        // Create signal for roomId
        const mockRoomId = jasmine.createSpy('roomId');
        mockRoomId.and.returnValue('test-room-id');

        // Mock LobbyFacadeService
        mockLobbyFacade = jasmine.createSpyObj('LobbyFacadeService', [], {
            roomId: mockRoomId,
        });

        // Create subjects for observable events
        lockStatusSubject = new BehaviorSubject<RoomLockStatusChangedDto>({
            roomId: 'test-room-id',
            isLocked: false,
        });

        playersChangedSubject = new BehaviorSubject<LobbyPlayersChangedEventDto>({
            roomId: 'test-room-id',
            participants: [],
        });

        // Mock WaitingRoomSocketService
        mockWaitingRoomSocket = jasmine.createSpyObj('WaitingRoomSocketService', [
            'lockRoom',
            'unlockRoom',
            'onRoomLockStatusChanged',
            'onPlayersChanged',
        ]);

        mockWaitingRoomSocket.onRoomLockStatusChanged.and.returnValue(lockStatusSubject.asObservable());
        mockWaitingRoomSocket.onPlayersChanged.and.returnValue(playersChangedSubject.asObservable());

        // Mock NotificationNavigationService
        mockNotificationService = jasmine.createSpyObj('NotificationNavigationService', ['showErrorAndNavigate']);

        TestBed.configureTestingModule({
            providers: [
                RoomLockService,
                { provide: LobbyFacadeService, useValue: mockLobbyFacade },
                { provide: WaitingRoomSocketService, useValue: mockWaitingRoomSocket },
                { provide: NotificationNavigationService, useValue: mockNotificationService },
                { provide: DestroyRef, useValue: mockDestroyRef },
            ],
        });

        service = TestBed.inject(RoomLockService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initialize signals with default values', () => {
        expect(service.isRoomLocked()).toBeFalse();
        expect(service.isTogglingLock()).toBeFalse();
        expect(service.playerCount()).toBe(0);
        expect(service.maxPlayers()).toBe(0);
        expect(service.isManuallyLocked()).toBeFalse();
        expect(service.isAtMaxCapacity()).toBeFalse();
    });

    it('should setup room lock status subscription', () => {
        expect(mockWaitingRoomSocket.onRoomLockStatusChanged).toHaveBeenCalled();
    });

    it('should setup players changed subscription', () => {
        expect(mockWaitingRoomSocket.onPlayersChanged).toHaveBeenCalled();
    });

    describe('isUnlockButtonDisabled', () => {
        it('should disable button when at max capacity and not manually locked', () => {
            // Arrange
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const participants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
            ];

            // Set state via event emissions
            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants,
            });

            // Force lock the room and set max players
            lockStatusSubject.next({
                roomId: 'test-room-id',
                isLocked: true,
            });

            // Manually set maxPlayers to match current player count
            (service as any).state.update((state: any) => ({
                ...state,
                maxPlayers: 2,
                manuallyLocked: false,
            }));

            // Act
            const result = service.isUnlockButtonDisabled();

            // Assert
            expect(result).toBeTrue();
            expect(service.playerCount()).toBe(2);
            expect(service.maxPlayers()).toBe(2);
            expect(service.isAtMaxCapacity()).toBeTrue();
            expect(service.isManuallyLocked()).toBeFalse();
        });

        it('should enable button when not at max capacity', () => {
            // Arrange
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const participants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
            ];

            // Set state via event emissions
            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants,
            });

            // Manually set maxPlayers higher than current count
            (service as any).state.update((state: any) => ({
                ...state,
                maxPlayers: 2,
            }));

            // Act
            const result = service.isUnlockButtonDisabled();

            // Assert
            expect(result).toBeFalse();
            expect(service.playerCount()).toBe(1);
            expect(service.maxPlayers()).toBe(2);
            expect(service.isAtMaxCapacity()).toBeFalse();
        });

        it('should enable button when manually locked, even at max capacity', () => {
            // Arrange
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const participants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
            ];

            // Set state via event emissions
            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants,
            });

            // Manually set the state
            (service as any).state.update((state: any) => ({
                ...state,
                maxPlayers: 2,
                manuallyLocked: true,
            }));

            // Act
            const result = service.isUnlockButtonDisabled();

            // Assert
            expect(result).toBeFalse();
            expect(service.playerCount()).toBe(2);
            expect(service.maxPlayers()).toBe(2);
            expect(service.isAtMaxCapacity()).toBeTrue();
            expect(service.isManuallyLocked()).toBeTrue();
        });

        it('should enable button when max players is 0', () => {
            // Arrange
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const participants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
            ];

            // Set state via event emissions
            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants,
            });

            // Max players is still 0 by default

            // Act
            const result = service.isUnlockButtonDisabled();

            // Assert
            expect(result).toBeFalse();
            expect(service.playerCount()).toBe(2);
            expect(service.maxPlayers()).toBe(0);
            expect(service.isAtMaxCapacity()).toBeFalse();
        });
    });

    describe('toggleRoomLock', () => {
        it('should throw error when roomId is not available', async () => {
            // Arrange
            (mockLobbyFacade.roomId as jasmine.Spy).and.returnValue(null);

            // Act & Assert
            await expectAsync(service.toggleRoomLock()).toBeRejectedWithError('Room not found');
        });

        it('should lock room successfully', async () => {
            // Arrange
            mockWaitingRoomSocket.lockRoom.and.returnValue(
                of({
                    success: true,
                    isLocked: true,
                }),
            );

            // Act
            await service.toggleRoomLock();

            // Assert
            expect(mockWaitingRoomSocket.lockRoom).toHaveBeenCalledWith('test-room-id');
            expect(service.isTogglingLock()).toBeFalse();
            expect(service.isManuallyLocked()).toBeTrue();
        });

        it('should unlock room successfully', async () => {
            // Arrange
            // Set room as locked first
            (service as any).state.update((state: any) => ({
                ...state,
                isRoomLocked: true,
                manuallyLocked: true,
            }));

            mockWaitingRoomSocket.unlockRoom.and.returnValue(
                of({
                    success: true,
                    isLocked: false,
                }),
            );

            // Act
            await service.toggleRoomLock();

            // Assert
            expect(mockWaitingRoomSocket.unlockRoom).toHaveBeenCalledWith('test-room-id');
            expect(service.isTogglingLock()).toBeFalse();
        });

        it('should handle failed lock attempt', async () => {
            // Arrange
            mockWaitingRoomSocket.lockRoom.and.returnValue(
                of({
                    success: false,
                    isLocked: false,
                }),
            );

            // Act
            await service.toggleRoomLock();

            // Assert
            expect(mockWaitingRoomSocket.lockRoom).toHaveBeenCalledWith('test-room-id');
            expect(mockNotificationService.showErrorAndNavigate).toHaveBeenCalledWith(
                WAITING_ROOM_NOTIFICATIONS.failedLockRoom.title,
                WAITING_ROOM_NOTIFICATIONS.failedLockRoom.message,
                '',
            );
            expect(service.isManuallyLocked()).toBeFalse();
            expect(service.isTogglingLock()).toBeFalse();
        });

        it('should handle failed unlock attempt', async () => {
            // Arrange
            // Set room as locked first
            (service as any).state.update((state: any) => ({
                ...state,
                isRoomLocked: true,
                manuallyLocked: true,
            }));

            mockWaitingRoomSocket.unlockRoom.and.returnValue(
                of({
                    success: false,
                    isLocked: true,
                }),
            );

            // Act
            await service.toggleRoomLock();

            // Assert
            expect(mockWaitingRoomSocket.unlockRoom).toHaveBeenCalledWith('test-room-id');
            expect(mockNotificationService.showErrorAndNavigate).toHaveBeenCalledWith(
                WAITING_ROOM_NOTIFICATIONS.failedUnlockRoom.title,
                WAITING_ROOM_NOTIFICATIONS.failedUnlockRoom.message,
                '',
            );
            expect(service.isTogglingLock()).toBeFalse();
        });

        it('should handle exception and show error notification', async () => {
            // Arrange
            mockWaitingRoomSocket.lockRoom.and.returnValue(throwError(() => new Error('Network error')));

            // Act
            await service.toggleRoomLock();

            // Assert
            expect(mockWaitingRoomSocket.lockRoom).toHaveBeenCalledWith('test-room-id');
            expect(mockNotificationService.showErrorAndNavigate).toHaveBeenCalledWith(
                WAITING_ROOM_NOTIFICATIONS.toggleError.title,
                WAITING_ROOM_NOTIFICATIONS.toggleError.message,
                '',
            );
            expect(service.isTogglingLock()).toBeFalse();
        });
    });

    describe('setupRoomLockStatusSubscription', () => {
        it('should update room lock state when lock status changes - locking', () => {
            // Act
            lockStatusSubject.next({
                roomId: 'test-room-id',
                isLocked: true,
            });

            // Assert
            expect(service.isRoomLocked()).toBeTrue();
        });

        it('should update room lock state when lock status changes - unlocking', () => {
            // Arrange
            // First lock the room
            lockStatusSubject.next({
                roomId: 'test-room-id',
                isLocked: true,
            });

            // Set manually locked
            (service as any).state.update((state: any) => ({
                ...state,
                manuallyLocked: true,
            }));

            // Act - unlock the room
            lockStatusSubject.next({
                roomId: 'test-room-id',
                isLocked: false,
            });

            // Assert
            expect(service.isRoomLocked()).toBeFalse();
            expect(service.isManuallyLocked()).toBeFalse();
        });

        it('should keep manuallyLocked flag when lock status changes without unlocking', () => {
            // Arrange
            // First lock the room and set manually locked
            (service as any).state.update((state: any) => ({
                ...state,
                isRoomLocked: true,
                manuallyLocked: true,
            }));

            // Act - changing lock status but still locked
            lockStatusSubject.next({
                roomId: 'test-room-id',
                isLocked: true,
            });

            // Assert
            expect(service.isRoomLocked()).toBeTrue();
            expect(service.isManuallyLocked()).toBeTrue();
        });
    });

    describe('setupPlayersChangedSubscription', () => {
        it('should update player count when players change', () => {
            // Arrange
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const participants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
            ];

            // Act
            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants,
            });

            // Assert
            expect(service.playerCount()).toBe(2);
        });

        it('should set max players when room is locked, max players is 0 and not manually locked', () => {
            // Arrange
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const participants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
            ];

            // Set room as locked
            (service as any).state.update((state: any) => ({
                ...state,
                isRoomLocked: true,
                maxPlayers: 0,
                manuallyLocked: false,
            }));

            // Act
            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants,
            });

            // Assert
            expect(service.playerCount()).toBe(2);
            expect(service.maxPlayers()).toBe(2);
        });

        it('should not set max players when room is locked but manually locked', () => {
            // Arrange
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const participants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
            ];

            // Set room as locked and manually locked
            (service as any).state.update((state: any) => ({
                ...state,
                isRoomLocked: true,
                maxPlayers: 0,
                manuallyLocked: true,
            }));

            // Act
            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants,
            });

            // Assert
            expect(service.playerCount()).toBe(2);
            expect(service.maxPlayers()).toBe(0); // Should remain unchanged
        });

        it('should update maxPlayers when player count decreases in a locked room that is not manually locked', () => {
            // Arrange - first set the initial state
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const initialParticipants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
                { playerId: '3', name: 'Player 3', avatar: Avatar.BlueWarrior, attributeModifier: Attribute.Attack, attributes: defaultAttributes },
            ];

            // Set initial state with players and locked room
            (service as any).state.update((state: any) => ({
                ...state,
                isRoomLocked: true,
                playerCount: initialParticipants.length,
                maxPlayers: initialParticipants.length,
                manuallyLocked: false,
            }));

            // Act - simulate a player leaving
            const updatedParticipants = initialParticipants.slice(0, 2); // Remove one player

            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants: updatedParticipants,
            });

            // Assert
            expect(service.playerCount()).toBe(2);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(service.maxPlayers()).toBe(3); // Should be previous count + 1
            expect(service.isManuallyLocked()).toBeFalse();
        });

        it('should not update maxPlayers when player count decreases in a manually locked room', () => {
            // Arrange - first set the initial state
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const initialParticipants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
                { playerId: '3', name: 'Player 3', avatar: Avatar.BlueWarrior, attributeModifier: Attribute.Attack, attributes: defaultAttributes },
            ];

            // Set initial state with players and locked room
            (service as any).state.update((state: any) => ({
                ...state,
                isRoomLocked: true,
                playerCount: initialParticipants.length,
                maxPlayers: initialParticipants.length,
                manuallyLocked: true,
            }));

            // Act - simulate a player leaving
            const updatedParticipants = initialParticipants.slice(0, 2); // Remove one player

            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants: updatedParticipants,
            });

            // Assert
            expect(service.playerCount()).toBe(2);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(service.maxPlayers()).toBe(3); // Should remain unchanged
            expect(service.isManuallyLocked()).toBeTrue(); // Should remain true
        });

        it('should not update maxPlayers when player count increases', () => {
            // Arrange - first set the initial state
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const initialParticipants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
            ];

            // Set initial state
            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants: initialParticipants,
            });

            // Set a specific max players value
            (service as any).state.update((state: any) => ({
                ...state,
                maxPlayers: 3,
            }));

            // Act - simulate players joining
            const updatedParticipants = [
                ...initialParticipants,
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
            ];

            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants: updatedParticipants,
            });

            // Assert
            expect(service.playerCount()).toBe(2);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(service.maxPlayers()).toBe(3); // Should remain unchanged
        });

        it('should not update maxPlayers when room is not locked', () => {
            // Arrange
            const defaultAttributes: Record<Attribute, number> = {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            };

            const participants: CompleteLobbyParticipantDto[] = [
                { playerId: '1', name: 'Player 1', avatar: Avatar.BluePawn, attributeModifier: Attribute.Health, attributes: defaultAttributes },
                { playerId: '2', name: 'Player 2', avatar: Avatar.RedPawn, attributeModifier: Attribute.Speed, attributes: defaultAttributes },
            ];

            // Set initial state (room not locked)
            (service as any).state.update((state: any) => ({
                ...state,
                isRoomLocked: false,
                maxPlayers: 5,
            }));

            // Act - update player count
            playersChangedSubject.next({
                roomId: 'test-room-id',
                participants,
            });

            // Assert
            expect(service.playerCount()).toBe(2);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(service.maxPlayers()).toBe(5); // Should remain unchanged
        });
    });
});
