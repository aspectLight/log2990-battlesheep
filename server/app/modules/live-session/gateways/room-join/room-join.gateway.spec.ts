/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { ClientRoomMappingService } from '@app/modules/live-session/services/client-room-mapping/client-room-mapping.service';
import { PlayerDtoMapperService } from '@app/modules/live-session/services/player-dto-mapper/player-dto-mapper.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';

import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { BasicLobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { CompleteLobbyParticipantDto, JoinRoomRequestDto, RoomFailureReason, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { RoomJoinGateway } from './room-join.gateway';

describe('RoomJoinGateway', () => {
    let gateway: RoomJoinGateway;
    let sessionRegistry: SessionRegistryService;
    let waitingRoomService: WaitingRoomService;
    let clientRoomMapping: ClientRoomMappingService;
    let playerDtoMapper: PlayerDtoMapperService;
    let mockServer: Server;

    // Mock data
    const mockRoomId = 'room123';
    const mockClientId = 'client123';
    const mockHostId = 'host123';
    const mockSocket = {
        id: mockClientId,
        join: jest.fn(),
    } as unknown as Socket;

    const mockPlayers: BasicLobbyParticipant[] = [{ id: mockHostId }, { id: 'player1' }];

    const mockAttributes: Record<Attribute, number> = {
        [Attribute.Health]: 10,
        [Attribute.Speed]: 8,
        [Attribute.Attack]: 7,
        [Attribute.Defense]: 6,
    };

    const mockLobby: GameLobby = {
        channelId: mockRoomId,
        gameTemplateId: 'template123',
        hostId: mockHostId,
        players: mockPlayers,
        isLocked: false,
        maxPlayers: 4,
    };

    const mockPlayerDtos: WaitingRoomPlayerDto[] = [
        { id: mockHostId, name: 'Host', avatar: Avatar.BlueWarrior, attributeModifier: Attribute.Health, attributes: mockAttributes },
        { id: 'player1', name: 'Player 1', avatar: Avatar.RedWarrior, attributeModifier: Attribute.Attack, attributes: mockAttributes },
    ];

    const mockParticipantDtos: CompleteLobbyParticipantDto[] = [
        {
            playerId: mockHostId,
            name: 'Host',
            avatar: Avatar.BlueWarrior,
            attributeModifier: Attribute.Health,
            attributes: mockAttributes,
        },
        {
            playerId: 'player1',
            name: 'Player 1',
            avatar: Avatar.RedWarrior,
            attributeModifier: Attribute.Attack,
            attributes: mockAttributes,
        },
    ];

    const mockAvailableAvatars: Avatar[] = [Avatar.BluePawn, Avatar.YellowWarrior];

    beforeEach(async () => {
        jest.clearAllMocks();

        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as Server;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomJoinGateway,
                {
                    provide: SessionRegistryService,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: WaitingRoomService,
                    useValue: {
                        addPlayer: jest.fn(),
                        getAvailableAvatars: jest.fn(),
                    },
                },
                {
                    provide: ClientRoomMappingService,
                    useValue: {
                        getClientRoom: jest.fn(),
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

        gateway = module.get<RoomJoinGateway>(RoomJoinGateway);
        sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
        waitingRoomService = module.get<WaitingRoomService>(WaitingRoomService);
        clientRoomMapping = module.get<ClientRoomMappingService>(ClientRoomMappingService);
        playerDtoMapper = module.get<PlayerDtoMapperService>(PlayerDtoMapperService);

        // Set the WebSocketServer
        (gateway as any).server = mockServer;
    });

    describe('handleJoinSession', () => {
        const mockJoinRequest: JoinRoomRequestDto = {
            roomId: mockRoomId,
            accessCode: 'ABC123',
        };

        it('should handle existing player when client is already in room', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);

            // Act
            const result = gateway.handleJoinSession(mockSocket, mockJoinRequest);

            // Assert
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockClientId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(playerDtoMapper.mapPlayersToDto).toHaveBeenCalledWith(mockPlayers);
            expect(result).toEqual({
                isJoined: true,
                hostId: mockHostId,
                players: mockPlayerDtos,
            });
        });

        it('should return failure response when handling existing player for non-existent room', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            const result = gateway.handleJoinSession(mockSocket, mockJoinRequest);

            // Assert
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockClientId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
        });

        it('should process new join when client is not in room and validation passes', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(null);
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'addPlayer').mockReturnValue(true);
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto')
                .mockReturnValueOnce(mockPlayerDtos) // For broadcasting
                .mockReturnValueOnce(mockPlayerDtos); // For response
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue(mockParticipantDtos);
            jest.spyOn(waitingRoomService, 'getAvailableAvatars').mockReturnValue(mockAvailableAvatars);

            // Act
            const result = gateway.handleJoinSession(mockSocket, mockJoinRequest);

            // Assert
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockClientId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.addPlayer).toHaveBeenCalledWith(mockRoomId, { id: mockClientId });
            expect(mockSocket.join).toHaveBeenCalledWith(mockRoomId);
            expect(clientRoomMapping.registerClientRoomMapping).toHaveBeenCalledWith(mockClientId, mockRoomId);

            // Verify broadcasts
            expect(playerDtoMapper.mapPlayersToDto).toHaveBeenCalledWith(mockLobby.players);
            expect(playerDtoMapper.mapPlayerDtosToParticipants).toHaveBeenCalledWith(mockPlayerDtos);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledTimes(2);
            expect(waitingRoomService.getAvailableAvatars).toHaveBeenCalledWith(mockRoomId);

            // Verify response
            expect(result).toEqual({
                isJoined: true,
                hostId: mockHostId,
                players: mockPlayerDtos,
            });
        });

        it('should return failure when validation fails', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(null);

            const invalidLobby = {
                ...mockLobby,
                isLocked: true, // Locked room should fail validation
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(invalidLobby);

            // Act
            const result = gateway.handleJoinSession(mockSocket, mockJoinRequest);

            // Assert
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockClientId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomLocked,
            });
        });

        it('should return failure when room is not found for new player', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(null);
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            const result = gateway.handleJoinSession(mockSocket, mockJoinRequest);

            // Assert
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockClientId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.RoomNotFound,
            });
        });

        it('should return failure when adding player to room fails', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(null);
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'addPlayer').mockReturnValue(false);

            // Act
            const result = gateway.handleJoinSession(mockSocket, mockJoinRequest);

            // Assert
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockClientId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.addPlayer).toHaveBeenCalledWith(mockRoomId, { id: mockClientId });
            expect(result).toEqual({
                isJoined: false,
                reason: RoomFailureReason.ServerError,
            });
        });

        it('should handle broadcastRoomUpdates when lobby is null', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(null);
            jest.spyOn(sessionRegistry, 'getSession')
                .mockReturnValueOnce(mockLobby) // First call during validation
                .mockReturnValueOnce(null); // Second call during broadcast
            jest.spyOn(waitingRoomService, 'addPlayer').mockReturnValue(true);

            // Mock the createJoinedResponse to avoid null reference
            const mockResponse = { isJoined: true, hostId: mockHostId, players: mockPlayerDtos };
            jest.spyOn(gateway as any, 'createJoinedResponse').mockReturnValue(mockResponse);

            // Act
            const result = gateway.handleJoinSession(mockSocket, mockJoinRequest);

            // Assert
            expect(result).toEqual(mockResponse);
            // No broadcasts should have been made
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
        });
    });
});
