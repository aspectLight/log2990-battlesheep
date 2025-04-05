// import { TestBed } from '@angular/core/testing';
// import { CompleteLobbyParticipant } from '@app/models/participants';
// import { AvailableCharacterEventDto } from '@common/dtos/room-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { Subject, of } from 'rxjs';
// import { AvatarAvailabilityService } from '../avatar-availability.service';
// import { LobbyStateService } from '../lobby-state.service';
// import { WaitingRoomSocketService } from '../waiting-room-socket.service';

// describe('AvatarAvailabilityService', () => {
//     let service: AvatarAvailabilityService;
//     let mockLobbyStateService: jasmine.SpyObj<LobbyStateService>;
//     let mockSocketService: jasmine.SpyObj<WaitingRoomSocketService>;
//     let availableCharactersSubject: Subject<AvailableCharacterEventDto>;

//     // Utiliser les vraies valeurs de l'enum Avatar
//     const usedAvatars = [Avatar.BlueWarrior, Avatar.RedWarrior];

//     // Créer des participants complets avec tous les attributs requis
//     const createMockParticipant = (id: string, name: string, avatar: Avatar): CompleteLobbyParticipant => ({
//         id,
//         name,
//         avatar,
//         attributeModifier: Attribute.Attack,
//         attributes: {
//             [Attribute.Health]: 10,
//             [Attribute.Attack]: 5,
//             [Attribute.Defense]: 3,
//             [Attribute.Speed]: 2,
//         },
//     });

//     beforeEach(() => {
//         availableCharactersSubject = new Subject<AvailableCharacterEventDto>();

//         const mockLobbyState = jasmine.createSpyObj('LobbyStateService', [], {
//             players: jasmine.createSpy('players'),
//         });

//         const mockSocket = jasmine.createSpyObj('WaitingRoomSocketService', [
//             'onAvailableCharactersChanged',
//             'onAvatarClaimCountChanged',
//             'claimAvatar',
//         ]);

//         mockSocket.onAvailableCharactersChanged.and.returnValue(availableCharactersSubject);
//         mockSocket.onAvatarClaimCountChanged.and.returnValue(of({}));
//         mockSocket.claimAvatar.and.returnValue(of({ success: true }));

//         TestBed.configureTestingModule({
//             providers: [
//                 AvatarAvailabilityService,
//                 { provide: LobbyStateService, useValue: mockLobbyState },
//                 { provide: WaitingRoomSocketService, useValue: mockSocket },
//             ],
//         });

//         service = TestBed.inject(AvatarAvailabilityService);
//         mockLobbyStateService = TestBed.inject(LobbyStateService) as jasmine.SpyObj<LobbyStateService>;
//         mockSocketService = TestBed.inject(WaitingRoomSocketService) as jasmine.SpyObj<WaitingRoomSocketService>;
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should correctly identify an avatar as available', () => {
//         mockLobbyStateService.players.and.returnValue([]);

//         // Simulate server available avatars event
//         const availableAvatars = Object.values(Avatar);
//         availableCharactersSubject.next({ roomId: 'test-room', avatars: availableAvatars });

//         expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
//     });

//     it('should correctly identify an avatar as unavailable when owned by another player', () => {
//         const players: CompleteLobbyParticipant[] = [createMockParticipant('1', 'Player1', usedAvatars[0])];

//         mockLobbyStateService.players.and.returnValue(players);

//         // Simulate server available avatars event
//         const availableAvatars = Object.values(Avatar);
//         availableCharactersSubject.next({ roomId: 'test-room', avatars: availableAvatars });

//         expect(service.isAvatarAvailable(usedAvatars[0])).toBeFalse();
//     });

//     it('should correctly identify an avatar as unavailable when not in server available list', () => {
//         mockLobbyStateService.players.and.returnValue([]);

//         // Simulate server available avatars event with limited avatars
//         const availableAvatars = [Avatar.BluePawn, Avatar.YellowPawn];
//         availableCharactersSubject.next({ roomId: 'test-room', avatars: availableAvatars });

//         expect(service.isAvatarAvailable(usedAvatars[0])).toBeFalse();
//     });

//     it('should return the correct owner of an avatar', () => {
//         const player = createMockParticipant('1', 'Player1', usedAvatars[0]);
//         mockLobbyStateService.players.and.returnValue([player]);

//         // Simulate server available avatars event
//         const availableAvatars = Object.values(Avatar);
//         availableCharactersSubject.next({ roomId: 'test-room', avatars: availableAvatars });

//         expect(service.getAvatarOwner(usedAvatars[0])).toEqual(player);
//     });

//     it('should return null for an unowned avatar', () => {
//         mockLobbyStateService.players.and.returnValue([]);

//         // Simulate server available avatars event
//         const availableAvatars = Object.values(Avatar);
//         availableCharactersSubject.next({ roomId: 'test-room', avatars: availableAvatars });

//         expect(service.getAvatarOwner(usedAvatars[0])).toBeNull();
//     });

//     it('should consider avatar as available if it is claimed by the current user', async () => {
//         const players: CompleteLobbyParticipant[] = [];
//         mockLobbyStateService.players.and.returnValue(players);

//         // Simulate server available avatars event
//         const availableAvatars = Object.values(Avatar);
//         availableCharactersSubject.next({ roomId: 'test-room', avatars: availableAvatars });

//         // Claim an avatar
//         await service.claimAvatar('test-room', usedAvatars[0]);

//         // The claimed avatar should be available to the current user
//         expect(service.isAvatarAvailable(usedAvatars[0])).toBeTrue();
//     });

//     it('should subscribe to socket services on initialization', () => {
//         expect(mockSocketService.onAvailableCharactersChanged).toHaveBeenCalled();
//         expect(mockSocketService.onAvatarClaimCountChanged).toHaveBeenCalled();
//     });
// });
