// /* eslint-disable @typescript-eslint/no-explicit-any */
// import { provideZoneChangeDetection } from '@angular/core';
// import { TestBed } from '@angular/core/testing';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';

// import { CompleteLobbyParticipant, ParticipantDto } from '@app/interfaces/player/participant.interface';
// import { ParticipantMapperService } from './participant-mapper.service';

// describe('ParticipantMapperService', () => {
//     let service: ParticipantMapperService;

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [ParticipantMapperService, provideZoneChangeDetection({ eventCoalescing: false })],
//         });
//         service = TestBed.inject(ParticipantMapperService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('mapToParticipant', () => {
//         it('should correctly map DTO to participant', () => {
//             const mockDto: ParticipantDto = {
//                 playerId: 'player-123',
//                 name: 'TestPlayer',
//                 avatar: Avatar.BlueArcher,
//                 attributeModifier: Attribute.Attack,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 90,
//                     [Attribute.Defense]: 70,
//                 },
//             };
//             const id = 'test-id';

//             const result = service.mapToParticipant(mockDto, id);

//             const expectedParticipant: CompleteLobbyParticipant = {
//                 id,
//                 name: 'TestPlayer',
//                 avatar: Avatar.BlueArcher,
//                 attributeModifier: Attribute.Attack,
//                 attributes: {
//                     [Attribute.Health]: 100,
//                     [Attribute.Speed]: 80,
//                     [Attribute.Attack]: 90,
//                     [Attribute.Defense]: 70,
//                 },
//             };
//             expect(result).toEqual(expectedParticipant);
//         });
//     });

//     describe('mapParticipantsList', () => {
//         it('should correctly map list of DTOs to participants', () => {
//             const mockDtos: ParticipantDto[] = [
//                 {
//                     playerId: 'player-1',
//                     name: 'Player One',
//                     avatar: Avatar.BlueArcher,
//                     attributeModifier: Attribute.Health,
//                     attributes: {
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 80,
//                         [Attribute.Attack]: 70,
//                         [Attribute.Defense]: 60,
//                     },
//                 },
//                 {
//                     playerId: 'player-2',
//                     name: 'Player Two',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Speed,
//                     attributes: {
//                         [Attribute.Health]: 90,
//                         [Attribute.Speed]: 100,
//                         [Attribute.Attack]: 80,
//                         [Attribute.Defense]: 70,
//                     },
//                 },
//             ];
//             const socketId = 'socket-123';

//             const result = service.mapParticipantsList(mockDtos, socketId);

//             const expectedParticipants: CompleteLobbyParticipant[] = [
//                 {
//                     id: 'player-1',
//                     name: 'Player One',
//                     avatar: Avatar.BlueArcher,
//                     attributeModifier: Attribute.Health,
//                     attributes: {
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 80,
//                         [Attribute.Attack]: 70,
//                         [Attribute.Defense]: 60,
//                     },
//                 },
//                 {
//                     id: 'player-2',
//                     name: 'Player Two',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Speed,
//                     attributes: {
//                         [Attribute.Health]: 90,
//                         [Attribute.Speed]: 100,
//                         [Attribute.Attack]: 80,
//                         [Attribute.Defense]: 70,
//                     },
//                 },
//             ];
//             expect(result).toEqual(expectedParticipants);
//         });

//         it('should use socketId when playerId is not present', () => {
//             const mockDtos: ParticipantDto[] = [
//                 {
//                     playerId: '',
//                     name: 'Player One',
//                     avatar: Avatar.BlueArcher,
//                     attributeModifier: Attribute.Health,
//                     attributes: {
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 80,
//                         [Attribute.Attack]: 70,
//                         [Attribute.Defense]: 60,
//                     },
//                 },
//             ];
//             const socketId = 'socket-123';

//             const result = service.mapParticipantsList(mockDtos, socketId);

//             expect(result[0].id).toEqual(socketId);
//         });

//         it('should return empty array for null or undefined input', () => {
//             const socketId = 'socket-123';

//             expect(service.mapParticipantsList(null as any, socketId)).toEqual([]);
//             expect(service.mapParticipantsList(undefined as any, socketId)).toEqual([]);
//         });

//         it('should return empty array for non-array input', () => {
//             const socketId = 'socket-123';

//             expect(service.mapParticipantsList({} as any, socketId)).toEqual([]);
//         });

