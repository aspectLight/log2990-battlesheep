import { GatewayServicesConfig } from '@app/modules/live-session/services/gateway-services.config';
import { SessionDependencies } from '@app/modules/live-session/services/session-dependencies.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room.service';
import { CreateRoomRequestDto, RoomFailureReason, VerifyAccessCodeRequestDto } from '@common/dto/room-event.dto';
import { Attribute, Avatar } from '@common/enums/avatar.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { RoomCreationGateway } from './room-creation.gateway';

describe('RoomCreationGateway', () => {
    let gateway: RoomCreationGateway;
    let waitingRoomService: jest.Mocked<WaitingRoomService>;
    let dependencies: jest.Mocked<SessionDependencies>;
    let gatewayServices: jest.Mocked<GatewayServicesConfig>;
    let server: jest.Mocked<Server>;
    let mockSocket: Socket;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock };

    // Mock data
    const mockClientId = 'test-client-id';
    const mockRoomId = 'test-room-id';
    const mockAccessCode = 'TEST123';
    const mockGameTemplateId = 'test-template-id';
    const mockHostName = 'Test Player';

    const mockCreateRoomRequest: CreateRoomRequestDto = {
        gameTemplateId: mockGameTemplateId,
        hostName: mockHostName,
        hostAvatar: Avatar.BlueWarrior,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
            [Attribute.Health]: 100,
            [Attribute.Speed]: 3,
        },
    };

    const mockVerifyCodeRequest: VerifyAccessCodeRequestDto = {
        accessCode: mockAccessCode,
    };

    // Mock lobby
    const mockLobby = {
        channelId: mockRoomId,
        hostId: mockClientId,
        isLocked: false,
        maxPlayers: 4,
        gameTemplateId: mockGameTemplateId,
        players: [
            {
                id: mockClientId,
                name: mockHostName,
                avatar: Avatar.BlueWarrior,
                attributeModifier: Attribute.Attack,
                attributes: {
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 5,
                    [Attribute.Health]: 100,
                    [Attribute.Speed]: 3,
                },
                completed: true,
            },
        ],
    };

    // Create socket factory
    const createMockSocket = (id: string): Socket => {
        return {
            id,
            join: jest.fn(),
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
            handshake: {},
            rooms: new Set(),
            data: {},
            disconnect: jest.fn(),
        } as unknown as Socket;
    };

    beforeEach(async () => {
        logger = {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        jest.spyOn(Logger.prototype, 'log').mockImplementation(logger.log);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(logger.warn);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(logger.error);

        mockSocket = createMockSocket(mockClientId);

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
            sockets: {
                sockets: new Map([[mockClientId, mockSocket]]),
            },
        } as unknown as jest.Mocked<Server>;

        // Create mock implementations
        waitingRoomService = {
            createLobby: jest.fn().mockResolvedValue(mockLobby),
            isLobbyLocked: jest.fn().mockReturnValue(false),
        } as unknown as jest.Mocked<WaitingRoomService>;

        dependencies = {
            accessCodeService: {
                isValidFormat: jest.fn().mockReturnValue(true),
                isValidCode: jest.fn().mockReturnValue(true),
                generateUniqueCode: jest.fn().mockReturnValue(mockAccessCode),
            },
            sessionRegistry: {
                getSession: jest.fn().mockReturnValue(mockLobby),
            },
        } as unknown as jest.Mocked<SessionDependencies>;

        gatewayServices = {
            clientRoomMapping: {
                registerClientRoomMapping: jest.fn(),
            },
            playerDtoMapper: {
                mapPlayersToDto: jest.fn().mockReturnValue([]),
                mapPlayerDtosToParticipants: jest.fn().mockReturnValue([]),
            },
        } as unknown as jest.Mocked<GatewayServicesConfig>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomCreationGateway,
                {
                    provide: SessionDependencies,
                    useValue: dependencies,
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

        gateway = module.get<RoomCreationGateway>(RoomCreationGateway);
        // Inject the server
        (gateway as any).server = server;

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('should initialize correctly', () => {
        gateway.afterInit();
        expect(logger.log).toHaveBeenCalledWith('Room Creation Gateway initialized');
    });

    describe('handleCreateSession', () => {
        it('should successfully create a room', async () => {
            const response = await gateway.handleCreateSession(mockSocket, mockCreateRoomRequest);

            expect(response).toEqual({
                roomId: mockRoomId,
            });

            expect(waitingRoomService.createLobby).toHaveBeenCalled();
            expect(mockSocket.join).toHaveBeenCalledWith(mockRoomId);
            expect(server.to).toHaveBeenCalledWith(mockRoomId);
        });

        it('should handle errors during room creation', async () => {
            // Force a failure
            waitingRoomService.createLobby.mockResolvedValueOnce(null);

            await expect(gateway.handleCreateSession(mockSocket, mockCreateRoomRequest)).rejects.toThrow();

            expect(mockSocket.join).not.toHaveBeenCalled();
        });

        it('should handle exceptions gracefully', async () => {
            // Force an error
            waitingRoomService.createLobby.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            await expect(gateway.handleCreateSession(mockSocket, mockCreateRoomRequest)).rejects.toThrow();

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error creating lobby'));
        });
    });

    describe('handleVerifyAccessCode', () => {
        it('should successfully verify a valid access code', () => {
            const response = gateway.handleVerifyAccessCode(mockSocket, mockVerifyCodeRequest);

            expect(response).toEqual({
                isValid: true,
                roomId: mockRoomId,
                isLocked: false,
                playerCount: 1,
                pendingPlayerCount: 0,
                maxPlayers: 4,
                hasCapacity: true,
            });

            expect(dependencies.accessCodeService.isValidFormat).toHaveBeenCalledWith(mockAccessCode);
            expect(dependencies.accessCodeService.isValidCode).toHaveBeenCalledWith(mockAccessCode);
            expect(dependencies.sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
        });

        it('should reject an invalid access code format', () => {
            // Force invalid format
            dependencies.accessCodeService.isValidFormat.mockReturnValueOnce(false);

            const response = gateway.handleVerifyAccessCode(mockSocket, mockVerifyCodeRequest);

            expect(response).toEqual({
                isValid: false,
                reason: RoomFailureReason.InvalidFormat,
            });
        });

        it('should reject a non-existent access code', () => {
            // Force invalid code
            dependencies.accessCodeService.isValidCode.mockReturnValueOnce(false);

            const response = gateway.handleVerifyAccessCode(mockSocket, mockVerifyCodeRequest);

            expect(response).toEqual({
                isValid: false,
                reason: RoomFailureReason.RoomNotFound,
            });
        });

        it('should handle exceptions gracefully', () => {
            // Force an error
            dependencies.accessCodeService.isValidFormat.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            const response = gateway.handleVerifyAccessCode(mockSocket, mockVerifyCodeRequest);

            expect(response).toEqual({
                isValid: false,
                reason: RoomFailureReason.ServerError,
            });

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error verifying access code'));
        });
    });
});
