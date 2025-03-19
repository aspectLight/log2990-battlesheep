// import { TestBed } from '@angular/core/testing';
// import { CompleteLobbyParticipantDto, LobbyPlayersChangedEventDto, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { WaitingRoomDtoMapperService } from './waiting-room-dto-mapper.service';

// describe('WaitingRoomDtoMapperService', () => {
//     let service: WaitingRoomDtoMapperService;

//     const TEST_AVATAR = Avatar.BlueArcher;
//     const TEST_ATTRIBUTE_MODIFIER = Attribute.Attack;
//     const TEST_ATTRIBUTES: Record<Attribute, number> = {
//         [Attribute.Health]: 10,
//         [Attribute.Speed]: 5,
//         [Attribute.Attack]: 8,
//         [Attribute.Defense]: 6,
//     };

//     const TEST_PLAYER2_HEALTH = 12;
//     const TEST_PLAYER2_SPEED = 4;
//     const TEST_PLAYER2_ATTACK = 6;
//     const TEST_PLAYER2_DEFENSE = 9;

//     const TEST_EVENT_HEALTH = 5;
//     const TEST_EVENT_SPEED = 10;
//     const TEST_EVENT_ATTACK = 3;
//     const TEST_EVENT_DEFENSE = 7;

//     const mockWaitingRoomPlayers: WaitingRoomPlayerDto[] = [
//         {
//             id: 'player1',
//             name: 'John',
//             avatar: TEST_AVATAR,
//             attributeModifier: TEST_ATTRIBUTE_MODIFIER,
//             attributes: TEST_ATTRIBUTES,
//         },
//         {
//             id: 'player2',
//             name: 'Jane',
//             avatar: Avatar.RedWarrior,
//             attributeModifier: Attribute.Defense,
//             attributes: {
//                 [Attribute.Health]: TEST_PLAYER2_HEALTH,
//                 [Attribute.Speed]: TEST_PLAYER2_SPEED,
//                 [Attribute.Attack]: TEST_PLAYER2_ATTACK,
//                 [Attribute.Defense]: TEST_PLAYER2_DEFENSE,
//             },
//         },
//     ];

//     const mockLobbyParticipants: CompleteLobbyParticipantDto[] = [
//         {
//             playerId: 'player1',
//             name: 'John',
//             avatar: TEST_AVATAR,
//             attributeModifier: TEST_ATTRIBUTE_MODIFIER,
//             attributes: TEST_ATTRIBUTES,
//         },
//         {
//             playerId: 'player2',
//             name: 'Jane',
//             avatar: Avatar.RedWarrior,
//             attributeModifier: Attribute.Defense,
//             attributes: {
//                 [Attribute.Health]: TEST_PLAYER2_HEALTH,
//                 [Attribute.Speed]: TEST_PLAYER2_SPEED,
//                 [Attribute.Attack]: TEST_PLAYER2_ATTACK,
//                 [Attribute.Defense]: TEST_PLAYER2_DEFENSE,
//             },
//         },
//     ];

//     const mockLobbyEvent: LobbyPlayersChangedEventDto = {
//         roomId: 'room123',
//         participants: mockLobbyParticipants,
//         socketIds: {
//             player1: 'socket1',
//             player2: 'socket2',
//         },
//     };

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [WaitingRoomDtoMapperService],
//         });
//         service = TestBed.inject(WaitingRoomDtoMapperService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('convertWaitingRoomPlayersToParticipants', () => {
//         it('should convert WaitingRoomPlayerDto array to ParticipantDto array', () => {
//             const result = service.convertWaitingRoomPlayersToParticipants(mockWaitingRoomPlayers);

//             expect(result.length).toBe(2);

//             expect(result[0].name).toBe('John');
//             expect(result[0].avatar).toBe(TEST_AVATAR);
//             expect(result[0].attributeModifier).toBe(TEST_ATTRIBUTE_MODIFIER);
//             expect(result[0].attributes).toEqual(TEST_ATTRIBUTES);

//             expect(result[1].name).toBe('Jane');
//             expect(result[1].avatar).toBe(Avatar.RedWarrior);
//             expect(result[1].attributeModifier).toBe(Attribute.Defense);
//             expect(result[1].attributes[Attribute.Defense]).toBe(TEST_PLAYER2_DEFENSE);
//         });

//         it('should return empty array for null or undefined input', () => {
//             expect(service.convertWaitingRoomPlayersToParticipants(null as unknown as WaitingRoomPlayerDto[])).toEqual([]);
//             expect(service.convertWaitingRoomPlayersToParticipants(undefined as unknown as WaitingRoomPlayerDto[])).toEqual([]);
//         });