//         it('should filter out invalid participants', () => {
//             const mockDtos: any[] = [
//                 {
//                     playerId: 'player-1',
//                     name: 'Player One',
//                     avatar: Avatar.BlueArcher,
//                     attributeModifier: Attribute.Health,
//                     attributes: {
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 80,
//                         [Attribute.Attack]: 70,
//                         [Attribute.Defense]: 60,
//                     },
//                 },
//                 {
//                     playerId: 'player-2',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Speed,
//                     attributes: {
//                         [Attribute.Health]: 90,
//                         [Attribute.Speed]: 100,
//                         [Attribute.Attack]: 80,
//                         [Attribute.Defense]: 70,
//                     },
//                 },
//                 {
//                     playerId: 'player-3',
//                     name: 'Player Three',
//                     attributeModifier: Attribute.Defense,
//                     attributes: {
//                         [Attribute.Health]: 85,
//                         [Attribute.Speed]: 75,
//                         [Attribute.Attack]: 65,
//                         [Attribute.Defense]: 95,
//                     },
//                 },
//                 {
//                     playerId: 'player-4',
//                     name: 'Player Four',
//                     avatar: Avatar.YellowWarrior,
//                     attributes: {
//                         [Attribute.Health]: 85,
//                         [Attribute.Speed]: 75,
//                         [Attribute.Attack]: 65,
//                         [Attribute.Defense]: 95,
//                     },
//                 },
//                 {
//                     playerId: 'player-5',
//                     name: 'Player Five',
//                     avatar: Avatar.GoblinTnt,
//                     attributeModifier: Attribute.Attack,
//                 },

//                 null,
//             ];
//             const socketId = 'socket-123';

//             const result = service.mapParticipantsList(mockDtos, socketId);

//             expect(result.length).toBe(1);
//             expect(result[0].id).toBe('player-1');
//         });
//     });

//     describe('createHostParticipant', () => {
//         it('should create a host participant with provided values', () => {
//             const hostId = 'host-123';
//             const name = 'Host Player';
//             const avatar = Avatar.YellowWarrior;
//             const attributeModifier = Attribute.Defense;
//             const attributes = {
//                 [Attribute.Health]: 110,
//                 [Attribute.Speed]: 85,
//                 [Attribute.Attack]: 75,
//                 [Attribute.Defense]: 95,
//             };

//             const result = service.createHostParticipant(hostId, name, avatar, attributeModifier, attributes);

//             const expectedHost: CompleteLobbyParticipant = {
//                 id: hostId,
//                 name,
//                 avatar,
//                 attributeModifier,
//                 attributes,
//             };
//             expect(result).toEqual(expectedHost);
//         });
//     });

//     describe('filterValidParticipants', () => {
//         it('should filter out invalid participants', () => {
//             const mockParticipants: any[] = [
//                 {
//                     playerId: 'player-1',
//                     name: 'Player One',
//                     avatar: Avatar.BlueArcher,
//                     attributeModifier: Attribute.Health,
//                     attributes: {
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 80,
//                         [Attribute.Attack]: 70,
//                         [Attribute.Defense]: 60,
//                     },
//                 },
//                 {
//                     playerId: 'player-2',
//                     avatar: Avatar.RedWarrior,
//                     attributeModifier: Attribute.Speed,
//                     attributes: {
//                         [Attribute.Health]: 90,
//                         [Attribute.Speed]: 100,
//                         [Attribute.Attack]: 80,
//                         [Attribute.Defense]: 70,
//                     },
//                 },
//                 {
//                     playerId: 'player-3',
//                     name: 'Player Three',
//                     avatar: Avatar.GoblinTorch,
//                     attributeModifier: Attribute.Attack,
//                     attributes: {
//                         [Attribute.Health]: 80,
//                         [Attribute.Speed]: 85,
//                         [Attribute.Attack]: 100,
//                         [Attribute.Defense]: 75,
//                     },
//                 },
//             ];

//             const result = (service as any).filterValidParticipants(mockParticipants);

//             expect(result.length).toBe(2);
//             expect(result[0].playerId).toBe('player-1');
//             expect(result[1].playerId).toBe('player-3');
//         });

//         it('should handle empty array', () => {
//             const result = (service as any).filterValidParticipants([]);

//             expect(result).toEqual([]);
//         });

//         it('should filter out participants with any missing required fields', () => {
//             const mockParticipants: any[] = [
//                 {
//                     playerId: 'player-1',
//                     name: 'Player One',
//                     attributeModifier: Attribute.Health,
//                     attributes: {
//                         [Attribute.Health]: 100,
//                         [Attribute.Speed]: 80,
//                         [Attribute.Attack]: 70,
//                         [Attribute.Defense]: 60,
//                     },
//                 },
//                 {
//                     playerId: 'player-2',
//                     name: 'Player Two',
//                     avatar: Avatar.RedWarrior,
//                     attributes: {
//                         [Attribute.Health]: 90,
//                         [Attribute.Speed]: 100,
//                         [Attribute.Attack]: 80,
//                         [Attribute.Defense]: 70,
//                     },
//                 },
//                 {
//                     playerId: 'player-3',
//                     name: 'Player Three',
//                     avatar: Avatar.GoblinTorch,
//                     attributeModifier: Attribute.Attack,
//                 },
//             ];

//             const result = (service as any).filterValidParticipants(mockParticipants);

//             expect(result.length).toBe(0);
//         });
//     });
// });
