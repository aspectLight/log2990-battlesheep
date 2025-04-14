/* eslint-disable @typescript-eslint/no-explicit-any */
import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { AvailableCharacterEventDto, AvatarClaimCountChangedDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Subject, of } from 'rxjs';

fdescribe('AvatarAvailabilityService', () => {
    let service: AvatarAvailabilityService;
    let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
    let mockSocketService: jasmine.SpyObj<WaitingRoomSocketService>;
    let availableCharactersSubject: Subject<AvailableCharacterEventDto>;
    let avatarClaimCountSubject: Subject<AvatarClaimCountChangedDto>;
    let playersMock: CompleteLobbyParticipant[];
    const TEST_ROOM_ID = 'test-room-id';

    // Use actual values from Avatar enum
    const usedAvatars = [Avatar.BlueWarrior, Avatar.RedWarrior];

    // Create complete participants with all required attributes
    const createMockParticipant = (id: string, name: string, avatar: Avatar): CompleteLobbyParticipant => ({
        id,
        name,
        avatar,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 3,
            [Attribute.Speed]: 2,
        },
    });

    beforeEach(() => {
        // Initialize with empty array
        playersMock = [];

        availableCharactersSubject = new Subject<AvailableCharacterEventDto>();
        avatarClaimCountSubject = new Subject<AvatarClaimCountChangedDto>();

        // Create mock for LobbyStateService
        mockLobbyStateService = jasmine.createSpyObj('LobbyStateService', ['updatePlayers']);
        // Mock the players signal function
        (mockLobbyStateService as any).players = jasmine.createSpy('players').and.callFake(() => playersMock);

        // Create mock for WaitingRoomSocketService
        mockSocketService = jasmine.createSpyObj('WaitingRoomSocketService', [
            'onAvailableCharactersChanged',
            'onAvatarClaimCountChanged',
            'claimAvatar',
        ]);

        mockSocketService.onAvailableCharactersChanged.and.returnValue(availableCharactersSubject);
        mockSocketService.onAvatarClaimCountChanged.and.returnValue(avatarClaimCountSubject);
        mockSocketService.claimAvatar.and.returnValue(of({ success: true }));

        TestBed.configureTestingModule({
            providers: [
                AvatarAvailabilityService,
                { provide: LobbyStateService, useValue: mockLobbyStateService },
                { provide: WaitingRoomSocketService, useValue: mockSocketService },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(AvatarAvailabilityService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('isAvatarAvailable', () => {
        it('should consider null avatar as available', () => {
            // Act & Assert
            expect(service.isAvatarAvailable(null)).toBeTrue();
        });

        it('should consider avatar as available when no players have claimed it', () => {
            // Make sure all avatars are available initially
            availableCharactersSubject.next({
                roomId: TEST_ROOM_ID,
                avatars: Object.values(Avatar),
            });

            // Act & Assert
            expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
        });

        it('should consider avatar as unavailable when owned by another player', () => {
            // Arrange
            playersMock = [createMockParticipant('1', 'Player1', usedAvatars[0])];

            // Mark all avatars except the used one as available
            const availableAvatars = Object.values(Avatar).filter((a) => a !== usedAvatars[0]);
            availableCharactersSubject.next({
                roomId: TEST_ROOM_ID,
                avatars: availableAvatars,
            });

            // Act & Assert
            expect(service.isAvatarAvailable(usedAvatars[0])).toBeFalse();
        });

        it('should consider avatar as available if it is claimed by the current user', () => {
            // Arrange
            (service as any).claimedAvatarSignal.set(usedAvatars[0]);

            // Act & Assert
            expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
        });
    });

    describe('getAvatarOwner', () => {
        it('should return the correct owner of an avatar', () => {
            // Arrange
            const player = createMockParticipant('1', 'Player1', usedAvatars[0]);
            playersMock = [player];

            // Act & Assert
            expect(service.getAvatarOwner(usedAvatars[0])).toEqual(player);
        });

        it('should return null for an unowned avatar', () => {
            // Arrange - empty players array
            playersMock = [];

            // Act & Assert
            expect(service.getAvatarOwner(usedAvatars[0])).toBeNull();
        });
    });

    describe('claimAvatar', () => {
        it('should claim an avatar successfully and update claimed avatar', async () => {
            // Arrange
            const roomId = 'test-room';
            const avatar = usedAvatars[0];

            // Act
            const result = await service.claimAvatar(roomId, avatar);

            // Assert
            expect(result).toBeTrue();
            expect(mockSocketService.claimAvatar).toHaveBeenCalledWith({
                roomId,
                playerAvatar: avatar,
            });
        });

        it('should return false when claim request fails', async () => {
            // Arrange
            mockSocketService.claimAvatar.and.returnValue(of({ success: false }));

            // Act
            const result = await service.claimAvatar('test-room', usedAvatars[0]);

            // Assert
            expect(result).toBeFalse();
        });

        it('should handle errors and return false', async () => {
            // Arrange
            mockSocketService.claimAvatar.and.throwError('Network error');

            // Act
            const result = await service.claimAvatar('test-room', usedAvatars[0]);

            // Assert
            expect(result).toBeFalse();
        });
    });

    describe('reset', () => {
        it('should reset claimed avatar and re-subscribe to socket events', () => {
            // Arrange
            (service as any).claimedAvatarSignal.set(usedAvatars[0]);
            const destroyNextSpy = spyOn((service as any).destroy$, 'next');
            mockSocketService.onAvatarClaimCountChanged.calls.reset();
            mockSocketService.onAvailableCharactersChanged.calls.reset();

            // Act
            service.reset();

            // Assert
            expect(destroyNextSpy).toHaveBeenCalled();
            expect(mockSocketService.onAvatarClaimCountChanged).toHaveBeenCalled();
            expect(mockSocketService.onAvailableCharactersChanged).toHaveBeenCalled();
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete destroy subject', () => {
            // Arrange
            const destroyNextSpy = spyOn((service as any).destroy$, 'next');
            const destroyCompleteSpy = spyOn((service as any).destroy$, 'complete');

            // Act
            service.ngOnDestroy();

            // Assert
            expect(destroyNextSpy).toHaveBeenCalled();
            expect(destroyCompleteSpy).toHaveBeenCalled();
        });
    });

    describe('socket subscriptions', () => {
        it('should subscribe to avatar claim count changes on initialization', () => {
            // Assert
            expect(mockSocketService.onAvatarClaimCountChanged).toHaveBeenCalled();
            expect(mockSocketService.onAvailableCharactersChanged).toHaveBeenCalled();
        });

        it('should handle avatar claim count changed event', () => {
            // Arrange
            spyOn<any>(service, 'updateClaimedAvatarsMap').and.callThrough();
            spyOn<any>(service, 'refreshLobbyPlayers').and.callThrough();

            // Act
            avatarClaimCountSubject.next({
                roomId: TEST_ROOM_ID,
                avatars: [Avatar.YellowWarrior, Avatar.RedWarrior],
            });

            // Assert
            expect((service as any).updateClaimedAvatarsMap).toHaveBeenCalledWith([Avatar.YellowWarrior, Avatar.RedWarrior]);
            expect((service as any).refreshLobbyPlayers).toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).toHaveBeenCalled();
        });

        it('should handle available characters changed event', () => {
            // Arrange
            spyOn<any>(service, 'updateClaimedAvatarsMap').and.callThrough();
            spyOn<any>(service, 'refreshLobbyPlayers').and.callThrough();

            // Act
            availableCharactersSubject.next({
                roomId: TEST_ROOM_ID,
                avatars: [Avatar.BlueArcher, Avatar.GoblinTorch],
            });

            // Assert
            expect((service as any).updateClaimedAvatarsMap).toHaveBeenCalledWith([Avatar.BlueArcher, Avatar.GoblinTorch]);
            expect((service as any).refreshLobbyPlayers).toHaveBeenCalled();
            expect(mockLobbyStateService.updatePlayers).toHaveBeenCalled();
        });
    });
});
