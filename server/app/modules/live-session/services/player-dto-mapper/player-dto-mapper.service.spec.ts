import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { PlayerDtoMapperService } from './player-dto-mapper.service';

describe('PlayerDtoMapperService', () => {
    let service: PlayerDtoMapperService;

    // Mock data
    const mockBasicParticipant: BasicLobbyParticipant = {
        id: 'basic-participant-id',
    };

    const mockAttributes = {
        [Attribute.Attack]: 10,
        [Attribute.Defense]: 8,
        [Attribute.Health]: 100,
        [Attribute.Speed]: 5,
    };

    const mockCompleteParticipant: CompleteLobbyParticipant = {
        id: 'complete-participant-id',
        name: 'Player 1',
        avatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Attack,
        attributes: mockAttributes,
    };

    const mockInvalidDto: WaitingRoomPlayerDto = {
        id: 'invalid-dto-id',
        // name is intentionally missing to test the filter
    };

    const mockValidDto: WaitingRoomPlayerDto = {
        id: 'valid-dto-id',
        name: 'Player 2',
        avatar: Avatar.RedWarrior,
        attributeModifier: Attribute.Defense,
        attributes: { ...mockAttributes },
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [PlayerDtoMapperService],
        }).compile();

        service = module.get<PlayerDtoMapperService>(PlayerDtoMapperService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('mapPlayersToDto', () => {
        it('should map basic participants to simple DTOs with just ID', () => {
            // Arrange
            const participants = [mockBasicParticipant];

            // Act
            const result = service.mapPlayersToDto(participants);

            // Assert
            expect(result).toHaveLength(1);
            expect(result[0]).toEqual({ id: mockBasicParticipant.id });
            expect(result[0].name).toBeUndefined();
            expect(result[0].avatar).toBeUndefined();
            expect(result[0].attributeModifier).toBeUndefined();
            expect(result[0].attributes).toBeUndefined();
        });

        it('should map complete participants to DTOs with all fields', () => {
            // Arrange
            const participants = [mockCompleteParticipant];

            // Act
            const result = service.mapPlayersToDto(participants);

            // Assert
            expect(result).toHaveLength(1);
            expect(result[0]).toEqual({
                id: mockCompleteParticipant.id,
                name: mockCompleteParticipant.name,
                avatar: mockCompleteParticipant.avatar,
                attributeModifier: mockCompleteParticipant.attributeModifier,
                attributes: mockCompleteParticipant.attributes,
            });
        });

        it('should handle a mix of basic and complete participants', () => {
            // Arrange
            const participants = [mockBasicParticipant, mockCompleteParticipant];

            // Act
            const result = service.mapPlayersToDto(participants);

            // Assert
            expect(result).toHaveLength(2);

            // First participant (basic)
            expect(result[0]).toEqual({ id: mockBasicParticipant.id });
            expect(result[0].name).toBeUndefined();

            // Second participant (complete)
            expect(result[1]).toEqual({
                id: mockCompleteParticipant.id,
                name: mockCompleteParticipant.name,
                avatar: mockCompleteParticipant.avatar,
                attributeModifier: mockCompleteParticipant.attributeModifier,
                attributes: mockCompleteParticipant.attributes,
            });
        });

        it('should handle empty array', () => {
            // Arrange
            const participants: (BasicLobbyParticipant | CompleteLobbyParticipant)[] = [];

            // Act
            const result = service.mapPlayersToDto(participants);

            // Assert
            expect(result).toEqual([]);
        });
    });

    describe('mapPlayerDtosToParticipants', () => {
        it('should filter out DTOs without names', () => {
            // Arrange
            const dtos = [mockInvalidDto, mockValidDto];

            // Act
            const result = service.mapPlayerDtosToParticipants(dtos);

            // Assert
            expect(result).toHaveLength(1);
            expect(result[0].playerId).toBe(mockValidDto.id);
        });

        it('should map valid player DTOs to participant DTOs', () => {
            // Arrange
            const dtos = [mockValidDto];

            // Act
            const result = service.mapPlayerDtosToParticipants(dtos);

            // Assert
            expect(result).toHaveLength(1);
            expect(result[0]).toEqual({
                playerId: mockValidDto.id,
                name: mockValidDto.name,
                avatar: mockValidDto.avatar,
                attributeModifier: mockValidDto.attributeModifier,
                attributes: mockValidDto.attributes,
            });
        });

        it('should handle case where name is provided but attributes are missing', () => {
            // Arrange
            const dtoWithoutAttributes: WaitingRoomPlayerDto = {
                id: 'dto-without-attributes',
                name: 'Player Without Attributes',
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Defense,
                // attributes are intentionally missing
            };

            // Act
            const result = service.mapPlayerDtosToParticipants([dtoWithoutAttributes]);

            // Assert
            expect(result).toHaveLength(1);
            expect(result[0].attributes).toEqual({});
        });

        it('should handle case where attributes is explicitly undefined', () => {
            // Arrange
            const dtoWithUndefinedAttributes: WaitingRoomPlayerDto = {
                id: 'dto-undefined-attributes',
                name: 'Player With Undefined Attributes',
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Defense,
                attributes: undefined, // explicitly undefined
            };

            // Act
            const result = service.mapPlayerDtosToParticipants([dtoWithUndefinedAttributes]);

            // Assert
            expect(result).toHaveLength(1);
            expect(result[0].attributes).toEqual({});
        });

        it('should handle case where name is null', () => {
            // Arrange
            const dtoWithNullName: WaitingRoomPlayerDto = {
                id: 'dto-null-name',
                name: null, // explicitly null
                avatar: Avatar.RedWarrior,
                attributeModifier: Attribute.Defense,
                attributes: mockAttributes,
            };

            // Act
            const result = service.mapPlayerDtosToParticipants([dtoWithNullName]);

            // Assert
            expect(result).toHaveLength(1);
            expect(result[0].name).toBe(''); // Should convert null to empty string
        });

        it('should handle empty array', () => {
            // Arrange
            const dtos: WaitingRoomPlayerDto[] = [];

            // Act
            const result = service.mapPlayerDtosToParticipants(dtos);

            // Assert
            expect(result).toEqual([]);
        });
    });
});
