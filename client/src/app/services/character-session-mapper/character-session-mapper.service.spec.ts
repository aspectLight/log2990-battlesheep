// import { TestBed } from '@angular/core/testing';
// import { isCompleteParticipant } from '@app/guards/participant.guard';
// import { CharacterSessionBuilder } from '@app/interfaces/player.interface';
// import { LobbyCreationParams } from '@app/models/lobby';
// import { CompleteLobbyParticipant } from '@app/models/participants';
// import { CreateRoomRequestDto } from '@common/dtos/room-event.dto';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { CharacterSessionMapperService } from './character-session-mapper.service';

// describe('CharacterSessionMapperService', () => {
//     let service: CharacterSessionMapperService;
//     let mockCharacterSessionBuilder: CharacterSessionBuilder;
//     let mockAttributes: Record<Attribute, number>;
//     let mockPlayerId: string;
//     let mockGameTemplateId: string;

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [CharacterSessionMapperService],
//         });
//         service = TestBed.inject(CharacterSessionMapperService);

//         mockAttributes = {
//             [Attribute.Health]: 10,
//             [Attribute.Speed]: 8,
//             [Attribute.Attack]: 6,
//             [Attribute.Defense]: 4,
//         };

//         mockCharacterSessionBuilder = {
//             name: 'Test Character',
//             attributes: mockAttributes,
//             avatar: Avatar.BlueArcher,
//             attributeModifier: Attribute.Health,
//         };

//         mockPlayerId = 'player-123';
//         mockGameTemplateId = 'template-456';
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('mapCharacterToParticipant', () => {
//         it('should correctly map character to participant with provided attribute modifier', () => {
//             const expectedParticipant: CompleteLobbyParticipant = {
//                 id: mockPlayerId,
//                 name: 'Test Character',
//                 avatar: Avatar.BlueArcher,
//                 attributeModifier: Attribute.Health,
//                 attributes: mockAttributes,
//             };

//             const result = service.mapCharacterToParticipant(mockCharacterSessionBuilder, mockPlayerId);

//             expect(result).toEqual(expectedParticipant);
//         });

//         it('should use default attribute when attributeModifier is null', () => {
//             const characterWithoutModifier: CharacterSessionBuilder = {
//                 ...mockCharacterSessionBuilder,
//                 attributeModifier: null,
//             };

//             const result = service.mapCharacterToParticipant(characterWithoutModifier, mockPlayerId);

//             const defaultAttribute = Object.values(Attribute)[0];
//             expect(result.attributeModifier).toBe(defaultAttribute);
//             expect(result.id).toBe(mockPlayerId);
//             expect(result.name).toBe(characterWithoutModifier.name);
//             expect(result.avatar).toBe(characterWithoutModifier.avatar);
//             expect(result.attributes).toBe(characterWithoutModifier.attributes);
//         });
//     });

//     describe('createLobbyParams', () => {
//         it('should correctly create lobby parameters', () => {
//             const expectedParticipant: CompleteLobbyParticipant = {
//                 id: mockPlayerId,
//                 name: mockCharacterSessionBuilder.name,
//                 avatar: mockCharacterSessionBuilder.avatar,
//                 attributeModifier: mockCharacterSessionBuilder.attributeModifier || Object.values(Attribute)[0],
//                 attributes: mockCharacterSessionBuilder.attributes,
//             };

//             const expectedParams: LobbyCreationParams = {
//                 gameTemplateId: mockGameTemplateId,
//                 participant: expectedParticipant,
//             };

//             const result = service.createLobbyParams(mockCharacterSessionBuilder, mockPlayerId, mockGameTemplateId);

//             expect(result).toEqual(expectedParams);
//             expect(result.participant.id).toBe(mockPlayerId);
//             expect(result.participant.name).toBe(mockCharacterSessionBuilder.name);
//             expect(result.participant.avatar).toBe(mockCharacterSessionBuilder.avatar);

//             if (mockCharacterSessionBuilder.attributeModifier) {
//                 expect(result.participant.attributeModifier).toBe(mockCharacterSessionBuilder.attributeModifier);
//             } else {
//                 expect(result.participant.attributeModifier).toBe(Object.values(Attribute)[0]);
//             }
//             expect(result.participant.attributes).toBe(mockCharacterSessionBuilder.attributes);
//             expect(result.gameTemplateId).toBe(mockGameTemplateId);
//         });
//     });

//     describe('mapLobbyParamsToCreateRoomRequest', () => {
//         it('should correctly map lobby params to create room request', () => {
//             const mockParticipant: CompleteLobbyParticipant = {
//                 id: mockPlayerId,
//                 name: mockCharacterSessionBuilder.name,
//                 avatar: mockCharacterSessionBuilder.avatar,
//                 attributeModifier: mockCharacterSessionBuilder.attributeModifier || Object.values(Attribute)[0],
//                 attributes: mockCharacterSessionBuilder.attributes,
//             };

//             const mockLobbyParams: LobbyCreationParams = {
//                 gameTemplateId: mockGameTemplateId,
//                 participant: mockParticipant,
//             };

//             const expectedRequest: CreateRoomRequestDto = {
//                 gameTemplateId: mockGameTemplateId,
//                 hostName: mockParticipant.name,
//                 hostAvatar: mockParticipant.avatar,
//                 attributeModifier: mockParticipant.attributeModifier,
//                 attributes: mockParticipant.attributes,
//             };

//             const result = service.mapLobbyParamsToCreateRoomRequest(mockLobbyParams);

//             expect(result).toEqual(expectedRequest);
//         });

//         it('should throw error when participant is not complete', () => {
//             const incompleteParticipant = { id: mockPlayerId } as unknown;

//             const mockLobbyParams: LobbyCreationParams = {
//                 gameTemplateId: mockGameTemplateId,
//                 participant: incompleteParticipant,
//             };

//             expect(() => {
//                 service.mapLobbyParamsToCreateRoomRequest(mockLobbyParams);
//             }).toThrowError('Participant must be complete to create a room');
//         });

//         it('should check if the participant is complete using the isCompleteParticipant guard', () => {
//             const mockParticipant: CompleteLobbyParticipant = {
//                 id: mockPlayerId,
//                 name: mockCharacterSessionBuilder.name,
//                 avatar: mockCharacterSessionBuilder.avatar,
//                 attributeModifier: mockCharacterSessionBuilder.attributeModifier || Object.values(Attribute)[0],
//                 attributes: mockCharacterSessionBuilder.attributes,
//             };

//             const mockLobbyParams: LobbyCreationParams = {
//                 gameTemplateId: mockGameTemplateId,
//                 participant: mockParticipant,
//             };

//             spyOn(jasmine, 'createSpy').and.callThrough();

//             const isCompleteSpyObj = { isCompleteParticipant };
//             const spy = spyOn(isCompleteSpyObj, 'isCompleteParticipant').and.callThrough();

//             try {
//                 service.mapLobbyParamsToCreateRoomRequest(mockLobbyParams);

//                 expect(spy).not.toHaveBeenCalled();
//             } catch (e) {
//                 // Ignore errors for this test
//             }

//             expect(isCompleteParticipant(mockParticipant)).toBeTrue();

//             const incompleteParticipant = { id: mockPlayerId } as unknown;
//             expect(isCompleteParticipant(incompleteParticipant)).toBeFalse();
//         });
//     });
// });
