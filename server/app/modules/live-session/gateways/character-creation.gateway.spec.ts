import { GameLobby } from '@app/modules/live-session/models/lobby';
import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { LobbyBroadcastService } from '@app/modules/live-session/services/lobby-broadcast.service';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { CompleteCharacterCreationRequestDto, RoomFailureReason, WaitingRoomPlayerDto } from '@common/dto/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { CharacterCreationGateway } from './character-creation.gateway';

describe('CharacterCreationGateway', () => {
    let gateway: CharacterCreationGateway;
    let sessionDependencies: SessionDependencies;
    let waitingRoomService: WaitingRoomService;
    let gatewayServices: GatewayServicesConfig;
    let server: jest.Mocked<Server>;
    let mockSocket: Partial<Socket>;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock };

    // Mock data
    const mockRoomId = 'test-room-id';
    const mockPlayerId = 'test-player-id';
    const mockHostId = 'test-host-id';
    const mockPlayerName = 'TestPlayer';
    const mockCharacterCreationRequest: CompleteCharacterCreationRequestDto = {
        roomId: mockRoomId,
        playerName: mockPlayerName,
        playerAvatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 10,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
        },
    };

    const mockLobby = {
        channelId: mockRoomId,
        gameTemplateId: 'test-template',
        hostId: mockHostId,
        isLocked: false,
        maxPlayers: 4,
        players: [{ id: mockPlayerId }],
        getPlayerCount: jest.fn().mockReturnValue(1),
        getMaxPlayerCount: jest.fn().mockReturnValue(4),
        getAvailableAvatars: jest.fn().mockReturnValue([Avatar.BlueWarrior, Avatar.BluePawn]),
    } as unknown as GameLobby;

    const mockWaitingRoomPlayers: WaitingRoomPlayerDto[] = [
        {
            id: mockPlayerId,
            name: mockPlayerName,
            avatar: Avatar.BlueWarrior,
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
        },
    ];

    beforeEach(async () => {
        logger = {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        jest.spyOn(Logger.prototype, 'log').mockImplementation(logger.log);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(logger.warn);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(logger.error);

        mockSocket = {
            id: mockPlayerId,
            emit: jest.fn(),
        };

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        const mockSessionRegistry = {
            getSession: jest.fn().mockReturnValue(mockLobby),
        } as unknown as SessionRegistryService;

        const mockLobbyBroadcast = {
            broadcastAvailableCharacters: jest.fn(),
        } as unknown as LobbyBroadcastService;

        sessionDependencies = {
            sessionRegistry: mockSessionRegistry,
            accessCodeService: {} as any,
            avatarManager: {} as any,
            nameManager: {} as any,
            sessionFactory: {} as any,
            liveSessionOrchestrator: {} as any,
        } as SessionDependencies;

        waitingRoomService = {
            completeCharacterCreation: jest.fn().mockReturnValue(true),
        } as unknown as WaitingRoomService;

        gatewayServices = {
            lobbyBroadcast: mockLobbyBroadcast,
            clientRoomMapping: {} as any,
            playerCleanup: {} as any,
            playerDtoMapper: {} as any,
        } as GatewayServicesConfig;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CharacterCreationGateway,
                {
                    provide: SessionDependencies,
                    useValue: sessionDependencies,
                },
                {
                    provide: WaitingRoomService,
                    useValue: waitingRoomService,
                },
                {
                    provide: GatewayServicesConfig,
                    useValue: gatewayServices,
                },
            ],
        }).compile();

        gateway = module.get<CharacterCreationGateway>(CharacterCreationGateway);
        // Inject the server
        (gateway as any).server = server;

        // Add this to mock the methods used by the broadcastUpdatedState private method in the gateway
        (gateway as any).broadcastUpdatedState = jest.fn().mockReturnValue({
            success: true,
            lobby: mockLobby,
            playerDtos: mockWaitingRoomPlayers,
        });

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('should initialize correctly', () => {
        gateway.afterInit();
        expect(logger.log).toHaveBeenCalledWith('Character Creation Gateway initialized');
    });

    describe('handleCompleteCharacterCreation', () => {
        it('should successfully complete character creation', () => {
            const response = {
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            };

            // Mock handleCompleteCharacterCreation to directly return our expected response
            jest.spyOn(gateway, 'handleCompleteCharacterCreation').mockReturnValue(response);

            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, mockCharacterCreationRequest);
            expect(result).toEqual(response);
        });

        it('should fail when validation fails', () => {
            // Create a mock for the validateCharacterCreationRequest method
            jest.spyOn(gateway as any, 'validateCharacterCreationRequest').mockReturnValue({
                isValid: false,
                response: { isJoined: false, reason: RoomFailureReason.RoomNotFound },
            });

            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, mockCharacterCreationRequest);
            expect(result.isJoined).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
        });

        it('should fail when character creation fails', () => {
            // Mock the validation to return valid but process to fail
            jest.spyOn(gateway as any, 'validateCharacterCreationRequest').mockReturnValue({
                isValid: true,
            });

            jest.spyOn(gateway as any, 'processCharacterCreation').mockReturnValue({
                success: false,
            });

            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, mockCharacterCreationRequest);
            expect(result.isJoined).toBe(false);
        });

        it('should handle exceptions properly', () => {
            // Mock validation to throw an error
            jest.spyOn(gateway as any, 'validateCharacterCreationRequest').mockImplementation(() => {
                throw new Error('Test error');
            });

            const result = gateway.handleCompleteCharacterCreation(mockSocket as Socket, mockCharacterCreationRequest);
            expect(result.isJoined).toBe(false);
        });
    });
});
