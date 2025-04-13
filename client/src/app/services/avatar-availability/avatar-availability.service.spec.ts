/* eslint-disable @typescript-eslint/no-explicit-any */
import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { AvailableCharacterEventDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Subject, of } from 'rxjs';

fdescribe('AvatarAvailabilityService', () => {
    let service: AvatarAvailabilityService;
    let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
    let mockSocketService: jasmine.SpyObj<WaitingRoomSocketService>;
    let availableCharactersSubject: Subject<AvailableCharacterEventDto>;

    // Utiliser les vraies valeurs de l'enum Avatar
    const usedAvatars = [Avatar.BlueWarrior, Avatar.RedWarrior];

    // Créer des participants complets avec tous les attributs requis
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
        availableCharactersSubject = new Subject<AvailableCharacterEventDto>();

        const mockLobbyState = jasmine.createSpyObj('LobbyStateService', [], {
            players: jasmine.createSpy('players'),
        });

        const mockSocket = jasmine.createSpyObj('WaitingRoomSocketService', [
            'onAvailableCharactersChanged',
            'onAvatarClaimCountChanged',
            'claimAvatar',
        ]);

        mockSocket.onAvailableCharactersChanged.and.returnValue(availableCharactersSubject);
        mockSocket.onAvatarClaimCountChanged.and.returnValue(of({}));
        mockSocket.claimAvatar.and.returnValue(of({ success: true }));

        TestBed.configureTestingModule({
            providers: [
                AvatarAvailabilityService,
                { provide: LobbyStateService, useValue: mockLobbyState },
                { provide: WaitingRoomSocketService, useValue: mockSocket },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(AvatarAvailabilityService);
        mockLobbyStateService = TestBed.inject(LobbyStateService) as jasmine.SpyObj<LobbyStateService>;
        mockSocketService = TestBed.inject(WaitingRoomSocketService) as jasmine.SpyObj<WaitingRoomSocketService>;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('isAvatarAvailable', () => {
        it('should consider null avatar as available', () => {
            // Arrange
            mockLobbyStateService.players.and.returnValue([]);

            // Act & Assert
            expect(service.isAvatarAvailable(null)).toBeTrue();
        });

        it('should consider avatar as available when no players have claimed it', () => {
            // Arrange
            mockLobbyStateService.players.and.returnValue([]);

            // Act & Assert
            expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
        });

        it('should consider avatar as unavailable when owned by another player', () => {
            // Arrange
            const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];
            mockLobbyStateService.players.and.returnValue(players);

            // Act & Assert
            expect(service.isAvatarAvailable(usedAvatars[0])).toBeFalse();
        });

        it('should consider avatar as available if it is claimed by the current user', () => {
            // Arrange
            mockLobbyStateService.players.and.returnValue([]);
            (service as any).claimedAvatarSignal.set(usedAvatars[0]);

            // Act & Assert
            expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
        });
    });

    describe('getAvatarOwner', () => {
        it('should return the correct owner of an avatar', () => {
            // Arrange
            const player = createMockParticipant('1', 'Player1', usedAvatars[0]);
            mockLobbyStateService.players.and.returnValue([player]);

            // Act & Assert
            expect(service.getAvatarOwner(usedAvatars[0])).toEqual(player);
        });

        it('should return null for an unowned avatar', () => {
            // Arrange
            mockLobbyStateService.players.and.returnValue([]);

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
            expect(service.claimedAvatar()).toEqual(avatar);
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
            expect(service.claimedAvatar()).toBeNull();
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

    describe('computed signals', () => {
        it('should expose availableAvatars computed signal', () => {
            // Arrange
            mockLobbyStateService.players.and.returnValue([]);

            // Act & Assert
            expect(service.availableAvatars()).toEqual(jasmine.arrayContaining(Object.values(Avatar)));
        });

        it('should filter used avatars in availableAvatars computed signal', () => {
            // Arrange
            const players = [createMockParticipant('1', 'Player1', usedAvatars[0])];
            mockLobbyStateService.players.and.returnValue(players);

            // Act
            const availableAvatars = service.availableAvatars();

            // Assert
            expect(availableAvatars).not.toContain(usedAvatars[0]);
            expect(availableAvatars.length).toBeLessThan(Object.values(Avatar).length);
        });

        it('should include claimed avatar in availableAvatars even if used by others', () => {
            // Arrange
            const players = [createMockParticipant('1', 'Player1', usedAvatars[0])];
            mockLobbyStateService.players.and.returnValue(players);
            (service as any).claimedAvatarSignal.set(usedAvatars[0]);

            // Act
            const availableAvatars = service.availableAvatars();

            // Assert
            expect(availableAvatars).toContain(usedAvatars[0]);
        });

        it('should expose avatarStatuses computed signal', () => {
            // Arrange
            mockLobbyStateService.players.and.returnValue([]);

            // Act
            const statuses = service.avatarStatuses();

            // Assert
            Object.values(Avatar).forEach((avatar) => {
                expect(statuses[avatar]).toBeDefined();
                expect(statuses[avatar].isAvailable).toBeTrue();
                expect(statuses[avatar].owner).toBeNull();
            });
        });

        it('should expose claimedAvatar computed signal', () => {
            // Arrange
            (service as any).claimedAvatarSignal.set(usedAvatars[0]);

            // Act & Assert
            expect(service.claimedAvatar()).toBe(usedAvatars[0]);
        });
    });

    describe('reset', () => {
        it('should reset claimed avatar and re-subscribe to socket events', () => {
            // Arrange
            (service as any).claimedAvatarSignal.set(usedAvatars[0]);
            const destroyNextSpy = spyOn((service as any).destroy$, 'next');
            mockSocketService.onAvatarClaimCountChanged.calls.reset();

            // Act
            service.reset();

            // Assert
            expect(service.claimedAvatar()).toBeNull();
            expect(destroyNextSpy).toHaveBeenCalled();
            expect(mockSocketService.onAvatarClaimCountChanged).toHaveBeenCalled();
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
        });
    });
});
