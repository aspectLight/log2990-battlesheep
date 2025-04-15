/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { ClientRoomMappingService } from '@app/modules/live-session/services/client-room-mapping/client-room-mapping.service';
import { PlayerDtoMapperService } from '@app/modules/live-session/services/player-dto-mapper/player-dto-mapper.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';
import { RoomCreationValidator } from '@app/modules/live-session/validators/room-creation/room-creation.validator';
import {
    CompleteLobbyParticipantDto,
    CreateRoomRequestDto,
    RoomCreatedResponseDto,
    RoomFailureReason,
    VerifyAccessCodeRequestDto,
    VerifyAccessCodeResponseDto,
    WaitingRoomEvent,
    WaitingRoomPlayerDto,
} from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { RoomCreationGateway } from './room-creation.gateway';

// Mock the validator
jest.mock('@app/modules/live-session/validators/room-creation/room-creation.validator');

// Mock the participant completion functions
jest.mock('@app/modules/live-session/guards/participant-completion.guard', () => ({
    countCompletedParticipants: jest.fn().mockReturnValue(2),
    countPendingParticipants: jest.fn().mockReturnValue(1),
}));

describe('RoomCreationGateway', () => {
    let gateway: RoomCreationGateway;
    let sessionRegistry: SessionRegistryService;
    let waitingRoomService: WaitingRoomService;
    let clientRoomMapping: ClientRoomMappingService;
    let playerDtoMapper: PlayerDtoMapperService;
    let server: Server;

    // Mock Socket
    const mockClient = {
        id: 'client-id',
        join: jest.fn(),
    } as any as Socket;

    // Mock Data
    const mockCreateRoomRequest: CreateRoomRequestDto = {
        gameTemplateId: 'template-123',
        hostName: 'TestHost',
        hostAvatar: Avatar.BluePawn,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Health]: 10,
            [Attribute.Speed]: 10,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
        },
    };

    const mockVerifyAccessCodeRequest: VerifyAccessCodeRequestDto = {
        accessCode: 'room-123',
    };

    const mockLobby: GameLobby = {
        channelId: 'room-123',
        gameTemplateId: 'template-123',
        hostId: 'client-id',
        players: [],
        maxPlayers: 4,
        isLocked: false,
        isInLiveMode: false,
    };

    const mockPlayerDtos: WaitingRoomPlayerDto[] = [
        {
            id: 'player-1',
            name: 'Player One',
            avatar: Avatar.BluePawn,
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
        },
        {
            id: 'player-2',
            name: 'Player Two',
            avatar: Avatar.RedPawn,
            attributeModifier: Attribute.Defense,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
        },
    ];

    const mockParticipantDtos: CompleteLobbyParticipantDto[] = [
        {
            playerId: 'player-1',
            name: 'Player One',
            avatar: Avatar.BluePawn,
            attributeModifier: Attribute.Attack,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
        },
        {
            playerId: 'player-2',
            name: 'Player Two',
            avatar: Avatar.RedPawn,
            attributeModifier: Attribute.Defense,
            attributes: {
                [Attribute.Health]: 10,
                [Attribute.Speed]: 10,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 10,
            },
        },
    ];

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomCreationGateway,
                {
                    provide: SessionRegistryService,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: WaitingRoomService,
                    useValue: {
                        createLobby: jest.fn(),
                    },
                },
                {
                    provide: ClientRoomMappingService,
                    useValue: {
                        registerClientRoomMapping: jest.fn(),
                    },
                },
                {
                    provide: PlayerDtoMapperService,
                    useValue: {
                        mapPlayersToDto: jest.fn(),
                        mapPlayerDtosToParticipants: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<RoomCreationGateway>(RoomCreationGateway);
        sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
        waitingRoomService = module.get<WaitingRoomService>(WaitingRoomService);
        clientRoomMapping = module.get<ClientRoomMappingService>(ClientRoomMappingService);
        playerDtoMapper = module.get<PlayerDtoMapperService>(PlayerDtoMapperService);

        // Mock Server
        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as any as Server;

        // Set private server property
        Object.defineProperty(gateway, 'server', {
            value: server,
            writable: true,
        });

        // Provide a default valid mock implementation for the validator
        (RoomCreationValidator.validateAccessCode as jest.Mock).mockReturnValue({
            isValid: true,
            roomState: { completedPlayerCount: 0, isLocked: false, isFull: false }, // Default valid state
            reason: undefined,
        });

        // Reset mocks
        jest.clearAllMocks();
    });

    describe('handleCreateSession', () => {
        it('should create a lobby successfully and return the room ID', async () => {
            // Arrange
            jest.spyOn(waitingRoomService, 'createLobby').mockResolvedValue(mockLobby);
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue(mockParticipantDtos);

            // Act
            const result: RoomCreatedResponseDto = await gateway.handleCreateSession(mockClient, mockCreateRoomRequest);

            // Assert
            expect(result).toEqual({ roomId: mockLobby.channelId });
            expect(waitingRoomService.createLobby).toHaveBeenCalledWith({
                gameTemplateId: mockCreateRoomRequest.gameTemplateId,
                participant: {
                    id: mockClient.id,
                    name: mockCreateRoomRequest.hostName,
                    avatar: mockCreateRoomRequest.hostAvatar,
                    attributeModifier: mockCreateRoomRequest.attributeModifier,
                    attributes: mockCreateRoomRequest.attributes,
                },
            });
            expect(mockClient.join).toHaveBeenCalledWith(mockLobby.channelId);
            expect(clientRoomMapping.registerClientRoomMapping).toHaveBeenCalledWith(mockClient.id, mockLobby.channelId);
            expect(server.to).toHaveBeenCalledWith(mockLobby.channelId);
            expect(server.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, {
                roomId: mockLobby.channelId,
                participants: mockParticipantDtos,
            });
        });

        it('should return empty room ID if lobby creation fails', async () => {
            // Arrange
            jest.spyOn(waitingRoomService, 'createLobby').mockResolvedValue(null);

            // Act
            const result: RoomCreatedResponseDto = await gateway.handleCreateSession(mockClient, mockCreateRoomRequest);

            // Assert
            expect(result).toEqual({ roomId: '' });
            expect(mockClient.join).not.toHaveBeenCalled();
            expect(clientRoomMapping.registerClientRoomMapping).not.toHaveBeenCalled();
            expect(server.to).not.toHaveBeenCalled();
            expect(server.emit).not.toHaveBeenCalled();
        });
    });

    describe('handleVerifyAccessCode', () => {
        it('should return success response if access code is valid and room has capacity', () => {
            // Arrange
            const mockValidLobby = {
                ...mockLobby,
                players: [
                    {
                        id: 'player-1',
                        name: 'Player 1',
                        avatar: Avatar.BluePawn,
                        attributeModifier: Attribute.Attack,
                        attributes: {
                            [Attribute.Health]: 10,
                            [Attribute.Speed]: 10,
                            [Attribute.Attack]: 10,
                            [Attribute.Defense]: 10,
                        },
                    } as CompleteLobbyParticipant,
                ],
            };
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockValidLobby);
            (RoomCreationValidator.validateAccessCode as jest.Mock).mockReturnValue({
                isValid: true,
                roomState: { completedPlayerCount: 1, isLocked: false, isFull: false },
                reason: undefined,
            });

            // Act
            const result: VerifyAccessCodeResponseDto = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.roomId).toBe(mockValidLobby.channelId);
            expect(result.maxPlayers).toBe(mockValidLobby.maxPlayers);
            expect(result.hasCapacity).toBe(true);
            expect(result.isLocked).toBe(false);
            expect(result.reason).toBeUndefined();
        });

        it('should return error with RoomNotFound reason if validator returns false with undefined reason', () => {
            // Arrange
            // Mock getSession to return a valid lobby so the validator is the point of failure
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            // Mock validateAccessCode directly FOR THIS TEST
            (RoomCreationValidator.validateAccessCode as jest.Mock).mockReturnValue({ isValid: false, reason: undefined });

            // Act
            const result: VerifyAccessCodeResponseDto = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound); // Should default due to ??
        });

        it('should return error response with RoomLocked reason if room is locked', () => {
            // Arrange
            const mockLockedLobby = {
                ...mockLobby,
                isLocked: true,
                players: [
                    {
                        id: 'player-1',
                        name: 'Player 1',
                        avatar: Avatar.BluePawn,
                        attributeModifier: Attribute.Attack,
                        attributes: {
                            [Attribute.Health]: 10,
                            [Attribute.Speed]: 10,
                            [Attribute.Attack]: 10,
                            [Attribute.Defense]: 10,
                        },
                    } as CompleteLobbyParticipant,
                ],
            };
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLockedLobby);
            // Mock validateAccessCode to return locked state FOR THIS TEST
            (RoomCreationValidator.validateAccessCode as jest.Mock).mockReturnValue({ isValid: false, reason: RoomFailureReason.RoomLocked });

            // Act
            const result: VerifyAccessCodeResponseDto = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomLocked);
        });

        it('should return error response with RoomFull reason if room is full but not locked', () => {
            // Arrange
            const mockCompletePlayers: CompleteLobbyParticipant[] = [
                {
                    id: 'player-1',
                    name: 'Player 1',
                    avatar: Avatar.BluePawn,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Health]: 10,
                        [Attribute.Speed]: 10,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 10,
                    },
                },
                {
                    id: 'player-2',
                    name: 'Player 2',
                    avatar: Avatar.RedPawn,
                    attributeModifier: Attribute.Defense,
                    attributes: {
                        [Attribute.Health]: 10,
                        [Attribute.Speed]: 10,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 10,
                    },
                },
                {
                    id: 'player-3',
                    name: 'Player 3',
                    avatar: Avatar.BlueWarrior,
                    attributeModifier: Attribute.Speed,
                    attributes: {
                        [Attribute.Health]: 10,
                        [Attribute.Speed]: 10,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 10,
                    },
                },
                {
                    id: 'player-4',
                    name: 'Player 4',
                    avatar: Avatar.YellowWarrior,
                    attributeModifier: Attribute.Health,
                    attributes: {
                        [Attribute.Health]: 10,
                        [Attribute.Speed]: 10,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 10,
                    },
                },
            ];

            const mockFullLobby = {
                ...mockLobby,
                players: mockCompletePlayers,
                maxPlayers: 4,
            };
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockFullLobby);
            // Mock validateAccessCode to return full state FOR THIS TEST
            (RoomCreationValidator.validateAccessCode as jest.Mock).mockReturnValue({ isValid: false, reason: RoomFailureReason.RoomFull });

            // Act
            const result: VerifyAccessCodeResponseDto = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomFull);
        });

        it('should return error response when lobby is null', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);
            (RoomCreationValidator.validateAccessCode as jest.Mock).mockReturnValue({ isValid: false, reason: RoomFailureReason.RoomNotFound });

            // Act
            const result: VerifyAccessCodeResponseDto = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);
            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
        });

        it('should return error response when validationResult.roomState is undefined', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            // Mock validation result with isValid=true but no roomState
            (RoomCreationValidator.validateAccessCode as jest.Mock).mockReturnValue({
                isValid: true,
                reason: undefined,
                roomState: undefined,
            });

            // Act
            const result: VerifyAccessCodeResponseDto = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
        });
    });

    // Test private methods directly and indirectly
    describe('private methods', () => {
        it('should correctly build room info and create success response', () => {
            // Arrange
            const mockCompletePlayers: CompleteLobbyParticipant[] = [
                {
                    id: 'player-1',
                    name: 'Player 1',
                    avatar: Avatar.BluePawn,
                    attributeModifier: Attribute.Attack,
                    attributes: {
                        [Attribute.Health]: 10,
                        [Attribute.Speed]: 10,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 10,
                    },
                },
                {
                    id: 'player-2',
                    name: 'Player 2',
                    avatar: Avatar.RedPawn,
                    attributeModifier: Attribute.Defense,
                    attributes: {
                        [Attribute.Health]: 10,
                        [Attribute.Speed]: 10,
                        [Attribute.Attack]: 10,
                        [Attribute.Defense]: 10,
                    },
                },
            ];

            const mockPendingPlayers: LobbyParticipant[] = [{ id: 'player-3' }];

            const mockLobbyWithPlayers = {
                ...mockLobby,
                players: [...mockCompletePlayers, ...mockPendingPlayers],
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobbyWithPlayers);
            // No need to mock the functions again here as they're already mocked in beforeEach

            // Mock the validator to return a specific player count
            (RoomCreationValidator.validateAccessCode as jest.Mock).mockReturnValue({
                isValid: true,
                roomState: { completedPlayerCount: 2, isLocked: false, isFull: false },
                reason: undefined,
            });

            // Act
            const result = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.playerCount).toBe(2); // Based on completedPlayerCount from validator
            expect(result.pendingPlayerCount).toBe(1); // Based on mock of countPendingParticipants
            expect(result.maxPlayers).toBe(mockLobby.maxPlayers);
        });

        it('should create an error response with the provided reason', () => {
            // Arrange
            const reason = RoomFailureReason.RoomLocked;

            // Act
            const result = (gateway as any).createErrorResponse(reason);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(reason);
        });

        it('should create an error response with RoomNotFound when reason is undefined', () => {
            // Arrange
            const reason = undefined;

            // Act
            const result = (gateway as any).createErrorResponse(reason);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
        });

        it('should create an error response with RoomNotFound when reason is null', () => {
            // Arrange
            const reason = null;

            // Act
            const result = (gateway as any).createErrorResponse(reason);

            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
        });

        it('should create a success response with correct data', () => {
            // Arrange
            const roomInfo = {
                roomId: 'room-123',
                playerCount: 2,
                pendingPlayerCount: 1,
                maxPlayers: 4,
                isLocked: false,
                isFull: false,
            };

            // Act
            const result = (gateway as any).createSuccessResponse(roomInfo);

            // Assert
            expect(result.isValid).toBe(true);
            expect(result.roomId).toBe(roomInfo.roomId);
            expect(result.playerCount).toBe(roomInfo.playerCount);
            expect(result.pendingPlayerCount).toBe(roomInfo.pendingPlayerCount);
            expect(result.maxPlayers).toBe(roomInfo.maxPlayers);
            expect(result.hasCapacity).toBe(true);
            expect(result.isLocked).toBe(roomInfo.isLocked);
            expect(result.reason).toBeUndefined();
        });

        it('should create a success response with hasCapacity false when room is locked', () => {
            // Arrange
            const roomInfo = {
                roomId: 'room-123',
                playerCount: 2,
                pendingPlayerCount: 1,
                maxPlayers: 4,
                isLocked: true,
                isFull: false,
            };

            // Act
            const result = (gateway as any).createSuccessResponse(roomInfo);

            // Assert
            expect(result.hasCapacity).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomLocked);
        });

        it('should create a success response with hasCapacity false when room is full', () => {
            // Arrange
            const roomInfo = {
                roomId: 'room-123',
                playerCount: 4,
                pendingPlayerCount: 0,
                maxPlayers: 4,
                isLocked: false,
                isFull: true,
            };

            // Act
            const result = (gateway as any).createSuccessResponse(roomInfo);

            // Assert
            expect(result.hasCapacity).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomFull);
        });

        it('should return RoomLocked reason when room is locked', () => {
            // Act
            const result = (gateway as any).getResponseReason(true, false);

            // Assert
            expect(result).toBe(RoomFailureReason.RoomLocked);
        });

        it('should return RoomFull reason when room is full but not locked', () => {
            // Act
            const result = (gateway as any).getResponseReason(false, true);

            // Assert
            expect(result).toBe(RoomFailureReason.RoomFull);
        });

        it('should return undefined reason when room is neither locked nor full', () => {
            // Act
            const result = (gateway as any).getResponseReason(false, false);

            // Assert
            expect(result).toBeUndefined();
        });

        it('should create lobby participant with correct data', () => {
            // Act
            const result = (gateway as any).createLobbyParticipant('client-123', mockCreateRoomRequest);

            // Assert
            expect(result).toEqual({
                id: 'client-123',
                name: mockCreateRoomRequest.hostName,
                avatar: mockCreateRoomRequest.hostAvatar,
                attributeModifier: mockCreateRoomRequest.attributeModifier,
                attributes: mockCreateRoomRequest.attributes,
            });
        });

        it('should create lobby params with correct data', () => {
            // Arrange
            const gameTemplateId = 'template-123';
            const participant = {
                id: 'client-123',
                name: 'TestHost',
                avatar: Avatar.BluePawn,
                attributeModifier: Attribute.Attack,
                attributes: {
                    [Attribute.Health]: 10,
                    [Attribute.Speed]: 10,
                    [Attribute.Attack]: 10,
                    [Attribute.Defense]: 10,
                },
            };

            // Act
            const result = (gateway as any).createLobbyParams(gameTemplateId, participant);

            // Assert
            expect(result).toEqual({
                gameTemplateId,
                participant,
            });
        });

        it('should setup room for client correctly', () => {
            // Arrange
            const mockLobbyForSetup = { ...mockLobby, isLocked: true };

            // Act
            (gateway as any).setupRoomForClient(mockClient, mockLobbyForSetup);

            // Assert
            expect(mockLobbyForSetup.isLocked).toBe(false);
            expect(mockClient.join).toHaveBeenCalledWith(mockLobby.channelId);
            expect(clientRoomMapping.registerClientRoomMapping).toHaveBeenCalledWith(mockClient.id, mockLobby.channelId);
        });

        it('should broadcast players changed event with correct data', () => {
            // Arrange
            const channelId = 'room-123';
            const players = [
                {
                    id: 'player-1',
                    name: 'Player 1',
                    avatar: Avatar.BluePawn,
                },
            ];
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue(mockParticipantDtos);

            // Act
            (gateway as any).broadcastPlayersChanged(channelId, players);

            // Assert
            expect(playerDtoMapper.mapPlayersToDto).toHaveBeenCalledWith(players);
            expect(playerDtoMapper.mapPlayerDtosToParticipants).toHaveBeenCalledWith(mockPlayerDtos);
            expect(server.to).toHaveBeenCalledWith(channelId);
            expect(server.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayersChanged, {
                roomId: channelId,
                participants: mockParticipantDtos,
            });
        });

        it('should create lobby with participant correctly', async () => {
            // Arrange
            const clientId = 'client-123';
            const createLobbyParticipantSpy = jest.spyOn(gateway as any, 'createLobbyParticipant');
            const createLobbyParamsSpy = jest.spyOn(gateway as any, 'createLobbyParams');
            jest.spyOn(waitingRoomService, 'createLobby').mockResolvedValue(mockLobby);

            // Act
            const result = await (gateway as any).createLobbyWithParticipant(clientId, mockCreateRoomRequest);

            // Assert
            expect(createLobbyParticipantSpy).toHaveBeenCalledWith(clientId, mockCreateRoomRequest);
            expect(createLobbyParamsSpy).toHaveBeenCalled();
            expect(waitingRoomService.createLobby).toHaveBeenCalled();
            expect(result).toBe(mockLobby);
        });

        it('should build room info with correct data', () => {
            // Arrange
            const roomId = 'room-123';
            const playerCount = 2;
            const maxPlayers = 4;
            const isLocked = false;

            const mockLobbyWithPlayers = {
                ...mockLobby,
                players: [
                    { id: 'player-1', name: 'Player 1' } as CompleteLobbyParticipant,
                    { id: 'player-2', name: 'Player 2' } as CompleteLobbyParticipant,
                    { id: 'player-3' } as LobbyParticipant,
                ],
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobbyWithPlayers);
            // No need to mock the functions again here as they're already mocked in beforeEach

            // Act
            const result = (gateway as any).buildRoomInfo(roomId, playerCount, maxPlayers, isLocked);

            // Assert
            expect(result).toEqual({
                roomId,
                playerCount,
                pendingPlayerCount: 1,
                maxPlayers,
                isLocked,
                isFull: false,
            });
        });

        it('should build room info with isFull true when player count equals max players', () => {
            // Arrange
            const roomId = 'room-123';
            const playerCount = 4;
            const maxPlayers = 4;
            const isLocked = false;

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            // No need to mock the functions again here as they're already mocked in beforeEach

            // Act
            const result = (gateway as any).buildRoomInfo(roomId, playerCount, maxPlayers, isLocked);

            // Assert
            expect(result.isFull).toBe(true);
        });
    });
});
