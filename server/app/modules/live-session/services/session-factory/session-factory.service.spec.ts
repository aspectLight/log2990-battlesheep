import { GameService } from '@app/modules/game/services/game.service';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby.model';
import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { AccessCodeService } from '@app/modules/live-session/services/access-code/access-code.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { SessionFactoryService } from './session-factory.service';

describe('SessionFactoryService', () => {
    let service: SessionFactoryService;
    let accessCodeService: AccessCodeService;
    let gameService: GameService;

    const mockAccessCode = '123456';
    const mockGameTemplateId = 'game123';
    const mockHostId = 'host123';
    const mockMaxPlayers = 4;

    const mockParticipant: CompleteLobbyParticipant = {
        id: mockHostId,
        name: 'TestPlayer',
        avatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Speed]: 8,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
        },
    };

    const mockLobbyParams: LobbyCreationParams = {
        gameTemplateId: mockGameTemplateId,
        participant: mockParticipant,
    };

    const mockGameLobby: GameLobby = {
        channelId: mockAccessCode,
        gameTemplateId: mockGameTemplateId,
        hostId: mockHostId,
        players: [mockParticipant],
        maxPlayers: mockMaxPlayers,
        isInLiveMode: false,
    };

    beforeEach(async () => {
        // Create test module with mocked dependencies
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SessionFactoryService,
                {
                    provide: AccessCodeService,
                    useValue: {
                        generateUniqueCode: jest.fn().mockReturnValue(mockAccessCode),
                    },
                },
                {
                    provide: GameService,
                    useValue: {
                        getGameMaxPlayer: jest.fn().mockResolvedValue(mockMaxPlayers),
                    },
                },
            ],
        }).compile();

        // Get service instances
        service = module.get<SessionFactoryService>(SessionFactoryService);
        accessCodeService = module.get<AccessCodeService>(AccessCodeService);
        gameService = module.get<GameService>(GameService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createLobby', () => {
        it('should create a game lobby with the correct properties', async () => {
            // Arrange - done in beforeEach

            // Act
            const result = await service.createLobby(mockLobbyParams);

            // Assert
            expect(result).toEqual(mockGameLobby);
            expect(accessCodeService.generateUniqueCode).toHaveBeenCalledTimes(1);
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockGameTemplateId);
        });

        it('should propagate errors from gameService', async () => {
            // Arrange
            const errorMessage = 'Game not found';
            jest.spyOn(gameService, 'getGameMaxPlayer').mockRejectedValue(new Error(errorMessage));

            // Act & Assert
            await expect(service.createLobby(mockLobbyParams)).rejects.toThrow(errorMessage);
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockGameTemplateId);
        });

        it('should create a lobby with isInLiveMode set to false', async () => {
            // Act
            const result = await service.createLobby(mockLobbyParams);

            // Assert
            expect(result.isInLiveMode).toBe(false);
        });

        it('should use the participant id as the host id', async () => {
            // Act
            const result = await service.createLobby(mockLobbyParams);

            // Assert
            expect(result.hostId).toBe(mockParticipant.id);
        });

        it('should include the participant in the players array', async () => {
            // Act
            const result = await service.createLobby(mockLobbyParams);

            // Assert
            expect(result.players).toContain(mockParticipant);
            expect(result.players.length).toBe(1);
        });
    });
});
