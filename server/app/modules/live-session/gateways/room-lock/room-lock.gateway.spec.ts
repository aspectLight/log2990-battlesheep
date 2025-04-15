import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { GameLobby } from '@app/modules/live-session/models/lobby.model';
import { SessionRegistryService } from '@app/modules/live-session/services/session-registry/session-registry.service';
import { WaitingRoomService } from '@app/modules/live-session/services/waiting-room/waiting-room.service';
import { RoomLockGateway } from './room-lock.gateway';

import { CompleteLobbyParticipant } from '@app/modules/live-session/models/participants.model';
import { ToggleRoomLockRequestDto, WaitingRoomEvent } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

describe('RoomLockGateway', () => {
    let gateway: RoomLockGateway;
    let sessionRegistry: SessionRegistryService;
    let waitingRoomService: WaitingRoomService;
    let mockServer: Server;

    // Mock data
    const mockRoomId = 'room123';
    const mockHostId = 'host123';
    const nonHostId = 'nonHostId';

    const mockHostSocket = {
        id: mockHostId, // Make the socket ID match the host ID for successful validation
        join: jest.fn(),
    } as unknown as Socket;

    const nonHostSocket = {
        id: nonHostId,
        join: jest.fn(),
    } as unknown as Socket;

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
        players: [{ id: mockHostId }, { id: 'player1' }],
        isLocked: false,
        maxPlayers: 4,
    };

    // For testing room full scenario
    const mockCompletePlayers: CompleteLobbyParticipant[] = [
        { id: 'player1', name: 'Player 1', avatar: Avatar.BlueWarrior, attributeModifier: Attribute.Health, attributes: mockAttributes },
        { id: 'player2', name: 'Player 2', avatar: Avatar.RedWarrior, attributeModifier: Attribute.Attack, attributes: mockAttributes },
        { id: 'player3', name: 'Player 3', avatar: Avatar.YellowWarrior, attributeModifier: Attribute.Speed, attributes: mockAttributes },
        { id: 'player4', name: 'Player 4', avatar: Avatar.BluePawn, attributeModifier: Attribute.Defense, attributes: mockAttributes },
    ];

    beforeEach(async () => {
        jest.clearAllMocks();

        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as Server;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomLockGateway,
                {
                    provide: SessionRegistryService,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: WaitingRoomService,
                    useValue: {
                        lockLobby: jest.fn(),
                        unlockLobby: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<RoomLockGateway>(RoomLockGateway);
        sessionRegistry = module.get<SessionRegistryService>(SessionRegistryService);
        waitingRoomService = module.get<WaitingRoomService>(WaitingRoomService);

        // Set the WebSocketServer
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (gateway as any).server = mockServer;
    });

    describe('handleLockRoom', () => {
        const mockRequest: ToggleRoomLockRequestDto = { roomId: mockRoomId };

        it('should successfully lock a room when validation passes', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'lockLobby').mockReturnValue(true);

            // Act
            const result = gateway.handleLockRoom(mockHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.RoomLockStatusChanged, { roomId: mockRoomId, isLocked: true });
            expect(result).toEqual({
                success: true,
                isLocked: true,
            });
        });

        it('should return failure when lobby does not exist', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            const result = gateway.handleLockRoom(mockHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.lockLobby).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
            expect(result).toEqual({
                success: false,
                isLocked: false,
            });
        });

        it('should return failure when client is not the host', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);

            // Act
            const result = gateway.handleLockRoom(nonHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.lockLobby).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
            expect(result).toEqual({
                success: false,
                isLocked: false,
            });
        });

        it('should handle attempting to lock an already locked room', () => {
            // Arrange
            const lockedLobby = { ...mockLobby, isLocked: true };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(lockedLobby);
            jest.spyOn(waitingRoomService, 'lockLobby').mockReturnValue(true);

            // Act
            const result = gateway.handleLockRoom(mockHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.RoomLockStatusChanged, { roomId: mockRoomId, isLocked: true });
            expect(result).toEqual({
                success: true,
                isLocked: true,
            });
        });

        it('should return failure when lock operation fails', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby);
            jest.spyOn(waitingRoomService, 'lockLobby').mockReturnValue(false);

            // Act
            const result = gateway.handleLockRoom(mockHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.lockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
            expect(result).toEqual({
                success: false,
                isLocked: true,
            });
        });
    });

    describe('handleUnlockRoom', () => {
        const mockRequest: ToggleRoomLockRequestDto = { roomId: mockRoomId };

        it('should successfully unlock a room when validation passes', () => {
            // Arrange
            const lockedLobby = { ...mockLobby, isLocked: true };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(lockedLobby);
            jest.spyOn(waitingRoomService, 'unlockLobby').mockReturnValue(true);

            // Act
            const result = gateway.handleUnlockRoom(mockHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.RoomLockStatusChanged, { roomId: mockRoomId, isLocked: false });
            expect(result).toEqual({
                success: true,
                isLocked: false,
            });
        });

        it('should return failure when lobby does not exist', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(null);

            // Act
            const result = gateway.handleUnlockRoom(mockHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.unlockLobby).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
            expect(result).toEqual({
                success: false,
                isLocked: false,
            });
        });

        it('should return failure when client is not the host', () => {
            // Arrange
            const lockedLobby = { ...mockLobby, isLocked: true };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(lockedLobby);

            // Act
            const result = gateway.handleUnlockRoom(nonHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.unlockLobby).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
            expect(result).toEqual({
                success: false,
                isLocked: true,
            });
        });

        it('should handle attempting to unlock an already unlocked room', () => {
            // Arrange
            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(mockLobby); // isLocked: false by default
            jest.spyOn(waitingRoomService, 'unlockLobby').mockReturnValue(true);

            // Act
            const result = gateway.handleUnlockRoom(mockHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.emit).toHaveBeenCalledWith(WaitingRoomEvent.RoomLockStatusChanged, { roomId: mockRoomId, isLocked: false });
            expect(result).toEqual({
                success: true,
                isLocked: false,
            });
        });

        it('should return failure when unlock operation fails', () => {
            // Arrange
            const lockedLobby = { ...mockLobby, isLocked: true };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(lockedLobby);
            jest.spyOn(waitingRoomService, 'unlockLobby').mockReturnValue(false);

            // Act
            const result = gateway.handleUnlockRoom(mockHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.unlockLobby).toHaveBeenCalledWith(mockRoomId);
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
            expect(result).toEqual({
                success: false,
                isLocked: false,
            });
        });

        it('should fail to unlock when room is full', () => {
            // Arrange
            const fullLobby: GameLobby = {
                ...mockLobby,
                isLocked: true,
                players: mockCompletePlayers,
            };

            jest.spyOn(sessionRegistry, 'getSession').mockReturnValue(fullLobby);

            // Act
            const result = gateway.handleUnlockRoom(mockHostSocket, mockRequest);

            // Assert
            expect(sessionRegistry.getSession).toHaveBeenCalledWith(mockRoomId);
            expect(waitingRoomService.unlockLobby).not.toHaveBeenCalled();
            expect(mockServer.to).not.toHaveBeenCalled();
            expect(mockServer.emit).not.toHaveBeenCalled();
            expect(result).toEqual({
                success: false,
                isLocked: true,
            });
        });
    });
});
