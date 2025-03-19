import { BasicLobbyParticipant, CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { PlayerDtoMapperService } from './player-dto-mapper.service';

describe('PlayerDtoMapperService', () => {
    let service: PlayerDtoMapperService;

    // Test data
    const completePlayerData: CompleteLobbyParticipant = {
        id: 'player-1',
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
            [Attribute.Speed]: 3,
        },
    };

    const basicPlayerData: BasicLobbyParticipant = {
        id: 'player-2',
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
        it('should map a complete participant to WaitingRoomPlayerDto', () => {
            const result = service.mapPlayersToDto([completePlayerData]);

            expect(result).toHaveLength(1);
            expect(result[0]).toEqual({
                id: completePlayerData.id,
                name: completePlayerData.name,
                avatar: completePlayerData.avatar,
                attributeModifier: completePlayerData.attributeModifier,
                attributes: completePlayerData.attributes,
            });
        });

        it('should map a basic participant to WaitingRoomPlayerDto with only id', () => {
            const result = service.mapPlayersToDto([basicPlayerData]);

            expect(result).toHaveLength(1);
            expect(result[0]).toEqual({
                id: basicPlayerData.id,
            });
            expect(result[0].name).toBeUndefined();
            expect(result[0].avatar).toBeUndefined();
            expect(result[0].attributeModifier).toBeUndefined();
            expect(result[0].attributes).toBeUndefined();
        });

        it('should map mixed participants correctly', () => {
            const result = service.mapPlayersToDto([completePlayerData, basicPlayerData]);

            expect(result).toHaveLength(2);

            // Check complete player
            expect(result[0]).toEqual({
                id: completePlayerData.id,
                name: completePlayerData.name,
                avatar: completePlayerData.avatar,
                attributeModifier: completePlayerData.attributeModifier,
                attributes: completePlayerData.attributes,
            });

            // Check basic player
            expect(result[1]).toEqual({
                id: basicPlayerData.id,
            });
        });

        it('should handle empty array', () => {
            const result = service.mapPlayersToDto([]);
            expect(result).toEqual([]);
        });
    });

    describe('mapPlayerDtosToParticipants', () => {
        it('should map valid DTOs to CompleteLobbyParticipantDto', () => {
            const playerDtos = [
                {
                    id: 'player-1',
                    name: 'Test Player',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Health]: 100,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 5,
                        [Attribute.Speed]: 3,
                    },
                },
            ];

            const result = service.mapPlayerDtosToParticipants(playerDtos);

            expect(result).toHaveLength(1);
            expect(result[0]).toEqual({
                playerId: playerDtos[0].id,
                name: playerDtos[0].name,
                avatar: playerDtos[0].avatar,
                attributeModifier: playerDtos[0].attributeModifier,
                attributes: playerDtos[0].attributes,
            });
        });

        it('should filter out DTOs without a name', () => {
            const playerDtos = [
                {
                    id: 'player-1',
                    name: 'Test Player',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Health]: 100,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 5,
                        [Attribute.Speed]: 3,
                    },
                },
                {
                    id: 'player-2', // No name, should be filtered out
                },
            ];

            const result = service.mapPlayerDtosToParticipants(playerDtos);

            expect(result).toHaveLength(1);
            expect(result[0].playerId).toBe('player-1');
        });

        it('should handle DTOs with undefined attributes by using empty object', () => {
            const playerDtos = [
                {
                    id: 'player-1',
                    name: 'Test Player',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Attack,
                    // No attributes property
                },
            ];

            const result = service.mapPlayerDtosToParticipants(playerDtos);

            expect(result).toHaveLength(1);
            expect(result[0].attributes).toEqual({});
        });

        it('should handle DTOs with null name by using empty string', () => {
            const playerDtos = [
                {
                    id: 'player-1',
                    name: null as unknown as string, // Simulate null name
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Health]: 100,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 5,
                        [Attribute.Speed]: 3,
                    },
                },
            ];

            const result = service.mapPlayerDtosToParticipants(playerDtos);

            expect(result).toHaveLength(1);
            expect(result[0].name).toBe('');
        });

        it('should handle empty array', () => {
            const result = service.mapPlayerDtosToParticipants([]);
            expect(result).toEqual([]);
        });
    });
});
