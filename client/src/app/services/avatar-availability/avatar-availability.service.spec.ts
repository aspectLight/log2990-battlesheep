import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CompleteLobbyParticipant } from '@app/models/participants';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { ClaimAvatarRequestDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Observable, of } from 'rxjs';
import { AvatarAvailabilityService } from './avatar-availability.service';

describe('AvatarAvailabilityService', () => {
    let service: AvatarAvailabilityService;
    let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
    let mockSocketService: jasmine.SpyObj<WaitingRoomSocketService>;

    const usedAvatars = [Avatar.BlueWarrior, Avatar.RedWarrior];
    const unusedAvatar = Avatar.YellowWarrior;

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
        const mockLobbyState = jasmine.createSpyObj('LobbyStateService', [], {
            players: jasmine.createSpy('players'),
        });

        const mockSocket = jasmine.createSpyObj('WaitingRoomSocketService', ['claimAvatar', 'onAvatarClaimCountChanged']);

        mockSocket.claimAvatar.and.returnValue(of({ success: true }));
        mockSocket.onAvatarClaimCountChanged.and.returnValue(new Observable());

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

    it('should return available avatars correctly', () => {
        const players: CompleteLobbyParticipant[] = [
            createMockParticipant('1', 'Player1', usedAvatars[0]),
            createMockParticipant('2', 'Player2', usedAvatars[1]),
        ];

        mockLobbyStateService.players.and.returnValue(players);

        expect(service.availableAvatars()).toEqual(Object.values(Avatar).filter((a) => !usedAvatars.includes(a)));
    });

    it('should correctly identify an avatar as available when unused', () => {
        mockLobbyStateService.players.and.returnValue([]);
        expect(service.isAvatarAvailable(unusedAvatar)).toBeTrue();
    });

    it('should correctly identify an avatar as unavailable when used by another player', () => {
        const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];

        mockLobbyStateService.players.and.returnValue(players);
        expect(service.isAvatarAvailable(usedAvatars[0])).toBeFalse();
    });

    it('should consider claimed avatar as available even if used by others', async () => {
        const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];
        mockLobbyStateService.players.and.returnValue(players);

        await service.claimAvatar('room-123', usedAvatars[0]);

        expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
    });

    it('should return the correct owner of an avatar', () => {
        const player = createMockParticipant('1', 'Player1', usedAvatars[0]);
        mockLobbyStateService.players.and.returnValue([player]);
        expect(service.getAvatarOwner(usedAvatars[0])).toEqual(player);
    });

    it('should return null for an unowned avatar', () => {
        mockLobbyStateService.players.and.returnValue([]);
        expect(service.getAvatarOwner(usedAvatars[0])).toBeNull();
    });

    it('should successfully claim an available avatar', async () => {
        mockLobbyStateService.players.and.returnValue([]);
        mockSocketService.claimAvatar.and.returnValue(of({ success: true }));

        const result = await service.claimAvatar('room-123', unusedAvatar);

        expect(result).toBeTrue();
        expect(service.claimedAvatar()).toEqual(unusedAvatar);
        expect(mockSocketService.claimAvatar).toHaveBeenCalledWith({
            roomId: 'room-123',
            playerAvatar: unusedAvatar,
        });
    });

    it('should fail to claim an unavailable avatar', async () => {
        mockSocketService.claimAvatar.and.returnValue(of({ success: false }));

        const result = await service.claimAvatar('room-123', usedAvatars[0]);

        expect(result).toBeFalse();
        expect(service.claimedAvatar()).toBeNull();
    });

    it('should reset claimed avatar correctly', async () => {
        mockSocketService.claimAvatar.and.returnValue(of({ success: true }));

        await service.claimAvatar('room-123', unusedAvatar);
        expect(service.claimedAvatar()).toEqual(unusedAvatar);

        service.resetClaimedAvatar();
        expect(service.claimedAvatar()).toBeNull();
    });

    it('should include previously used avatar in available avatars when claimed', async () => {
        const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];
        mockLobbyStateService.players.and.returnValue(players);
        mockSocketService.claimAvatar.and.returnValue(of({ success: true }));

        await service.claimAvatar('room-123', usedAvatars[0]);

        const availableAvatars = service.availableAvatars();
        expect(availableAvatars).toContain(usedAvatars[0]);
    });

    it('should handle error during avatar claim', async () => {
        mockSocketService.claimAvatar.and.throwError('Network error');

        const result = await service.claimAvatar('room-123', unusedAvatar);

        expect(result).toBeFalse();
        expect(service.claimedAvatar()).toBeNull();
    });

    it('should create a proper claim request with correct data', async () => {
        mockSocketService.claimAvatar.and.returnValue(of({ success: true }));

        await service.claimAvatar('test-room', unusedAvatar);

        const expectedRequest: ClaimAvatarRequestDto = {
            roomId: 'test-room',
            playerAvatar: unusedAvatar,
        };

        expect(mockSocketService.claimAvatar).toHaveBeenCalledWith(expectedRequest);
    });
});
