// import { GameLobby, LobbyCreationParams } from '@app/modules/live-session/models/lobby';
// import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
// import { LiveSession } from '@app/modules/live-session/models/session.model';
// import { Attribute } from '@common/enums/attribute.enum';
// import { Avatar } from '@common/enums/avatar.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { Test, TestingModule } from '@nestjs/testing';
// import { Subject } from 'rxjs';
// import { AccessCodeService } from './access-code.service';
// import { AvatarManagerService } from './avatar-manager.service';
// import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
// import { NameManagerService } from './name-manager.service';
// import { SessionDependencies } from './session-dependencies.service';
// import { SessionFactoryService } from './session-factory.service';
// import { SessionRegistryService } from './session-registry.service';

// describe('SessionDependencies', () => {
//     let dependencies: SessionDependencies;
//     let accessCodeService: AccessCodeService;
//     let avatarManager: AvatarManagerService;
//     let nameManager: NameManagerService;
//     let sessionRegistry: SessionRegistryService;
//     let sessionFactory: SessionFactoryService;
//     let liveSessionOrchestrator: LiveSessionOrchestrator;

//     beforeEach(async () => {
//         // Create mock implementations for all dependencies
//         const accessCodeServiceMock = {
//             generateUniqueCode: jest.fn(),
//             reserveCode: jest.fn(),
//             releaseCode: jest.fn(),
//             isCodeInUse: jest.fn(),
//             isValidFormat: jest.fn(),
//             isValidCode: jest.fn(),
//         };

//         const avatarManagerMock = {
//             getAvailableAvatars: jest.fn(),
//             isAvatarAvailable: jest.fn(),
//             claimAvatar: jest.fn(),
//             releaseAvatar: jest.fn(),
//             cleanupRoom: jest.fn(),
//         };

//         const nameManagerMock = {
//             isNameAvailable: jest.fn(),
//             reserveName: jest.fn(),
//             releaseName: jest.fn(),
//             suggestUniqueName: jest.fn(),
//             clearSessionNames: jest.fn(),
//         };

//         const sessionRegistryMock = {
//             registerSession: jest.fn(),
//             getSession: jest.fn(),
//             deleteSession: jest.fn(),
//             sessionExists: jest.fn(),
//             getAllSessions: jest.fn(),
//         };

//         const sessionFactoryMock = {
//             createLobby: jest.fn(),
//         };

//         const liveSessionOrchestratorMock = {
//             getSession: jest.fn(),
//             createSession: jest.fn(),
//             deleteSession: jest.fn(),
//         };

//         // Create the testing module with all dependencies mocked
//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 SessionDependencies,
//                 {
//                     provide: AccessCodeService,
//                     useValue: accessCodeServiceMock,
//                 },
//                 {
//                     provide: AvatarManagerService,
//                     useValue: avatarManagerMock,
//                 },
//                 {
//                     provide: NameManagerService,
//                     useValue: nameManagerMock,
//                 },
//                 {
//                     provide: SessionRegistryService,
//                     useValue: sessionRegistryMock,
//                 },
//                 {
//                     provide: SessionFactoryService,
//                     useValue: sessionFactoryMock,
//                 },
//                 {
//                     provide: LiveSessionOrchestrator,
//                     useValue: liveSessionOrchestratorMock,
//                 },
//             ],
//         }).compile();

//         // Get instances of all services
//         dependencies = module.get<SessionDependencies>(SessionDependencies);
//         accessCodeService = module.get<AccessCodeService>(AccessCodeService);
//         avatarManager = module.get<AvatarManagerService>(AvatarManagerService);
//         nameManager = module.get<NameManagerService>(NameManagerService);
//         sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
//         sessionFactory = module.get<SessionFactoryService>(SessionFactoryService);
//         liveSessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
//     });

//     it('should be defined', () => {
//         expect(dependencies).toBeDefined();
//     });

//     describe('accessCodeService', () => {
//         it('should provide access to the AccessCodeService', () => {
//             expect(dependencies.accessCodeService).toBe(accessCodeService);
//         });

//         it('should proxy to the actual AccessCodeService methods', () => {
//             // Setup the mock to return a specific value
//             jest.spyOn(accessCodeService, 'generateUniqueCode').mockReturnValue('1234');

//             // Call the method through the dependencies facade
//             const code = dependencies.accessCodeService.generateUniqueCode();

//             // Verify the result and that the underlying method was called
//             expect(code).toBe('1234');
//             expect(accessCodeService.generateUniqueCode).toHaveBeenCalled();
//         });
//     });

//     describe('avatarManager', () => {
//         it('should provide access to the AvatarManagerService', () => {
//             expect(dependencies.avatarManager).toBe(avatarManager);
//         });

//         it('should proxy to the actual AvatarManagerService methods', () => {
//             // Setup the mock to return a specific value
//             const mockAvatars = [Avatar.BlueWarrior, Avatar.RedWarrior];
//             jest.spyOn(avatarManager, 'getAvailableAvatars').mockReturnValue(mockAvatars);

