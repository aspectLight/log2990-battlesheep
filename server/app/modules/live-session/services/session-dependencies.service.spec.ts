import { LobbyCreationParams } from '@app/modules/live-session/models/lobby';
import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AccessCodeService } from './access-code.service';
import { AvatarManagerService } from './avatar-manager.service';
import { LiveSessionOrchestrator } from './live-session-orchestrator.service';
import { NameManagerService } from './name-manager.service';
import { SessionDependencies } from './session-dependencies.service';
import { SessionFactoryService } from './session-factory.service';
import { SessionRegistryService } from './session-registry.service';

describe('SessionDependencies', () => {
    let dependencies: SessionDependencies;
    let accessCodeService: AccessCodeService;
    let avatarManager: AvatarManagerService;
    let nameManager: NameManagerService;
    let sessionRegistry: SessionRegistryService;
    let sessionFactory: SessionFactoryService;
    let liveSessionOrchestrator: LiveSessionOrchestrator;

    beforeEach(async () => {
        // Create mock implementations for all dependencies
        const accessCodeServiceMock = {
            generateUniqueCode: jest.fn().mockReturnValue('ABC123'),
            reserveCode: jest.fn().mockReturnValue(true),
            releaseCode: jest.fn(),
            isCodeInUse: jest.fn().mockReturnValue(false),
            isValidFormat: jest.fn().mockReturnValue(true),
            isValidCode: jest.fn().mockReturnValue(true),
        };

        const avatarManagerMock = {
            getAvailableAvatars: jest.fn().mockReturnValue([]),
            isAvatarAvailable: jest.fn().mockReturnValue(true),
            claimAvatar: jest.fn().mockReturnValue(true),
            releaseAvatar: jest.fn(),
            cleanupRoom: jest.fn(),
        };

        const nameManagerMock = {
            isNameAvailable: jest.fn().mockReturnValue(true),
            registerName: jest.fn().mockReturnValue(true),
            releaseName: jest.fn(),
            cleanupRoom: jest.fn(),
        };

        const sessionRegistryMock = {
            registerSession: jest.fn(),
            getSession: jest.fn().mockReturnValue({ id: 'session-id' }),
            unregisterSession: jest.fn(),
            listSessions: jest.fn().mockReturnValue([]),
        };

        const sessionFactoryMock = {
            createLobby: jest.fn().mockReturnValue({ id: 'lobby-id' }),
        };

        const liveSessionOrchestratorMock = {
            getSession: jest.fn().mockReturnValue({ id: 'livesession-id' }),
            updateSession: jest.fn(),
            deleteSession: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SessionDependencies,
                {
                    provide: AccessCodeService,
                    useValue: accessCodeServiceMock,
                },
                {
                    provide: AvatarManagerService,
                    useValue: avatarManagerMock,
                },
                {
                    provide: NameManagerService,
                    useValue: nameManagerMock,
                },
                {
                    provide: SessionRegistryService,
                    useValue: sessionRegistryMock,
                },
                {
                    provide: SessionFactoryService,
                    useValue: sessionFactoryMock,
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: liveSessionOrchestratorMock,
                },
                {
                    provide: Logger,
                    useValue: {
                        log: jest.fn(),
                        error: jest.fn(),
                        warn: jest.fn(),
                        debug: jest.fn(),
                        verbose: jest.fn(),
                    },
                },
            ],
        }).compile();

        dependencies = module.get<SessionDependencies>(SessionDependencies);
        accessCodeService = module.get<AccessCodeService>(AccessCodeService);
        avatarManager = module.get<AvatarManagerService>(AvatarManagerService);
        nameManager = module.get<NameManagerService>(NameManagerService);
        sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
        sessionFactory = module.get<SessionFactoryService>(SessionFactoryService);
        liveSessionOrchestrator = module.get<LiveSessionOrchestrator>(LiveSessionOrchestrator);
    });

    it('should be defined', () => {
        expect(dependencies).toBeDefined();
    });

    it('should provide access to all dependency services', () => {
        expect(dependencies.accessCodeService).toBeDefined();
        expect(dependencies.avatarManager).toBeDefined();
        expect(dependencies.nameManager).toBeDefined();
        expect(dependencies.sessionRegistry).toBeDefined();
        expect(dependencies.sessionFactory).toBeDefined();
        expect(dependencies.liveSessionOrchestrator).toBeDefined();
    });

    it('should forward calls to accessCodeService', () => {
        dependencies.accessCodeService.generateUniqueCode();
        expect(accessCodeService.generateUniqueCode).toHaveBeenCalled();
    });

    it('should forward calls to avatarManager', () => {
        dependencies.avatarManager.getAvailableAvatars('room-id');
        expect(avatarManager.getAvailableAvatars).toHaveBeenCalledWith('room-id');
    });

    it('should forward calls to nameManager', () => {
        dependencies.nameManager.isNameAvailable('room-id', 'name');
        expect(nameManager.isNameAvailable).toHaveBeenCalledWith('room-id', 'name');
    });

    it('should forward calls to sessionRegistry', () => {
        dependencies.sessionRegistry.getSession('session-id');
        expect(sessionRegistry.getSession).toHaveBeenCalledWith('session-id');
    });

    it('should forward calls to sessionFactory', () => {
        const mockParticipant: CompleteLobbyParticipant = {
            id: 'test-id',
            name: 'Test Name',
            avatar: Avatar.BlueArcher,
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
                [Attribute.Health]: 100,
                [Attribute.Speed]: 10,
            },
        };

        const mockParams: LobbyCreationParams = {
            gameTemplateId: 'template-id',
            participant: mockParticipant,
        };

        dependencies.sessionFactory.createLobby(mockParams);
        expect(sessionFactory.createLobby).toHaveBeenCalledWith(mockParams);
    });

    it('should forward calls to liveSessionOrchestrator', () => {
        dependencies.liveSessionOrchestrator.getSession('session-id');
        expect(liveSessionOrchestrator.getSession).toHaveBeenCalledWith('session-id');
    });
});