//         it('should return empty array for empty input array', () => {
//             expect(service.convertWaitingRoomPlayersToParticipants([])).toEqual([]);
//         });

//         it('should filter out null or undefined players', () => {
//             const playersWithNull: WaitingRoomPlayerDto[] = [
//                 mockWaitingRoomPlayers[0],
//                 null as unknown as WaitingRoomPlayerDto,
//                 mockWaitingRoomPlayers[1],
//                 undefined as unknown as WaitingRoomPlayerDto,
//             ];

//             const result = service.convertWaitingRoomPlayersToParticipants(playersWithNull);

//             expect(result.length).toBe(2);
//             expect(result[0].name).toBe('John');
//             expect(result[1].name).toBe('Jane');
//         });

//         it('should handle players with missing optional properties', () => {
//             const incompletePlayer: WaitingRoomPlayerDto = {
//                 id: 'player3',
//             };

//             const players = [incompletePlayer];
//             const result = service.convertWaitingRoomPlayersToParticipants(players);

//             expect(result.length).toBe(1);
//             expect(result[0].name).toBeUndefined();
//             expect(result[0].avatar).toBeUndefined();
//             expect(result[0].attributeModifier).toBeUndefined();
//             expect(result[0].attributes).toBeUndefined();
//         });
//     });

//     describe('convertLobbyEventToParticipants', () => {
//         it('should convert LobbyPlayersChangedEventDto to ParticipantDto array', () => {
//             const result = service.convertLobbyEventToParticipants(mockLobbyEvent);

//             expect(result.length).toBe(2);

//             expect(result[0].playerId).toBe('player1');
//             expect(result[1].playerId).toBe('player2');

//             expect(result[0].name).toBe('John');
//             expect(result[0].avatar).toBe(TEST_AVATAR);
//             expect(result[0].attributeModifier).toBe(TEST_ATTRIBUTE_MODIFIER);
//             expect(result[0].attributes).toEqual(TEST_ATTRIBUTES);

//             expect(result[1].name).toBe('Jane');
//             expect(result[1].avatar).toBe(Avatar.RedWarrior);
//             expect(result[1].attributeModifier).toBe(Attribute.Defense);
//             expect(result[1].attributes[Attribute.Defense]).toBe(TEST_PLAYER2_DEFENSE);
//         });

//         it('should return empty array when participants is null or undefined', () => {
//             const emptyEvent: LobbyPlayersChangedEventDto = {
//                 roomId: 'room123',
//                 participants: null as unknown as CompleteLobbyParticipantDto[],
//                 socketIds: {},
//             };

//             expect(service.convertLobbyEventToParticipants(emptyEvent)).toEqual([]);

//             const undefinedEvent: LobbyPlayersChangedEventDto = {
//                 roomId: 'room123',
//                 participants: undefined as unknown as CompleteLobbyParticipantDto[],
//                 socketIds: {},
//             };

//             expect(service.convertLobbyEventToParticipants(undefinedEvent)).toEqual([]);
//         });

//         it('should return empty array when participants is not an array', () => {
//             const badEvent = {
//                 roomId: 'room123',
//                 participants: 'not an array' as unknown as CompleteLobbyParticipantDto[],
//                 socketIds: {},
//             };

//             expect(service.convertLobbyEventToParticipants(badEvent)).toEqual([]);
//         });

//         it('should map all participant properties correctly', () => {
//             const event: LobbyPlayersChangedEventDto = {
//                 roomId: 'room123',
//                 participants: [
//                     {
//                         playerId: 'player123',
//                         name: 'TestPlayer',
//                         avatar: Avatar.GoblinTorch,
//                         attributeModifier: Attribute.Speed,
//                         attributes: {
//                             [Attribute.Health]: TEST_EVENT_HEALTH,
//                             [Attribute.Speed]: TEST_EVENT_SPEED,
//                             [Attribute.Attack]: TEST_EVENT_ATTACK,
//                             [Attribute.Defense]: TEST_EVENT_DEFENSE,
//                         },
//                     },
//                 ],
//             };

//             const result = service.convertLobbyEventToParticipants(event);

//             expect(result.length).toBe(1);
//             expect(result[0].playerId).toBe('player123');
//             expect(result[0].name).toBe('TestPlayer');
//             expect(result[0].avatar).toBe(Avatar.GoblinTorch);
//             expect(result[0].attributeModifier).toBe(Attribute.Speed);
//             expect(result[0].attributes).toEqual({
//                 [Attribute.Health]: TEST_EVENT_HEALTH,
//                 [Attribute.Speed]: TEST_EVENT_SPEED,
//                 [Attribute.Attack]: TEST_EVENT_ATTACK,
//                 [Attribute.Defense]: TEST_EVENT_DEFENSE,
//             });
//         });
//     });
// });
