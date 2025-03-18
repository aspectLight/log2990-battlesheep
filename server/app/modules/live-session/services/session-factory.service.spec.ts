import { GameService } from '@app/modules/game/services/game.service';
import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AccessCodeService } from './access-code.service';
import { SessionFactoryService } from './session-factory.service';

describe('SessionFactoryService', () => {
    let service: SessionFactoryService;
    let accessCodeService: jest.Mocked<AccessCodeService>;
    let gameService: jest.Mocked<GameService>;
    let loggerSpy: jest.SpyInstance;

    const mockAccessCode = '123456';
    const mockGameTemplateId = 'game123';
    const mockHostId = 'host123';
    const mockMaxPlayers = 4;
    const DEFAULT_MAX_PLAYERS = 4;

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
        // Mock Logger methods
        loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
        jest.spyOn(Logger.prototype, 'warn').mockImplementation();
        jest.spyOn(Logger.prototype, 'error').mockImplementation();
        jest.spyOn(Logger.prototype, 'debug').mockImplementation();
        jest.spyOn(Logger.prototype, 'verbose').mockImplementation();

        accessCodeService = {
            generateUniqueCode: jest.fn().mockReturnValue(mockAccessCode),
            isValidCode: jest.fn(),
            isValidFormat: jest.fn(),
            isCodeInUse: jest.fn(),
            reserveCode: jest.fn(),
            releaseCode: jest.fn(),
        } as unknown as jest.Mocked<AccessCodeService>;

        gameService = {
            getGameMaxPlayer: jest.fn().mockResolvedValue(mockMaxPlayers),
        } as unknown as jest.Mocked<GameService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SessionFactoryService,
                {
                    provide: AccessCodeService,
                    useValue: accessCodeService,
                },
                {
                    provide: GameService,
                    useValue: gameService,
                },
            ],
        }).compile();

        service = module.get<SessionFactoryService>(SessionFactoryService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createLobby', () => {
        it('should create a new lobby with correct properties', async () => {
            const lobby = await service.createLobby(mockLobbyParams);

            expect(accessCodeService.generateUniqueCode).toHaveBeenCalled();
            expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockGameTemplateId);
            expect(lobby).toEqual(mockGameLobby);
        });

        it('should handle error getting max players and use default value', async () => {
            gameService.getGameMaxPlayer.mockRejectedValueOnce(new Error('Game not found'));

            const lobby = await service.createLobby(mockLobbyParams);

            expect(lobby.maxPlayers).toBe(DEFAULT_MAX_PLAYERS); // Use constant instead of magic number
            expect(loggerSpy).toHaveBeenCalled();
        });
    });
});
