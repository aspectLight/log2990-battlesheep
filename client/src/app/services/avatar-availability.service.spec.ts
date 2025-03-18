import { TestBed } from '@angular/core/testing';
import { CompleteLobbyParticipant } from '@app/models/participants';
import { ClaimAvatarRequestDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { of } from 'rxjs';
import { AvatarAvailabilityService } from './avatar-availability.service';
import { LobbyStateService } from './lobby-state.service';
import { WaitingRoomSocketService } from './waiting-room-socket.service';

describe('AvatarAvailabilityService', () => {
    let service: AvatarAvailabilityService;
    let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
    let mockSocketService: jasmine.SpyObj<WaitingRoomSocketService>;

    // Utiliser les vraies valeurs de l'enum Avatar
    const usedAvatars = [Avatar.BlueWarrior, Avatar.RedWarrior];
    const testRoomId = 'test-room-id';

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

        const mockWaitingRoomSocket = jasmine.createSpyObj('WaitingRoomSocketService', ['claimAvatar', 'onAvatarClaimCountChanged']);

        mockWaitingRoomSocket.onAvatarClaimCountChanged.and.returnValue(
            of({
                roomId: 'test-room-id',
                avatars: [Avatar.BlueWarrior, Avatar.RedWarrior],
            }),
        );

        TestBed.configureTestingModule({
            providers: [
                AvatarAvailabilityService,
                { provide: LobbyStateService, useValue: mockLobbyState },
                { provide: WaitingRoomSocketService, useValue: mockWaitingRoomSocket },
            ],
        });

        service = TestBed.inject(AvatarAvailabilityService);
        mockLobbyStateService = TestBed.inject(LobbyStateService) as jasmine.SpyObj<LobbyStateService>;
        mockSocketService = TestBed.inject(WaitingRoomSocketService) as jasmine.SpyObj<WaitingRoomSocketService>;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('availableAvatars', () => {
        it('should return available avatars correctly', () => {
            const players: CompleteLobbyParticipant[] = [
                createMockParticipant('1', 'Player1', usedAvatars[0]),
                createMockParticipant('2', 'Player2', usedAvatars[1]),
            ];

            mockLobbyStateService.players.and.returnValue(players);

            expect(service.availableAvatars()).toEqual(Object.values(Avatar).filter((a) => !usedAvatars.includes(a)));
        });

        it('should include claimed avatar in available avatars', () => {
            const players: CompleteLobbyParticipant[] = [
                createMockParticipant('1', 'Player1', usedAvatars[0]),
                createMockParticipant('2', 'Player2', usedAvatars[1]),
            ];

            mockLobbyStateService.players.and.returnValue(players);

            // Espionner la méthode privée et définir la valeur du signal
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).claimedAvatarSignal.set(usedAvatars[0]);

            expect(service.availableAvatars()).toContain(usedAvatars[0]);
        });
    });

    describe('avatarStatuses', () => {
        it('should correctly identify an avatar as available', () => {
            mockLobbyStateService.players.and.returnValue([]);
            expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
        });

        it('should correctly identify an avatar as unavailable', () => {
            const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];

            mockLobbyStateService.players.and.returnValue(players);
            expect(service.isAvatarAvailable(usedAvatars[0])).toBeFalse();
        });

        it('should mark claimed avatar as available even if used by another player', () => {
            const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];
            mockLobbyStateService.players.and.returnValue(players);

            // Espionner la méthode privée et définir la valeur du signal
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).claimedAvatarSignal.set(usedAvatars[0]);

            expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
        });
    });

    describe('getAvatarOwner', () => {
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

    describe('claimAvatar', () => {
        it('should successfully claim an available avatar', async () => {
            const mockResponseSuccess = { success: true };
            mockSocketService.claimAvatar.and.returnValue(of(mockResponseSuccess));

            const result = await service.claimAvatar(testRoomId, usedAvatars[0]);

            expect(result).toBeTrue();
            expect(mockSocketService.claimAvatar).toHaveBeenCalledWith({
                roomId: testRoomId,
                playerAvatar: usedAvatars[0],
            });

            // Vérifier que le signal a été mis à jour
            expect(service.claimedAvatar()).toEqual(usedAvatars[0]);
        });

        it('should handle failure when claiming an avatar', async () => {
            const mockResponseFailure = { success: false };
            mockSocketService.claimAvatar.and.returnValue(of(mockResponseFailure));

            const result = await service.claimAvatar(testRoomId, usedAvatars[0]);

            expect(result).toBeFalse();
            expect(mockSocketService.claimAvatar).toHaveBeenCalled();

            // Vérifier que le signal n'a pas été mis à jour
            expect(service.claimedAvatar()).toBeNull();
        });

        it('should handle exceptions during claim process', async () => {
            mockSocketService.claimAvatar.and.throwError('Test error');

            const result = await service.claimAvatar(testRoomId, usedAvatars[0]);

            expect(result).toBeFalse();
        });
    });

    describe('createClaimRequest', () => {
        it('should create a proper claim request object', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const request = (service as any).createClaimRequest(testRoomId, usedAvatars[0]);

            const expected: ClaimAvatarRequestDto = {
                roomId: testRoomId,
                playerAvatar: usedAvatars[0],
            };

            expect(request).toEqual(expected);
        });
    });

    describe('sendClaimRequest', () => {
        it('should handle successful claim request', async () => {
            const mockRequestData: ClaimAvatarRequestDto = {
                roomId: testRoomId,
                playerAvatar: usedAvatars[0],
            };

            mockSocketService.claimAvatar.and.returnValue(of({ success: true }));

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = await (service as any).sendClaimRequest(mockRequestData, usedAvatars[0]);

            expect(result).toBeTrue();
            expect(service.claimedAvatar()).toEqual(usedAvatars[0]);
        });

        it('should handle failed claim request', async () => {
            const mockRequestData: ClaimAvatarRequestDto = {
                roomId: testRoomId,
                playerAvatar: usedAvatars[0],
            };

            mockSocketService.claimAvatar.and.returnValue(of({ success: false }));

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = await (service as any).sendClaimRequest(mockRequestData, usedAvatars[0]);

            expect(result).toBeFalse();
            expect(service.claimedAvatar()).toBeNull();
        });
    });

    describe('resetClaimedAvatar', () => {
        it('should reset the claimed avatar signal to null', () => {
            // D'abord, définir une valeur
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (service as any).claimedAvatarSignal.set(usedAvatars[0]);
            expect(service.claimedAvatar()).toEqual(usedAvatars[0]);

            // Puis la réinitialiser
            service.resetClaimedAvatar();
            expect(service.claimedAvatar()).toBeNull();
        });
    });

    describe('subscribeToClaimCountChanges', () => {
        it('should subscribe to avatar claim count changes', () => {
            // Réinitialiser le service pour vérifier le comportement du constructeur
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                providers: [
                    AvatarAvailabilityService,
                    { provide: LobbyStateService, useValue: mockLobbyStateService },
                    { provide: WaitingRoomSocketService, useValue: mockSocketService },
                ],
            });

            mockSocketService.onAvatarClaimCountChanged.and.returnValue(
                of({
                    roomId: 'test-room-id',
                    avatars: [Avatar.BlueWarrior, Avatar.RedWarrior],
                }),
            );

            service = TestBed.inject(AvatarAvailabilityService);

            expect(mockSocketService.onAvatarClaimCountChanged).toHaveBeenCalled();
        });
    });

    describe('buildAvatarOwnerMap', () => {
        it('should build a map of avatars to player owners', () => {
            const players: CompleteLobbyParticipant[] = [
                createMockParticipant('1', 'Player1', usedAvatars[0]),
                createMockParticipant('2', 'Player2', usedAvatars[1]),
            ];

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).buildAvatarOwnerMap(players);

            expect(result.get(usedAvatars[0])).toEqual(players[0]);
            expect(result.get(usedAvatars[1])).toEqual(players[1]);
            expect(result.size).toBe(2);
        });

        it('should handle players without avatars', () => {
            const players: CompleteLobbyParticipant[] = [
                createMockParticipant('1', 'Player1', usedAvatars[0]),
                { ...createMockParticipant('2', 'Player2', usedAvatars[1]), avatar: null as unknown as Avatar },
            ];

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).buildAvatarOwnerMap(players);

            expect(result.get(usedAvatars[0])).toEqual(players[0]);
            expect(result.size).toBe(1);
        });
    });

    describe('buildAvatarStatusMap', () => {
        it('should build a status map for all avatars', () => {
            const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];

            const avatarMap = new Map<Avatar, CompleteLobbyParticipant>();
            avatarMap.set(usedAvatars[0], players[0]);

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).buildAvatarStatusMap(avatarMap, null);

            // Vérifier qu'on a un statut pour chaque avatar possible
            expect(Object.keys(result).length).toBe(Object.values(Avatar).length);

            // Vérifier que l'avatar utilisé est marqué comme non disponible
            expect(result[usedAvatars[0]].isAvailable).toBeFalse();
            expect(result[usedAvatars[0]].owner).toBe(players[0]);

            // Vérifier qu'un avatar non utilisé est marqué comme disponible
            const unusedAvatar = Object.values(Avatar).find((a) => !usedAvatars.includes(a));
            if (unusedAvatar) {
                expect(result[unusedAvatar].isAvailable).toBeTrue();
                expect(result[unusedAvatar].owner).toBeNull();
            }
        });

        it('should mark claimed avatar as available even if it has an owner', () => {
            const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];

            const avatarMap = new Map<Avatar, CompleteLobbyParticipant>();
            avatarMap.set(usedAvatars[0], players[0]);

            const claimedAvatar = usedAvatars[0];

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (service as any).buildAvatarStatusMap(avatarMap, claimedAvatar);

            // Vérifier que l'avatar réclamé est marqué comme disponible malgré son propriétaire
            expect(result[claimedAvatar].isAvailable).toBeTrue();
            expect(result[claimedAvatar].owner).toBe(players[0]);
        });
    });

    describe('ngOnDestroy', () => {
        it('should complete the destroy subject', () => {
            // Espionner le Subject pour vérifier qu'il est complété
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const nextSpy = spyOn((service as any).destroy$, 'next');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const completeSpy = spyOn((service as any).destroy$, 'complete');

            service.ngOnDestroy();

            expect(nextSpy).toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        });
    });
});
