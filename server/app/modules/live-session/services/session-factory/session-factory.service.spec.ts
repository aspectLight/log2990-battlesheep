// import { GameService } from '@app/modules/game/services/game.service';
// import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
// import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { AccessCodeService } from './access-code.service';
// import { SessionFactoryService } from './session-factory.service';

// describe('SessionFactoryService', () => {
//     let service: SessionFactoryService;
//     let accessCodeService: AccessCodeService;
//     let gameService: GameService;
//     let loggerSpy: jest.SpyInstance;

//     const mockAccessCode = '123456';
//     const mockGameTemplateId = 'game123';
//     const mockHostId = 'host123';
//     const mockMaxPlayers = 4;

//     const mockParticipant: CompleteLobbyParticipant = {
//         id: mockHostId,
//         name: 'TestPlayer',
//         avatar: Avatar.BlueWarrior,
//         attributeModifier: Attribute.Attack,
//         attributes: {
//             [Attribute.Health]: 100,
//             [Attribute.Speed]: 8,
//             [Attribute.Attack]: 10,
//             [Attribute.Defense]: 5,
//         },
//     };

//     const mockLobbyParams: LobbyCreationParams = {
//         gameTemplateId: mockGameTemplateId,
//         participant: mockParticipant,
//     };

//     const mockGameLobby: GameLobby = {
//         channelId: mockAccessCode,
//         gameTemplateId: mockGameTemplateId,
//         hostId: mockHostId,
//         players: [mockParticipant],
//         maxPlayers: mockMaxPlayers,
//     };

//     beforeEach(async () => {
//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 SessionFactoryService,
//                 {
//                     provide: AccessCodeService,
//                     useValue: {
//                         generateUniqueCode: jest.fn().mockReturnValue(mockAccessCode),
//                     },
//                 },
//                 {
//                     provide: GameService,
//                     useValue: {
//                         getGameMaxPlayer: jest.fn().mockResolvedValue(mockMaxPlayers),
//                     },
//                 },
//             ],
//         }).compile();

//         service = module.get<SessionFactoryService>(SessionFactoryService);
//         accessCodeService = module.get<AccessCodeService>(AccessCodeService);
//         gameService = module.get<GameService>(GameService);

//         // Spy on the logger
//         loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
//         jest.spyOn(Logger.prototype, 'warn').mockImplementation();
//     });

//     afterEach(() => {
//         jest.clearAllMocks();
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('createLobby', () => {
//         it('should create a game lobby with the correct properties', async () => {
//             const result = await service.createLobby(mockLobbyParams);

//             expect(result).toEqual(mockGameLobby);
//             expect(accessCodeService.generateUniqueCode).toHaveBeenCalledTimes(1);
//             expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockGameTemplateId);
//             expect(loggerSpy).toHaveBeenCalledWith(`Creating game lobby for host ${mockHostId}`);
//             expect(loggerSpy).toHaveBeenCalledWith(`Generated access code: ${mockAccessCode} for lobby`);
//             expect(loggerSpy).toHaveBeenCalledWith(`Created game lobby with channel ID ${mockAccessCode} for host ${mockHostId}`);
//         });

//         it('should use default max players value if gameService throws an error', async () => {
//             const errorMessage = 'Game not found';
//             jest.spyOn(gameService, 'getGameMaxPlayer').mockRejectedValue(new Error(errorMessage));

//             const result = await service.createLobby(mockLobbyParams);

//             expect(result).toEqual({
//                 ...mockGameLobby,
//                 maxPlayers: 4, // Default value
//             });
//             expect(gameService.getGameMaxPlayer).toHaveBeenCalledWith(mockGameTemplateId);
//             expect(Logger.prototype.warn).toHaveBeenCalledWith(
//                 `Failed to get max players for game template ${mockGameTemplateId}: ${errorMessage}. Using default value.`,
//             );
//         });

//         it('should handle non-Error objects thrown by gameService', async () => {
//             const errorObject = 'String error';
//             jest.spyOn(gameService, 'getGameMaxPlayer').mockRejectedValue(errorObject);

//             const result = await service.createLobby(mockLobbyParams);

//             expect(result).toEqual({
//                 ...mockGameLobby,
//                 maxPlayers: 4, // Default value
//             });
//             expect(Logger.prototype.warn).toHaveBeenCalledWith(
//                 `Failed to get max players for game template ${mockGameTemplateId}: ${errorObject}. Using default value.`,
//             );
//         });
//     });
// });
