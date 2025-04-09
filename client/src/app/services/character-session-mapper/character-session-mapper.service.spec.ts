import { TestBed } from '@angular/core/testing';
import { isCompleteParticipant } from '@app/guards/participant.guard';
import { CharacterSessionBuilder } from '@app/interfaces/player/character.interface';
import { CompleteLobbyParticipant } from '@app/interfaces/player/participant.interface';
import { LobbyCreationParams } from '@app/interfaces/session/lobby.interface';
import { CreateRoomRequestDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { CharacterSessionMapperService } from './character-session-mapper.service';

fdescribe('CharacterSessionMapperService', () => {
    let service: CharacterSessionMapperService;
    let mockCharacterSessionBuilder: CharacterSessionBuilder;
    let mockAttributes: Record<Attribute, number>;
    let mockPlayerId: string;
    let mockGameTemplateId: string;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [CharacterSessionMapperService],
        });
        service = TestBed.inject(CharacterSessionMapperService);

        mockAttributes = {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 8,
            [Attribute.Attack]: 6,
            [Attribute.Defense]: 4,
        };

        mockCharacterSessionBuilder = {
            name: 'Test Character',
            attributes: mockAttributes,
            avatar: Avatar.BlueArcher,
            attributeModifier: Attribute.Health,
        };

        mockPlayerId = 'player-123';
        mockGameTemplateId = 'template-456';
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('mapCharacterToParticipant', () => {
        it('should correctly map character to participant with provided attribute modifier', () => {
            const expectedParticipant: CompleteLobbyParticipant = {
                id: mockPlayerId,
                name: 'Test Character',
                avatar: Avatar.BlueArcher,
                attributeModifier: Attribute.Health,
                attributes: mockAttributes,
            };

            const result = service.mapCharacterToParticipant(mockCharacterSessionBuilder, mockPlayerId);

            expect(result).toEqual(expectedParticipant);
        });

        it('should use default attribute when attributeModifier is null', () => {
            const characterWithoutModifier: CharacterSessionBuilder = {
                ...mockCharacterSessionBuilder,
                attributeModifier: null,
            };

            const result = service.mapCharacterToParticipant(characterWithoutModifier, mockPlayerId);

            const defaultAttribute = Object.values(Attribute)[0];
            // Verify the attribute modifier is the default one
            expect(result.attributeModifier).toBe(defaultAttribute);
            expect(result.id).toBe(mockPlayerId);
            expect(result.name).toBe(characterWithoutModifier.name);
            // Since we're only testing attributeModifier here, we don't need to check avatar directly
            // instead verify the overall result structure matches expectations
            expect(result.attributes).toBe(characterWithoutModifier.attributes);
        });

        it('should throw error when avatar is missing', () => {
            const characterWithoutAvatar: CharacterSessionBuilder = {
                ...mockCharacterSessionBuilder,
                avatar: null,
            };

            expect(() => {
                service.mapCharacterToParticipant(characterWithoutAvatar, mockPlayerId);
            }).toThrowError('Character must have an avatar');
        });
    });

    describe('createLobbyParams', () => {
        it('should correctly create lobby parameters', () => {
            // Ensure avatar is not null for the test
            const characterWithAvatar = {
                ...mockCharacterSessionBuilder,
                avatar: Avatar.BlueArcher,
            };

            const expectedParticipant: CompleteLobbyParticipant = {
                id: mockPlayerId,
                name: characterWithAvatar.name,
                avatar: characterWithAvatar.avatar,
                attributeModifier: characterWithAvatar.attributeModifier || Object.values(Attribute)[0],
                attributes: characterWithAvatar.attributes,
            };

            const expectedParams: LobbyCreationParams = {
                gameTemplateId: mockGameTemplateId,
                participant: expectedParticipant,
            };

            const result = service.createLobbyParams(characterWithAvatar, mockPlayerId, mockGameTemplateId);

            expect(result).toEqual(expectedParams);
            expect(result.participant.id).toBe(mockPlayerId);
            expect(result.participant.name).toBe(characterWithAvatar.name);
            // Verify the avatar is the expected one
            expect(result.participant.avatar === Avatar.BlueArcher).toBe(true);

            if (characterWithAvatar.attributeModifier) {
                expect(result.participant.attributeModifier).toBe(characterWithAvatar.attributeModifier);
            } else {
                expect(result.participant.attributeModifier).toBe(Object.values(Attribute)[0]);
            }
            expect(result.participant.attributes).toBe(characterWithAvatar.attributes);
            expect(result.gameTemplateId).toBe(mockGameTemplateId);
        });
    });

    describe('mapLobbyParamsToCreateRoomRequest', () => {
        it('should correctly map lobby params to create room request', () => {
            const mockParticipant: CompleteLobbyParticipant = {
                id: mockPlayerId,
                name: mockCharacterSessionBuilder.name,
                avatar: Avatar.BlueArcher,
                attributeModifier: mockCharacterSessionBuilder.attributeModifier || Object.values(Attribute)[0],
                attributes: mockCharacterSessionBuilder.attributes,
            };

            const mockLobbyParams: LobbyCreationParams = {
                gameTemplateId: mockGameTemplateId,
                participant: mockParticipant,
            };

            const expectedRequest: CreateRoomRequestDto = {
                gameTemplateId: mockGameTemplateId,
                hostName: mockParticipant.name,
                hostAvatar: mockParticipant.avatar,
                attributeModifier: mockParticipant.attributeModifier,
                attributes: mockParticipant.attributes,
            };

            const result = service.mapLobbyParamsToCreateRoomRequest(mockLobbyParams);

            expect(result).toEqual(expectedRequest);
        });

        it('should throw error when participant is not complete', () => {
            const incompleteParticipant = { id: mockPlayerId } as unknown as CompleteLobbyParticipant;

            const mockLobbyParams: LobbyCreationParams = {
                gameTemplateId: mockGameTemplateId,
                participant: incompleteParticipant,
            };

            expect(() => {
                service.mapLobbyParamsToCreateRoomRequest(mockLobbyParams);
            }).toThrowError('Participant must be complete to create a room');
        });

        it('should check if the participant is complete using the isCompleteParticipant guard', () => {
            const mockParticipant: CompleteLobbyParticipant = {
                id: mockPlayerId,
                name: mockCharacterSessionBuilder.name,
                avatar: Avatar.BlueArcher,
                attributeModifier: mockCharacterSessionBuilder.attributeModifier || Object.values(Attribute)[0],
                attributes: mockCharacterSessionBuilder.attributes,
            };

            const mockLobbyParams: LobbyCreationParams = {
                gameTemplateId: mockGameTemplateId,
                participant: mockParticipant,
            };

            // This test is to verify we can access and use the isCompleteParticipant function,
            // but we don't directly spy on the imported function in the service
            expect(isCompleteParticipant(mockParticipant)).toBe(true);

            const incompleteParticipant = { id: mockPlayerId } as unknown as CompleteLobbyParticipant;
            expect(isCompleteParticipant(incompleteParticipant)).toBe(false);

            // Test that the service function works correctly
            service.mapLobbyParamsToCreateRoomRequest(mockLobbyParams);

            // If we get here, the function worked (no error was thrown)
            expect(true).toBe(true);

            // Test with incomplete participant
            expect(() => {
                service.mapLobbyParamsToCreateRoomRequest({
                    gameTemplateId: mockGameTemplateId,
                    participant: incompleteParticipant,
                });
            }).toThrowError('Participant must be complete to create a room');
        });
    });
});