//             // Call the method through the dependencies facade
//             const avatars = dependencies.avatarManager.getAvailableAvatars('room-1');

//             // Verify the result and that the underlying method was called
//             expect(avatars).toBe(mockAvatars);
//             expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith('room-1');
//         });
//     });

//     describe('nameManager', () => {
//         it('should provide access to the NameManagerService', () => {
//             expect(dependencies.nameManager).toBe(nameManager);
//         });

//         it('should proxy to the actual NameManagerService methods', () => {
//             // Setup the mock to return a specific value
//             jest.spyOn(nameManager, 'isNameAvailable').mockReturnValue(true);

//             // Call the method through the dependencies facade
//             const isAvailable = dependencies.nameManager.isNameAvailable('session-1', 'Player1');

//             // Verify the result and that the underlying method was called
//             expect(isAvailable).toBe(true);
//             expect(nameManager.isNameAvailable).toHaveBeenCalledWith('session-1', 'Player1');
//         });
//     });

//     describe('sessionRegistry', () => {
//         it('should provide access to the SessionRegistryService', () => {
//             expect(dependencies.sessionRegistry).toBe(sessionRegistry);
//         });

//         it('should proxy to the actual SessionRegistryService methods', () => {
//             // Setup the mock to return a specific value
//             const mockLobby: Partial<GameLobby> = {
//                 channelId: 'test-channel',
//                 gameTemplateId: 'template-1',
//                 hostId: 'host-1',
//                 players: [],
//                 maxPlayers: 4,
//             };
//             jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby as GameLobby);

//             // Call the method through the dependencies facade
//             const lobby = dependencies.sessionRegistry.getSession('test-channel');

//             // Verify the result and that the underlying method was called
//             expect(lobby).toBe(mockLobby);
//             expect(sessionRegistry.getSession).toHaveBeenCalledWith('test-channel');
//         });
//     });

//     describe('sessionFactory', () => {
//         it('should provide access to the SessionFactoryService', () => {
//             expect(dependencies.sessionFactory).toBe(sessionFactory);
//         });

//         it('should proxy to the actual SessionFactoryService methods', () => {
//             // Setup the mock to return a specific value
//             const mockLobby: Partial<GameLobby> = {
//                 channelId: 'test-channel',
//                 gameTemplateId: 'template-1',
//                 hostId: 'host-1',
//                 players: [],
//                 maxPlayers: 4,
//             };
//             const mockPromise = Promise.resolve(mockLobby as GameLobby);
//             jest.spyOn(sessionFactory, 'createLobby').mockReturnValue(mockPromise);

//             // Call the method through the dependencies facade
//             const mockParticipant: CompleteLobbyParticipant = {
//                 id: 'player-1',
//                 name: 'Player 1',
//                 avatar: Avatar.BlueWarrior,
//                 attributeModifier: Attribute.Attack,
//                 attributes: {
//                     [Attribute.Health]: 10,
//                     [Attribute.Speed]: 10,
//                     [Attribute.Attack]: 10,
//                     [Attribute.Defense]: 10,
//                 },
//             };

//             const params: LobbyCreationParams = {
//                 gameTemplateId: 'template-1',
//                 participant: mockParticipant,
//             };

//             const lobbyPromise = dependencies.sessionFactory.createLobby(params);

//             // Verify the result and that the underlying method was called
//             expect(lobbyPromise).toBe(mockPromise);
//             expect(sessionFactory.createLobby).toHaveBeenCalledWith(params);
//         });
//     });

//     describe('liveSessionOrchestrator', () => {
//         it('should provide access to the LiveSessionOrchestrator', () => {
//             expect(dependencies.liveSessionOrchestrator).toBe(liveSessionOrchestrator);
//         });

//         it('should proxy to the actual LiveSessionOrchestrator methods', () => {
//             // Setup the mock to return a specific value
//             const mockSession: Partial<LiveSession> = {
//                 channelId: 'test-channel',
//                 roomId: 'test-room',
//                 hostId: 'host-1',
//                 config: {
//                     numberOfPlayers: 2,
//                     size: GameSize.Medium,
//                 },
//                 participants: [],
//                 state: {
//                     turnTimeRemaining: 30,
//                     currentTurnPlayerId: 'player-1',
//                     nextPlayerId: 'player-2',
//                     activeParticipantCount: 2,
//                 },
//                 worldMap: {
//                     size: GameSize.Medium,
//                     terrain: [],
//                     objects: [],
//                 },
//                 onGameEnd: new Subject<void>(),
//                 endGame: jest.fn(),
//             };

//             jest.spyOn(liveSessionOrchestrator, 'getSession').mockReturnValue(mockSession as LiveSession);

//             // Call the method through the dependencies facade
//             const session = dependencies.liveSessionOrchestrator.getSession('test-channel');

//             // Verify the result and that the underlying method was called
//             expect(session).toBe(mockSession);
//             expect(liveSessionOrchestrator.getSession).toHaveBeenCalledWith('test-channel');
//         });
//     });
// });
