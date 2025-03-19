import { TestBed } from '@angular/core/testing';
import { CompleteLobbyParticipant } from '@app/models/participants';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { AvatarAvailabilityService } from './avatar-availability.service';

describe('AvatarAvailabilityService', () => {
    let service: AvatarAvailabilityService;
    let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;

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
        const mockLobbyState = jasmine.createSpyObj('LobbyStateService', [], {
            players: jasmine.createSpy('players'),
        });

        TestBed.configureTestingModule({
            providers: [AvatarAvailabilityService, { provide: LobbyStateService, useValue: mockLobbyState }],
        });

        service = TestBed.inject(AvatarAvailabilityService);
        mockLobbyStateService = TestBed.inject(LobbyStateService) as jasmine.SpyObj<LobbyStateService>;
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

    it('should correctly identify an avatar as available', () => {
        mockLobbyStateService.players.and.returnValue([]);
        expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
    });

    it('should correctly identify an avatar as unavailable', () => {
        const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];

        mockLobbyStateService.players.and.returnValue(players);
        expect(service.isAvatarAvailable(usedAvatars[0])).toBeFalse();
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
});
