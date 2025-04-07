import { GameLobby } from '@app/modules/live-session/models/lobby';
import { CompleteLobbyParticipant, LobbyParticipant } from '@app/modules/live-session/models/participants';
import { ClientRoomMappingService } from '@app/modules/live-session/services/client-room-mapping/client-room-mapping.service';
import { PlayerDtoMapperService } from '@app/modules/live-session/services/player-dto-mapper/player-dto-mapper.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';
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
    } as unknown as Socket;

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
            }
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
            }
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
            }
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
            }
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
        } as unknown as Server;

        // Set private server property
        Object.defineProperty(gateway, 'server', {
            value: server,
            writable: true,
        });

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
                        }
                    } as CompleteLobbyParticipant
                ] 
            };
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockValidLobby);
            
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

        it('should return error if room is not found', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);
            
            // Act
            const result: VerifyAccessCodeResponseDto = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);
            
            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomNotFound);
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
                        }
                    } as CompleteLobbyParticipant
                ] 
            };
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLockedLobby);
            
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
                    }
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
                    }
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
                    }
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
                    }
                }
            ];
            
            const mockFullLobby = { 
                ...mockLobby, 
                players: mockCompletePlayers,
                maxPlayers: 4
            };
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockFullLobby);
            
            // Act
            const result: VerifyAccessCodeResponseDto = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);
            
            // Assert
            expect(result.isValid).toBe(false);
            expect(result.reason).toBe(RoomFailureReason.RoomFull);
        });
    });

    // Test private methods indirectly through the public methods
    describe('private method behavior', () => {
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
                    }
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
                    }
                }
            ];
            
            const mockPendingPlayers: LobbyParticipant[] = [
                { id: 'player-3' }
            ];
            
            const mockLobbyWithPlayers = {
                ...mockLobby,
                players: [...mockCompletePlayers, ...mockPendingPlayers]
            };
            
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobbyWithPlayers);
            
            // Act
            const result = gateway.handleVerifyAccessCode(mockClient, mockVerifyAccessCodeRequest);
            
            // Assert
            expect(result.isValid).toBe(true);
            expect(result.playerCount).toBe(2); // Based on complete players
            expect(result.pendingPlayerCount).toBe(1); // Based on pending players
            expect(result.maxPlayers).toBe(mockLobby.maxPlayers);
        });
    });
}); 