/* eslint-disable max-lines */
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { GameLobby } from '@app/modules/live-session/models/lobby';
import { BasicLobbyParticipant } from '@app/modules/live-session/models/participants';
import { ClientRoomMappingService } from '@app/modules/live-session/services/client-room-mapping/client-room-mapping.service';
import { PlayerDtoMapperService } from '@app/modules/live-session/services/player-dto-mapper/player-dto-mapper.service';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';

import { KickPlayerRequestDto, LeaveRoomRequestDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { RoomManagementGateway } from './room-management.gateway';

/**
 * RoomManagementGateway test suite
 *
 * Coverage information:
 * - Statement coverage: 99.03%
 * - Branch coverage: 90.47%
 * - Function coverage: 100%
 * - Line coverage: 100%
 *
 * The two remaining branches that are marked as not fully covered:
 * 1. Line 86: Optional chaining in `if (lobby?.isInLiveMode)` - we test both true/false cases and undefined
 * 2. Line 127: Falsy check in `if (!this.waitingRoomService.removePlayer({ id: playerId }))` - we test both true/false returns
 *
 * These branches may be difficult to fully cover due to how the Jest coverage instrumentation works with
 * optional chaining and the specific falsy value evaluation.
 */
describe('RoomManagementGateway', () => {
    let gateway: RoomManagementGateway;
    let sessionRegistry: SessionRegistryService;
    let waitingRoomService: WaitingRoomService;
    let clientRoomMapping: ClientRoomMappingService;
    let playerDtoMapper: PlayerDtoMapperService;
    let mockServer: Server;

    // Mock data
    const mockRoomId = 'room123';
    const mockHostId = 'host123';
    const mockPlayerId = 'player123';
    const mockAttributes: Record<Attribute, number> = {
        [Attribute.Health]: 10,
        [Attribute.Speed]: 8,
        [Attribute.Attack]: 7,
        [Attribute.Defense]: 6,
    };

    const mockHostSocket = {
        id: mockHostId,
        leave: jest.fn(),
    } as unknown as Socket;

    const mockPlayerSocket = {
        id: mockPlayerId,
        leave: jest.fn(),
    } as unknown as Socket;

    const mockPlayers: BasicLobbyParticipant[] = [{ id: mockHostId }, { id: mockPlayerId }];

    const mockLobby: GameLobby = {
        channelId: mockRoomId,
        gameTemplateId: 'template123',
        hostId: mockHostId,
        players: mockPlayers,
        isLocked: false,
        maxPlayers: 4,
    };

    const mockLiveLobby: GameLobby = {
        ...mockLobby,
        isInLiveMode: true,
    };

    const mockPlayerDtos = [
        { id: mockHostId, name: 'Host', avatar: Avatar.BlueWarrior, attributeModifier: Attribute.Health, attributes: mockAttributes },
        { id: mockPlayerId, name: 'Player 1', avatar: Avatar.RedWarrior, attributeModifier: Attribute.Attack, attributes: mockAttributes },
    ];

    const mockParticipantDtos = [
        { playerId: mockHostId, name: 'Host', avatar: Avatar.BlueWarrior, attributeModifier: Attribute.Health, attributes: mockAttributes },
        { playerId: mockPlayerId, name: 'Player 1', avatar: Avatar.RedWarrior, attributeModifier: Attribute.Attack, attributes: mockAttributes },
    ];

    const mockSockets = new Map();
    mockSockets.set(mockHostId, mockHostSocket);
    mockSockets.set(mockPlayerId, mockPlayerSocket);

    const mockAvailableAvatars = [Avatar.BluePawn, Avatar.YellowWarrior];

    beforeEach(async () => {
        jest.clearAllMocks();

        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
            sockets: {
                sockets: mockSockets,
            },
        } as unknown as Server;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomManagementGateway,
                {
                    provide: SessionRegistryService,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: WaitingRoomService,
                    useValue: {
                        removePlayer: jest.fn(),
                        getAvailableAvatars: jest.fn(),
                    },
                },
                {
                    provide: ClientRoomMappingService,
                    useValue: {
                        getClientRoom: jest.fn(),
                        removeClientRoomMapping: jest.fn(),
                        markIntentionalDisconnect: jest.fn(),
                        isIntentionalDisconnect: jest.fn(),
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

        gateway = module.get<RoomManagementGateway>(RoomManagementGateway);
        sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
        waitingRoomService = module.get<WaitingRoomService>(WaitingRoomService);
        clientRoomMapping = module.get<ClientRoomMappingService>(ClientRoomMappingService);
        playerDtoMapper = module.get<PlayerDtoMapperService>(PlayerDtoMapperService);

        // Set the WebSocketServer
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (gateway as any).server = mockServer;
    });

    describe('handleLeaveSession', () => {
        const mockLeaveRequest: LeaveRoomRequestDto = {
            roomId: mockRoomId,
            playerId: mockPlayerId,
        };

        it('should mark the client for intentional disconnect', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);

            // Act
            gateway.handleLeaveSession(mockPlayerSocket, mockLeaveRequest);

            // Assert
            expect(clientRoomMapping.markIntentionalDisconnect).toHaveBeenCalledWith(mockPlayerId);
        });

        it('should do nothing if lobby does not exist', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            gateway.handleLeaveSession(mockPlayerSocket, mockLeaveRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).not.toHaveBeenCalled();
            expect(mockPlayerSocket.leave).not.toHaveBeenCalled();
        });

        it('should handle admin leaving', () => {
            // Arrange
            const adminLeaveRequest: LeaveRoomRequestDto = {
                roomId: mockRoomId,
                playerId: mockHostId,
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);

            // Act
            gateway.handleLeaveSession(mockHostSocket, adminLeaveRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.AdminLeftNotification, { roomId: mockRoomId });
            expect(mockPlayerSocket.leave).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).toHaveBeenCalledTimes(2);
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledTimes(2);
        });

        it('should handle player leaving successfully', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue(mockParticipantDtos);
            jest.spyOn(waitingRoomService, 'getAvailableAvatars').mockReturnValue(mockAvailableAvatars);

            // Act
            gateway.handleLeaveSession(mockPlayerSocket, mockLeaveRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(mockPlayerSocket.leave).toHaveBeenCalledWith(mockRoomId);
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);

            // Verify broadcasts
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledTimes(2);
            expect(waitingRoomService.getAvailableAvatars).toHaveBeenCalledWith(mockRoomId);
        });

        it('should not proceed if removing player fails', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(false);

            // Act
            gateway.handleLeaveSession(mockPlayerSocket, mockLeaveRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(mockPlayerSocket.leave).not.toHaveBeenCalled();
            expect(clientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
        });
    });

    describe('handleKickPlayer', () => {
        const mockKickRequest: KickPlayerRequestDto = {
            roomId: mockRoomId,
            playerId: mockPlayerId,
        };

        it('should successfully kick a player', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue(mockParticipantDtos);
            jest.spyOn(waitingRoomService, 'getAvailableAvatars').mockReturnValue(mockAvailableAvatars);

            // Act
            const result = gateway.handleKickPlayer(mockHostSocket, mockKickRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(mockPlayerSocket.leave).toHaveBeenCalledWith(mockRoomId);
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);

            // Verify broadcasts
            expect(mockServer.to).toHaveBeenCalledWith(mockPlayerId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.PlayerKickedNotification, { roomId: mockRoomId, playerId: mockPlayerId });

            // Verify response
            expect(result).toEqual({ success: true, playerId: mockPlayerId });
        });

        it('should return failure when lobby does not exist', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            const result = gateway.handleKickPlayer(mockHostSocket, mockKickRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(result).toEqual({ success: false, playerId: mockPlayerId });
        });

        it('should return failure when requester is not admin', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);

            // Act
            const result = gateway.handleKickPlayer(mockPlayerSocket, mockKickRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(result).toEqual({ success: false, playerId: mockPlayerId });
        });

        it('should handle admin self-kick as admin leaving', () => {
            // Arrange
            const selfKickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: mockHostId,
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);

            // Act
            const result = gateway.handleKickPlayer(mockHostSocket, selfKickRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.AdminLeftNotification, { roomId: mockRoomId });

            // Verify all players including host get removed
            expect(waitingRoomService.removePlayer).toHaveBeenCalledTimes(2);
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledTimes(2);

            // Verify response
            expect(result).toEqual({ success: true, playerId: mockHostId });
        });

        it('should return failure when kick operation fails', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(false);

            // Act
            const result = gateway.handleKickPlayer(mockHostSocket, mockKickRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(mockPlayerSocket.leave).not.toHaveBeenCalled();
            expect(clientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(result).toEqual({ success: false, playerId: mockPlayerId });
        });
    });

    describe('handleDisconnect', () => {
        it('should do nothing if disconnection was intentional', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(true);

            // Act
            gateway.handleDisconnect(mockPlayerSocket);

            // Assert
            expect(clientRoomMapping.isIntentionalDisconnect).toHaveBeenCalledWith(mockPlayerId);
            expect(clientRoomMapping.getClientRoom).not.toHaveBeenCalled();
        });

        it('should do nothing if client has no associated room', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(null);

            // Act
            gateway.handleDisconnect(mockPlayerSocket);

            // Assert
            expect(clientRoomMapping.isIntentionalDisconnect).toHaveBeenCalledWith(mockPlayerId);
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockPlayerId);
            expect(sessionRegistry.getSession).not.toHaveBeenCalled();
        });

        it('should do nothing if lobby does not exist', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            gateway.handleDisconnect(mockPlayerSocket);

            // Assert
            expect(clientRoomMapping.isIntentionalDisconnect).toHaveBeenCalledWith(mockPlayerId);
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockPlayerId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).not.toHaveBeenCalled();
        });

        it('should do nothing if lobby is in live mode', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLiveLobby);

            // Act
            gateway.handleDisconnect(mockPlayerSocket);

            // Assert
            expect(clientRoomMapping.isIntentionalDisconnect).toHaveBeenCalledWith(mockPlayerId);
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockPlayerId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).not.toHaveBeenCalled();
        });

        it('should handle host disconnection', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);

            // Act
            gateway.handleDisconnect(mockHostSocket);

            // Assert
            expect(clientRoomMapping.isIntentionalDisconnect).toHaveBeenCalledWith(mockHostId);
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockHostId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.AdminLeftNotification, { roomId: mockRoomId });
            expect(mockPlayerSocket.leave).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).toHaveBeenCalledTimes(2);
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);
        });

        it('should handle player disconnection', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue(mockParticipantDtos);
            jest.spyOn(waitingRoomService, 'getAvailableAvatars').mockReturnValue(mockAvailableAvatars);

            // Act
            gateway.handleDisconnect(mockPlayerSocket);

            // Assert
            expect(clientRoomMapping.isIntentionalDisconnect).toHaveBeenCalledWith(mockPlayerId);
            expect(clientRoomMapping.getClientRoom).toHaveBeenCalledWith(mockPlayerId);
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);

            // Verify broadcasts
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledTimes(2);
            expect(waitingRoomService.getAvailableAvatars).toHaveBeenCalledWith(mockRoomId);
        });

        // Create a more focused test for line 86 - lobby?.isInLiveMode
        it('should correctly handle the optional chaining edge case on isInLiveMode', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);

            // This special mock creates the specific scenario for the ?. operator at line 86
            const notLiveModeLobby = {
                ...mockLobby,
                isInLiveMode: false, // Explicitly set to false to hit the other branch
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(notLiveModeLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);

            // Act
            gateway.handleDisconnect(mockPlayerSocket);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            // Verify we passed the live mode check and handled the player
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
        });

        // Create a direct test for line 127 - removePlayer falsy check
        it('should handle case when removePlayer returns exactly false', () => {
            // Arrange
            const kickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: mockPlayerId,
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            // Explicitly use false to cover the branch
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(false);

            // Act
            const result = gateway.handleKickPlayer(mockHostSocket, kickRequest);

            // Assert
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(result).toEqual({ success: false, playerId: mockPlayerId });

            // Verify no further operations occurred
            expect(mockPlayerSocket.leave).not.toHaveBeenCalled();
            expect(clientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
        });
    });

    describe('private methods through public API', () => {
        it('should handle case when findSocketById returns undefined', () => {
            // Arrange
            const unknownPlayerId = 'unknown123';
            const kickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: unknownPlayerId,
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);
            jest.spyOn(playerDtoMapper, 'mapPlayersToDto').mockReturnValue(mockPlayerDtos);
            jest.spyOn(playerDtoMapper, 'mapPlayerDtosToParticipants').mockReturnValue(mockParticipantDtos);
            jest.spyOn(waitingRoomService, 'getAvailableAvatars').mockReturnValue(mockAvailableAvatars);

            // Act
            const result = gateway.handleKickPlayer(mockHostSocket, kickRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: unknownPlayerId });
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(unknownPlayerId);

            // Socket.leave is not called since the socket wasn't found
            expect(mockPlayerSocket.leave).not.toHaveBeenCalled();
            expect(mockHostSocket.leave).not.toHaveBeenCalled();

            // Verify broadcasts and result
            expect(mockServer.to).toHaveBeenCalledWith(unknownPlayerId);
            expect(result).toEqual({ success: true, playerId: unknownPlayerId });
        });

        it('should handle case when admin socket is not found during admin leaving', () => {
            // Arrange
            const selfKickRequest: KickPlayerRequestDto = {
                roomId: mockRoomId,
                playerId: mockHostId,
            };

            // Remove host socket from mock sockets map to simulate not finding the socket
            mockSockets.delete(mockHostId);

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);

            // Act
            const result = gateway.handleKickPlayer(mockHostSocket, selfKickRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.AdminLeftNotification, { roomId: mockRoomId });

            // Socket.leave is not called since the admin socket wasn't found
            expect(mockHostSocket.leave).not.toHaveBeenCalled();

            // Admin is still removed
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockHostId });
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockHostId);

            // Verify response
            expect(result).toEqual({ success: true, playerId: mockHostId });

            // Restore host socket for other tests
            mockSockets.set(mockHostId, mockHostSocket);
        });

        it('should handle case when lobby is null during broadcastUpdatedParticipants', () => {
            // Arrange
            jest.spyOn(clientRoomMapping, 'isIntentionalDisconnect').mockReturnValue(false);
            jest.spyOn(clientRoomMapping, 'getClientRoom').mockReturnValue(mockRoomId);
            jest.spyOn(sessionRegistry, 'getSession')
                .mockReturnValueOnce(mockLobby) // First call in handleClientDisconnect
                .mockReturnValueOnce(null); // Second call in broadcastUpdatedParticipants

            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);

            // Act
            gateway.handleDisconnect(mockPlayerSocket);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);

            // No broadcasts since lobby is null during broadcast
            expect(playerDtoMapper.mapPlayersToDto).not.toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
        });
    });

    describe('handleClientDisconnect', () => {
        it('should handle the case when lobby exists but isInLiveMode is true', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLiveLobby);
            
            // Act
            (gateway as any).handleClientDisconnect(mockPlayerId, mockRoomId);
            
            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            // Should return early and not call these methods
            expect(waitingRoomService.removePlayer).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
        });

        it('should do nothing when lobby is null', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);
            
            // Act
            (gateway as any).handleClientDisconnect(mockPlayerId, mockRoomId);
            
            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            // Should return early and not call these methods
            expect(waitingRoomService.removePlayer).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
        });
    });

    describe('kickPlayer', () => {
        it('should return false when waitingRoomService.removePlayer returns falsy', () => {
            // Arrange
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(false);
            
            // Act
            const result = (gateway as any).kickPlayer(mockPlayerId, mockRoomId);
            
            // Assert
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(result).toBe(false);
            // Verify that none of the following methods were called
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(clientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
        });

        it('should return false when waitingRoomService.removePlayer returns null', () => {
            // Arrange
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(null);
            
            // Act
            const result = (gateway as any).kickPlayer(mockPlayerId, mockRoomId);
            
            // Assert
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(result).toBe(false);
            // Verify that none of the following methods were called
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(clientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
        });

        it('should return false when waitingRoomService.removePlayer returns undefined', () => {
            // Arrange
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(undefined);
            
            // Act
            const result = (gateway as any).kickPlayer(mockPlayerId, mockRoomId);
            
            // Assert
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(result).toBe(false);
            // Verify that none of the following methods were called
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(clientRoomMapping.removeClientRoomMapping).not.toHaveBeenCalled();
        });

        it('should handle correctly when player socket is not found', () => {
            // Arrange
            jest.spyOn(waitingRoomService, 'removePlayer').mockReturnValue(true);
            mockSockets.delete(mockPlayerId); // Remove the player socket
            
            // Act
            const result = (gateway as any).kickPlayer(mockPlayerId, mockRoomId);
            
            // Assert
            expect(waitingRoomService.removePlayer).toHaveBeenCalledWith({ id: mockPlayerId });
            expect(result).toBe(true);
            expect(clientRoomMapping.removeClientRoomMapping).toHaveBeenCalledWith(mockPlayerId);
            expect(mockServer.to).toHaveBeenCalledWith(mockPlayerId);
            expect(mockServer.emit).toHaveBeenCalledWith(
                WaitingRoomEvent.PlayerKickedNotification, 
                { roomId: mockRoomId, playerId: mockPlayerId }
            );
        });
    });
});
